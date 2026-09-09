# IP-SAKTI Sahayak: Comprehensive Feature Guide

IP-SAKTI Sahayak is an advanced, AI-powered regulatory and intellectual property (IP) compliance platform designed for the Indian context. It bridges the gap between complex legal documents, traditional knowledge, and modern formulations by offering an ecosystem of specialized AI agents and analytical engines.

Here is a detailed breakdown of each and every feature in the project to present to the judges:

---

## 1. Automated Product Classification & Analysis
When a user uploads a new product or formulation (e.g., an Ayurvedic medicine or cosmetic), the system automatically processes the description, ingredients, claims, and manufacturing process.
* **Ingredient Extraction:** Identifies botanical resources, synthetic compounds, and classical references.
* **Regulatory Classification:** Determines the likely regulatory bucket (e.g., Ayush, FSSAI, Drugs & Cosmetics).
* **Risk Flags:** Immediately highlights potential issues, such as the use of restricted biological resources.

## 2. Multi-Agent Regulatory Intelligence (Agentic RAG)
Instead of a standard Chatbot or simple RAG (Retrieval-Augmented Generation), IP-SAKTI uses a **5-Agent System** coordinated by a central orchestrator. When a user asks a regulatory question, the orchestrator routes it concurrently to specialized AI agents:
* **Legal & IP Agent:** Rewrites the query to target patents, trademarks, Sections, and Rules in the Indian legal corpus.
* **Prior-Art & TK Agent:** Transforms the query to search Traditional Knowledge Digital Library (TKDL) and prior-art documentation.
* **Formulation Agent:** Analyzes product ingredients and constructs searches for regulatory classifications.
* **ABS & Biodiversity Agent:** Focuses exclusively on Access and Benefit-Sharing (ABS) and Biological Diversity Act compliance.
* **Evidence, Citation & Safety Agent:** A final validation agent that deduplicates retrieved evidence, verifies if the claims are backed by the corpus, assigns a confidence score (`HIGH`, `MEDIUM`, `LOW`), and determines a safety decision (`ANSWER`, `ANSWER_WITH_CAUTION`, `ABSTAIN`, `ESCALATE`).

## 3. Intelligent LLM Fallback Router
To prevent the system from getting "stuck" when the local legal Pinecone corpus lacks sufficient evidence, the Orchestrator features a smart fallback mechanism.
* If the `Evidence Agent` yields a `LOW` confidence or decides to `ABSTAIN` due to insufficient RAG evidence, the Orchestrator transparently intercepts the flow.
* It routes the query directly to the core LLM to generate a helpful response based on its broad, pre-trained legal knowledge, ensuring the user always gets a constructive answer, accompanied by a safety disclaimer.

## 4. Compliance Risk Scanner
A dedicated module that performs a deep dive into the product's regulatory compliance profile.
* **Overall Scoring:** Calculates a numeric risk score and assigns an overall risk level (`LOW`, `MEDIUM`, `HIGH`).
* **Granular Flagging:** Analyzes specific compliance vectors such as misleading claims, banned ingredients, and labeling requirements.
* **Visual Reports:** Displays the risk matrix interactively in the frontend using the `RiskScannerClient`.

## 5. Dynamic Compliance Roadmap Generator
Taking the guesswork out of product launches, this feature generates a step-by-step, actionable roadmap for market entry.
* **Tailored Milestones:** Based on the product's specific classification and ingredients, it dynamically generates required steps (e.g., specific Ayush licenses, FSSAI registration, or NBA approval).
* **Graph-Based Reasoning:** Utilizes LangGraph to reason through the necessary prerequisites before assigning statuses (`COMPLETED`, `IN_PROGRESS`, `REVIEW_REQUIRED`).
* **Visual Tracking:** Users can view their personalized roadmap directly in the frontend interface.

## 6. Strategic IP Analyzer
A specialized analytical engine focusing solely on the intellectual property potential of the formulation.
* **Patentability Assessment:** Evaluates novelty, inventive step, and industrial applicability against Section 3 exclusions of the Indian Patents Act.
* **Multi-domain Strategy:** Recommends a holistic IP strategy that might include a mix of Patent filing, Trademarking the brand, or registering Designs.
* **TKDL Defense:** Evaluates if the formulation risks being rejected due to existing traditional knowledge.

## 7. Advanced Document Ingestion & Vector Storage
The backbone of the system's knowledge is its ingestion pipeline.
* **Format Agnostic:** Capable of digesting PDFs, TXTs, and JSON documents.
* **Legal Structure-Aware Chunking:** Intelligently splits documents based on legal hierarchies (Chapters, Sections, Subsections) rather than arbitrary word counts, preserving context.
* **BAAI/bge-m3 Embeddings:** Utilizes state-of-the-art multilingual embeddings tailored for complex terminology.
* **Incremental SHA-256 Ingestion:** Only processes new or modified documents to the Pinecone Vector Database, saving time and compute resources.

## 8. Secure Authentication & User Management
* **Google OAuth Integration:** Secure, seamless login flow without the need for manual password management.
* **Isolated Workspaces:** Users can manage multiple separate products and formulations, keeping the analyses, risk scans, and chat histories contextualized to the specific product they are viewing.

---
*Note for Judges: IP-SAKTI Sahayak is not just a chatbot—it is an end-to-end AI workflow combining generative AI, specialized autonomous agents, and deterministic compliance logic.*
