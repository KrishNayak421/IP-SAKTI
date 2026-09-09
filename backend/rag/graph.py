from langgraph.graph import StateGraph, END
from rag.state import RAGState
from rag.query_builder import build_query
from rag.retriever import retrieve
from rag.reranker import rerank
from rag.evidence import assess_evidence
from rag.generator import generate_answer
from rag.citation_inspector import inspect_citations

def should_generate(state: RAGState) -> str:
    """
    Conditional routing: if evidence is insufficient, we still go to generation 
    to format the abstention safely, or we could route to a fast-fail.
    Here we route to generation regardless, as the generator handles the insufficient state nicely.
    """
    return "generate"

# Build Graph
builder = StateGraph(RAGState)

# Add Nodes
builder.add_node("build_query", build_query)
builder.add_node("retrieve", retrieve)
builder.add_node("rerank", rerank)
builder.add_node("assess_evidence", assess_evidence)
builder.add_node("generate_answer", generate_answer)
builder.add_node("inspect_citations", inspect_citations)

# Add Edges
builder.set_entry_point("build_query")
builder.add_edge("build_query", "retrieve")
builder.add_edge("retrieve", "rerank")
builder.add_edge("rerank", "assess_evidence")

# Conditional Edge (optional if we had multiple routes, but here we just go to generate)
builder.add_conditional_edges("assess_evidence", should_generate, {"generate": "generate_answer"})

builder.add_edge("generate_answer", "inspect_citations")
builder.add_edge("inspect_citations", END)

# Compile the graph
rag_pipeline = builder.compile()

def run_rag_pipeline(initial_state: RAGState) -> RAGState:
    """Execute the compiled LangGraph pipeline."""
    print("[RAG_GRAPH] START")
    final_state = rag_pipeline.invoke(initial_state)
    print("[RAG_GRAPH] END")
    return final_state
