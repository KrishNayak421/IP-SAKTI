from langgraph.graph import StateGraph, END
from roadmap.state import RoadmapState
from roadmap.questions import build_roadmap_questions
from roadmap.retriever import retrieve_roadmap_evidence
from rag.reranker import rerank
from rag.evidence import assess_evidence
from roadmap.generator import generate_roadmap
from rag.citation_inspector import inspect_citations

def should_generate(state: RoadmapState) -> str:
    return "generate"

# Build Graph
builder = StateGraph(RoadmapState)

# Add Nodes
builder.add_node("build_roadmap_questions", build_roadmap_questions)
builder.add_node("retrieve_roadmap_evidence", retrieve_roadmap_evidence)
builder.add_node("rerank", rerank)
builder.add_node("assess_evidence", assess_evidence)
builder.add_node("generate_roadmap", generate_roadmap)
builder.add_node("inspect_citations", inspect_citations)

# Add Edges
builder.set_entry_point("build_roadmap_questions")
builder.add_edge("build_roadmap_questions", "retrieve_roadmap_evidence")
builder.add_edge("retrieve_roadmap_evidence", "rerank")
builder.add_edge("rerank", "assess_evidence")

builder.add_conditional_edges("assess_evidence", should_generate, {"generate": "generate_roadmap"})

builder.add_edge("generate_roadmap", "inspect_citations")
builder.add_edge("inspect_citations", END)

# Compile the graph
roadmap_pipeline = builder.compile()

def run_roadmap_pipeline(initial_state: RoadmapState) -> RoadmapState:
    """Execute the compiled LangGraph pipeline for Compliance Roadmap."""
    print("[ROADMAP_GRAPH] START")
    final_state = roadmap_pipeline.invoke(initial_state)
    print("[ROADMAP_GRAPH] END")
    return final_state
