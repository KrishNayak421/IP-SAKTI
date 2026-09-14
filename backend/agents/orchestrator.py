import asyncio
import uuid
import re
import json
import os
from typing import AsyncGenerator, Dict, Any, List, Optional
from agents.context import AgentContext, AgentQueryRequest, AgentQueryResponse
from agents.llm_provider import LLMProvider
from agents.legal_ip_agent import LegalIPAgent
from agents.prior_art_tk_agent import PriorArtTKAgent
from agents.formulation_agent import FormulationAgent
from agents.abs_agent import ABSAgent
from agents.evidence_safety_agent import EvidenceSafetyAgent
from database import SessionLocal
from services.mcp_client import ExternalConnectionManager

class Orchestrator:
    def __init__(self):
        self.llm = LLMProvider()
        self.available_agents = {
            "legal_ip": LegalIPAgent(),
            "prior_art_tk": PriorArtTKAgent(),
            "formulation": FormulationAgent(),
            "abs": ABSAgent()
        }
        self.evidence_agent = EvidenceSafetyAgent()
        
        self.official_resources = []
        try:
            resources_path = os.path.join(os.path.dirname(__file__), '..', 'official_resources..json')
            if os.path.exists(resources_path):
                with open(resources_path, 'r', encoding='utf-8') as f:
                    data = json.load(f)
                    self.official_resources = data.get("resources", [])
        except Exception as e:
            print(f"[ORCHESTRATOR] Failed to load official resources: {e}")

    def _resolve_quick_actions(self, intent_data: dict) -> list[dict]:
        if not self.official_resources:
            return []
            
        domain = intent_data.get("domain", "").lower()
        jurisdiction = intent_data.get("jurisdiction", "").lower()
        action = intent_data.get("action", "").lower()
        
        if not domain and not action:
            return []
            
        matched = []
        for res in self.official_resources:
            if not res.get("verified", False):
                continue
                
            score = 0
            res_domain = res.get("domain", "").lower()
            res_jurisdiction = res.get("jurisdiction", "").lower()
            res_action = res.get("action", "").lower()
            
            if domain and res_domain == domain:
                score += 1
            if jurisdiction and res_jurisdiction == jurisdiction:
                score += 1
            if action and res_action == action:
                score += 2 # Action is a strong match
                
            if score >= 2:
                matched.append((score, res))
                
        # Sort by score descending
        matched.sort(key=lambda x: x[0], reverse=True)
        
        quick_actions = []
        for _, res in matched[:3]:
            quick_actions.append({
                "label": res.get("label") or res.get("name"),
                "url": res.get("url"),
                "type": "official_resource"
            })
            
        return quick_actions

    async def route_query(self, query: str) -> list[str]:
        """Determine which specialist agents to invoke."""
        prompt = f"""
Analyze the user query: "{query}"

Which of the following specialist agents should handle this query?
- "legal_ip": For patents, trademarks, general Indian IP, acts, rules.
- "prior_art_tk": For traditional knowledge, TKDL, novelty, existing formulations.
- "formulation": For product classification, ingredients, categories.
- "abs": For Access and Benefit Sharing, biodiversity compliance, Indian medicinal plants.

Return a JSON object with a list of agent keys:
{{
  "selected_agents": ["legal_ip", "prior_art_tk"]
}}
"""
        result = await self.llm.generate_structured(prompt)
        selected = result.get("selected_agents", ["legal_ip"]) # default to legal_ip
        
        # Ensure only valid agents are selected
        valid_selected = [a for a in selected if a in self.available_agents]
        return valid_selected if valid_selected else ["legal_ip"]

    async def run(self, request: AgentQueryRequest) -> AgentQueryResponse:
        request_id = str(uuid.uuid4())
        print(f"[ORCHESTRATOR] Received query: {request.query}")

        # Check Upstash Redis Response Cache (TTL: 24 hours)
        cs = None
        ans_cache_key = None
        try:
            from services.cache_service import get_cache_service
            cs = get_cache_service()
            ans_cache_key = cs.hash_key("agent:ans", request.query)
            cached_resp = await cs.get_json(ans_cache_key)
            if cached_resp is not None and isinstance(cached_resp, dict):
                print(f"[ORCHESTRATOR] Response Cache HIT in <20ms for query: '{request.query[:50]}'")
                return AgentQueryResponse(**cached_resp)
        except Exception as ce:
            print(f"[ORCHESTRATOR] Response cache lookup error: {ce}")
        
        # --- LLM Intent Gate ---
        intent_prompt = f"""
Analyze the user query: "{request.query}"

Classify it as either:
- "CONVERSATIONAL": greetings, thanks, goodbye, simple acknowledgements, casual small talk.
- "SUBSTANTIVE": anything requiring IP, Ayurveda, legal, regulatory, formulation, prior-art, ABS, or other domain knowledge.

If "SUBSTANTIVE", optionally extract the following to help with quick actions:
- "domain": e.g., "patent", "trademark", "design", "gi", "copyright", "legal"
- "jurisdiction": e.g., "india", "international"
- "action": e.g., "search", "file", "form", "status", "register", "journal", "home"

Return a JSON object:
For CONVERSATIONAL:
{{"intent": "CONVERSATIONAL"}}

For SUBSTANTIVE:
{{"intent": "SUBSTANTIVE", "domain": "patent", "jurisdiction": "india", "action": "file"}}
(fields are optional if unknown)
"""
        intent_result = await self.llm.generate_structured(intent_prompt)
        intent = intent_result.get("intent", "SUBSTANTIVE")
        
        if intent == "CONVERSATIONAL":
            print("[ORCHESTRATOR] Intent: CONVERSATIONAL -> Early exit")
            
            response_prompt = f"""
The user sent a conversational message: "{request.query}"
Reply with a short, polite, natural response (1-2 sentences). Do not offer legal advice.
Return ONLY the text response.
"""
            conv_response = await self.llm.generate_text(response_prompt)
            
            return AgentQueryResponse(
                request_id=request_id,
                answer=conv_response or "Hello! How can I assist you with your IP or legal queries today?",
                agents_used=[],
                citations=[],
                confidence={"score": 1.0, "level": "HIGH"},
                safety={"decision": "SAFE", "requires_escalation": False, "reasoning": "Conversational intent"}
            )
        # --- END LLM Intent Gate ---
        
        quick_actions = []
        if intent == "SUBSTANTIVE":
            quick_actions = self._resolve_quick_actions(intent_result)
            if quick_actions:
                print(f"[ORCHESTRATOR] Resolved Quick Actions: {[qa['label'] for qa in quick_actions]}")
            
        context = AgentContext(
            request_id=request_id,
            original_query=request.query,
            user_id=request.user_id,
            jurisdiction=request.jurisdiction,
            language=request.language
        )
        
        # --- UnfoldIP Integration ---
        unfoldip_used = False
        unfoldip_citations = []
        if request.user_id:
            with SessionLocal() as db_session:
                unfoldip_client = ExternalConnectionManager.get_unfoldip_client(db_session, request.user_id)
                
                # Simple logic to determine if it's useful based on LLM intent or keywords
                query_lower = request.query.lower()
                needs_patent_search = "patent" in query_lower or "prior art" in query_lower or intent_result.get("domain") == "patent"
                
                if unfoldip_client and needs_patent_search:
                    print(f"[ORCHESTRATOR] UnfoldIP is connected. Performing external patent search via MCP...")
                    try:
                        results = await unfoldip_client.search_patents(request.query)
                        if results and isinstance(results, list) and len(results) > 0:
                            unfoldip_used = True
                            
                            # The MCP tool returns a list containing one dict with a 'results' array
                            unfoldip_data = results[0]
                            if "results" in unfoldip_data:
                                actual_results = unfoldip_data["results"]
                            else:
                                actual_results = results # fallback for mock structure
                                
                            answer_parts = [
                                "I searched the UnfoldIP patent database for you. Here are the top results:\n"
                            ]
                                
                            for idx, res in enumerate(actual_results):
                                title = res.get("title", "UnfoldIP Patent Result")
                                doc_number = res.get("document_number", res.get("patent_number", "Unknown"))
                                url = res.get("patent_url", res.get("url", "#"))
                                text = res.get("abstract_snippet", res.get("text", "No abstract available."))
                                
                                unfoldip_citations.append({
                                    "source_title": title,
                                    "chunk_id": url or doc_number or "unfoldip_mcp",
                                    "text": text
                                })
                                
                                answer_parts.append(f"**{idx+1}. [{title}]({url})**")
                                answer_parts.append(f"Patent No: {doc_number}")
                                answer_parts.append(f"Abstract: {text}\n")
                                
                            # Bypass LLM pipeline if UnfoldIP successfully returned results
                            context.final_answer = "\n".join(answer_parts)
                            context.confidence.level = "HIGH"
                            context.safety_decision.decision = "SAFE"
                            
                            print("[ORCHESTRATOR] UnfoldIP search successful. Bypassing LLM pipeline.")
                            
                    except Exception as e:
                        print(f"[ORCHESTRATOR] UnfoldIP MCP call failed: {e}")
                        
        if unfoldip_used:
            citations_dict = [c.dict() for c in context.citations] + unfoldip_citations
            return AgentQueryResponse(
                request_id=context.request_id,
                answer=context.final_answer,
                agents_used=["UnfoldIP"],
                citations=citations_dict,
                quick_actions=quick_actions,
                confidence=context.confidence.dict() if context.confidence else {},
                safety=context.safety_decision.dict() if context.safety_decision else {}
            )
        # --- END UnfoldIP Integration ---
        
        selected_agent_keys = await self.route_query(request.query)
        context.selected_agents = selected_agent_keys
        print(f"[ORCHESTRATOR] Selected agents: {', '.join(selected_agent_keys)}")
        
        # Execute specialist agents concurrently
        tasks = []
        for key in selected_agent_keys:
            agent = self.available_agents[key]
            tasks.append(self._run_agent_safe(agent, context))
            
        results = await asyncio.gather(*tasks)
        
        # Store results in context
        for result in results:
            if result:
                context.agent_results[result.agent_name] = result
                print(f"[ORCHESTRATOR] Completed: {result.agent_name}")
                
        # Run Evidence and Safety Agent
        await self.evidence_agent.run(context)
        print(f"[ORCHESTRATOR] Completed Evidence & Safety validation")
        print(f"[ORCHESTRATOR] Safety Decision: {context.safety_decision.decision}")
        
        # Fallback Router: Only route to general LLM if evidence was truly missing or agent abstained
        has_citations = bool(context.citations)
        needs_fallback = (context.safety_decision.decision in ["ABSTAIN", "ESCALATE"]) or (not has_citations and context.confidence.level == "LOW") or not context.final_answer

        if needs_fallback:
            print(f"[ORCHESTRATOR] Routing to LLM fallback (Citations present: {has_citations}, Decision: {context.safety_decision.decision})")
            
            evidence_snippet = ""
            if has_citations:
                evidence_snippet = "\n\nAvailable references:\n" + "\n".join([f"- {c.source_title}: {c.text[:200]}" for c in context.citations[:3]])

            fallback_prompt = f"""
You are an expert legal and regulatory assistant specializing in Indian IP, Traditional Knowledge, and Formulations.
The user asked: "{request.query}"
{evidence_snippet}

Please provide an authoritative, legally grounded, and helpful answer.
Ensure your tone is professional, objective, and clearly structured. 
If relevant Indian laws or rules apply, explain their principles clearly and guide the user on procedural compliance.
"""
            llm_fallback_answer = await self.llm.generate_text(fallback_prompt)
            
            if llm_fallback_answer:
                context.final_answer = llm_fallback_answer
                context.safety_decision.decision = "ANSWER_WITH_CAUTION"
                context.safety_decision.reasoning = "Answer supplemented via LLM knowledge based on available regulatory context."
        
        # Format Final Response
        citations_dict = [c.dict() for c in context.citations]
        
        # Append external citations
        if unfoldip_citations:
            citations_dict.extend(unfoldip_citations)
            
        agents_used_list = [self.available_agents[k].name for k in selected_agent_keys] + [self.evidence_agent.name]
        if unfoldip_used:
            agents_used_list.append("UnfoldIP")
            
        final_resp = AgentQueryResponse(
            request_id=context.request_id,
            answer=context.final_answer or "An error occurred while generating the response.",
            agents_used=agents_used_list,
            citations=citations_dict,
            quick_actions=quick_actions,
            confidence=context.confidence.dict() if context.confidence else {},
            safety=context.safety_decision.dict() if context.safety_decision else {}
        )

        # Store in Upstash Redis (TTL: 24h = 86400s)
        if cs and ans_cache_key:
            try:
                await cs.set_json(ans_cache_key, final_resp.model_dump(), ex=86400)
            except Exception as ce:
                print(f"[ORCHESTRATOR] Failed to cache agent response: {ce}")

        return final_resp

    async def run_stream(self, request: AgentQueryRequest) -> AsyncGenerator[Dict[str, Any], None]:
        request_id = str(uuid.uuid4())
        print(f"[ORCHESTRATOR_STREAM] Received query: {request.query}")

        # Check Upstash Redis Response Cache (TTL: 24 hours)
        cs = None
        ans_cache_key = None
        try:
            from services.cache_service import get_cache_service
            cs = get_cache_service()
            ans_cache_key = cs.hash_key("agent:ans", request.query)
            cached_resp = await cs.get_json(ans_cache_key)
            if cached_resp is not None and isinstance(cached_resp, dict):
                print(f"[ORCHESTRATOR_STREAM] Response Cache HIT for query: '{request.query[:50]}'")
                yield {
                    "type": "meta",
                    "citations": cached_resp.get("citations", []),
                    "confidence": cached_resp.get("confidence", {}),
                    "agents_used": cached_resp.get("agents_used", []),
                    "quick_actions": cached_resp.get("quick_actions", [])
                }
                cached_answer = cached_resp.get("answer", "")
                words = cached_answer.split(" ")
                for i in range(0, len(words), 3):
                    chunk = " ".join(words[i:i+3]) + (" " if i+3 < len(words) else "")
                    yield {"type": "token", "content": chunk}
                    await asyncio.sleep(0.015)
                yield {"type": "done"}
                return
        except Exception as ce:
            print(f"[ORCHESTRATOR_STREAM] Response cache lookup error: {ce}")

        # Fast Greeting Exit (0ms latency for common greetings)
        greetings = {"hi", "hello", "hey", "good morning", "good afternoon", "good evening", "namaste", "thanks", "thank you", "bye", "goodbye", "who are you", "help"}
        cleaned_query = re.sub(r'[^\w\s]', '', request.query.strip().lower())
        if cleaned_query in greetings:
            yield {
                "type": "meta",
                "citations": [],
                "confidence": {"score": 1.0, "level": "HIGH"},
                "agents_used": [],
                "quick_actions": []
            }
            response_prompt = f"""The user said: "{request.query}". Reply with a brief, friendly, natural response (1-2 sentences). Do not offer legal advice. Return ONLY the text response."""
            async for token in self.llm.generate_text_stream(response_prompt):
                yield {"type": "token", "content": token}
            yield {"type": "done"}
            return

        # 1. Single-Pass Intent & Routing Classification (Fast 1-step)
        yield {"type": "status", "stage": "intent", "message": "Analyzing query and selecting regulatory specialists..."}
        
        classify_prompt = f"""
Analyze the user query: "{request.query}"

Return a JSON object:
{{
  "intent": "CONVERSATIONAL" or "SUBSTANTIVE",
  "selected_agents": ["legal_ip", "prior_art_tk"],
  "domain": "patent",
  "action": "search"
}}
Rules:
- "intent": "CONVERSATIONAL" for casual small talk, greetings, or acknowledgements. Otherwise "SUBSTANTIVE".
- "selected_agents": choose 1-3 from:
  - "legal_ip": Indian Patents Act, sections (e.g. 3(p), 3(d), 3(e)), trademarks, designs, claims.
  - "prior_art_tk": Traditional knowledge, TKDL, ancient Ayurvedic formulations, novelty.
  - "formulation": Classical vs proprietary, ingredients, Rule 158B, AYUSH licensing.
  - "abs": National Biodiversity Authority, ABS approvals, wild plant sourcing.
- "domain" (optional): e.g. "patent", "trademark", "design", "ayush", "legal".
- "action" (optional): e.g. "search", "file", "register", "status".
"""
        classify_result = await self.llm.generate_structured(classify_prompt)
        intent = classify_result.get("intent", "SUBSTANTIVE")

        if intent == "CONVERSATIONAL":
            print("[ORCHESTRATOR_STREAM] Intent: CONVERSATIONAL")
            yield {
                "type": "meta",
                "citations": [],
                "confidence": {"score": 1.0, "level": "HIGH"},
                "agents_used": [],
                "quick_actions": []
            }
            
            response_prompt = f"""
The user sent a conversational message: "{request.query}"
Reply with a short, polite, natural response (1-2 sentences). Do not offer legal advice.
Return ONLY the text response.
"""
            full_conv = ""
            async for token in self.llm.generate_text_stream(response_prompt):
                full_conv += token
                yield {"type": "token", "content": token}

            if not full_conv:
                fallback_msg = "Hello! How can I assist you with your IP or legal queries today?"
                yield {"type": "token", "content": fallback_msg}

            yield {"type": "done"}
            return

        selected_agent_keys = [a for a in classify_result.get("selected_agents", ["legal_ip"]) if a in self.available_agents] or ["legal_ip"]

        # 2. Substantive flow & Quick Actions
        quick_actions = self._resolve_quick_actions(classify_result)
        if quick_actions:
            print(f"[ORCHESTRATOR_STREAM] Resolved Quick Actions: {[qa['label'] for qa in quick_actions]}")

        context = AgentContext(
            request_id=request_id,
            original_query=request.query,
            user_id=request.user_id,
            jurisdiction=request.jurisdiction,
            language=request.language
        )

        # UnfoldIP Integration Check
        unfoldip_used = False
        unfoldip_citations = []
        if request.user_id:
            with SessionLocal() as db_session:
                unfoldip_client = ExternalConnectionManager.get_unfoldip_client(db_session, request.user_id)
                query_lower = request.query.lower()
                needs_patent_search = "patent" in query_lower or "prior art" in query_lower or classify_result.get("domain") == "patent"

                if unfoldip_client and needs_patent_search:
                    yield {"type": "status", "stage": "unfoldip", "message": "Searching external UnfoldIP patent database..."}
                    try:
                        results = await unfoldip_client.search_patents(request.query)
                        if results and isinstance(results, list) and len(results) > 0:
                            unfoldip_used = True
                            unfoldip_data = results[0]
                            actual_results = unfoldip_data.get("results", results) if isinstance(unfoldip_data, dict) else results

                            answer_parts = ["I searched the UnfoldIP patent database for you. Here are the top results:\n"]
                            for idx, res in enumerate(actual_results):
                                title = res.get("title", "UnfoldIP Patent Result")
                                doc_number = res.get("document_number", res.get("patent_number", "Unknown"))
                                url = res.get("patent_url", res.get("url", "#"))
                                text = res.get("abstract_snippet", res.get("text", "No abstract available."))
                                unfoldip_citations.append({
                                    "source_title": title,
                                    "chunk_id": url or doc_number or "unfoldip_mcp",
                                    "text": text
                                })
                                answer_parts.append(f"**{idx+1}. [{title}]({url})**\nPatent No: {doc_number}\nAbstract: {text}\n")

                            unfold_ans = "\n".join(answer_parts)
                            yield {
                                "type": "meta",
                                "citations": unfoldip_citations,
                                "confidence": {"score": 0.95, "level": "HIGH"},
                                "agents_used": ["UnfoldIP"],
                                "quick_actions": quick_actions
                            }
                            words = unfold_ans.split(" ")
                            for i in range(0, len(words), 3):
                                chunk = " ".join(words[i:i+3]) + (" " if i+3 < len(words) else "")
                                yield {"type": "token", "content": chunk}
                                await asyncio.sleep(0.015)
                            yield {"type": "done"}
                            return
                    except Exception as e:
                        print(f"[ORCHESTRATOR_STREAM] UnfoldIP MCP call failed: {e}")

        # 3. Fast Hybrid Retrieval across selected agent domains
        agent_names_str = ", ".join([self.available_agents[k].name for k in selected_agent_keys])
        yield {"type": "status", "stage": "retrieving", "message": f"Querying {agent_names_str} & searching statutory databases..."}

        agent_domains_map = {
            "legal_ip": ["patents", "trademarks", "designs", "ayush"],
            "prior_art_tk": ["patents", "ayush"],
            "formulation": ["ayush", "patents"],
            "abs": ["biodiversity", "ayush"]
        }
        search_domains = list(set([d for k in selected_agent_keys for d in agent_domains_map.get(k, ["patents", "ayush"])]))
        
        try:
            unique_evidence = await self.evidence_agent.rag.search(query=request.query, domains=search_domains, top_k=10)
        except Exception as re_err:
            print(f"[ORCHESTRATOR_STREAM] RAG search error: {re_err}")
            unique_evidence = []
        
        citations_dict = [
            {
                "source_title": e.get("title") or "Regulatory Authority Reference",
                "chunk_id": e.get("chunk_id", ""),
                "snippet": e.get("text", "")[:300],
                "text": e.get("text", "")
            }
            for e in unique_evidence
        ]

        if len(unique_evidence) >= 2:
            conf_score = 0.90
            conf_level = "HIGH"
        elif len(unique_evidence) == 1:
            conf_score = 0.70
            conf_level = "MEDIUM"
        else:
            conf_score = 0.50
            conf_level = "LOW"

        agents_used_list = [self.available_agents[k].name for k in selected_agent_keys] + [self.evidence_agent.name]

        yield {"type": "status", "stage": "synthesizing", "message": "Synthesizing authoritative regulatory response..."}

        # Send metadata before tokens so UI has citations & badges ready
        yield {
            "type": "meta",
            "citations": citations_dict,
            "confidence": {"score": conf_score, "level": conf_level},
            "agents_used": agents_used_list,
            "quick_actions": quick_actions
        }

        # 6. Stream Answer Synthesis
        evidence_str = "\n".join([
            f"--- Evidence ID: {e.get('chunk_id')} ---\nTitle: {e.get('title', 'Indian Statutory Source')}\nSection: {e.get('section_title') or e.get('rule_title') or 'Statutory Rule'}\nText: {e.get('text', '')}"
            for e in unique_evidence[:8]
        ])

        synthesis_system_prompt = (
            "You are IP-SAKTI, an authoritative Indian Intellectual Property and Ayurvedic Regulatory AI assistant. "
            "Your role is to provide clear, legally grounded, professional assessments based on the Indian Patents Act 1970 "
            "(including Section 3(p), 3(d), 3(e)), the Traditional Knowledge Digital Library (TKDL), Drugs & Cosmetics Rules (Rule 158B), "
            "and the National Biodiversity Authority (NBA) Act. Always format your answer with structured Markdown headings, "
            "bullet points, bold highlights, and citations."
        )

        synthesis_user_prompt = f"""
User Inquiry: "{request.query}"

Retrieved Statutory & Regulatory Evidence:
{evidence_str if evidence_str else "Note: Direct statutory chunks from the vector database were limited. Synthesize guidance using core Indian IP and AYUSH principles."}

Instructions:
1. Provide a comprehensive, well-structured, and authoritative answer addressing the user's questions directly.
2. If citing statutory evidence, reference the relevant sections or evidence chunks inline.
3. Clearly break down key considerations (e.g. novelty, traditional knowledge exclusion under Section 3(p), classical vs proprietary status under Rule 158B, NBA ABS approval requirements).
4. Provide actionable guidance and next steps.
5. End with a brief, professional note that this analysis is informational and not formal legal counsel.
"""
        full_answer = ""
        try:
            async for token in self.llm.generate_text_stream(synthesis_user_prompt, system_prompt=synthesis_system_prompt):
                full_answer += token
                yield {"type": "token", "content": token}
        except Exception as se:
            err_msg = f"\n\n[Generation error: {str(se)}]"
            full_answer += err_msg
            yield {"type": "token", "content": err_msg}

        if not full_answer.strip():
            fallback_answer = "I was unable to synthesize a complete regulatory answer. Please try again or rephrase your question."
            full_answer = fallback_answer
            yield {"type": "token", "content": fallback_answer}

        yield {"type": "done"}

        # Cache after the client has the full stream so Redis latency cannot stall SSE.
        if cs and ans_cache_key:
            try:
                final_resp_dict = {
                    "request_id": request_id,
                    "answer": full_answer,
                    "agents_used": agents_used_list,
                    "citations": citations_dict,
                    "quick_actions": quick_actions,
                    "confidence": {"score": conf_score, "level": conf_level},
                    "safety": {"decision": "ANSWER" if conf_level == "HIGH" else "ANSWER_WITH_CAUTION"}
                }
                await cs.set_json(ans_cache_key, final_resp_dict, ex=86400)
            except Exception as ce:
                print(f"[ORCHESTRATOR_STREAM] Failed to cache agent response: {ce}")

    async def _run_agent_safe(self, agent, context):
        try:
            return await agent.run(context)
        except Exception as e:
            print(f"[ORCHESTRATOR] Agent {agent.name} failed: {e}")
            return None
