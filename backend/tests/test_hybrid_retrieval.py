"""
tests/test_hybrid_retrieval.py
Unit tests for Dense + Sparse BM25 Retrieval, Reciprocal Rank Fusion (RRF),
Cross-Encoder Reranking, Domain Filtering, Citation Integrity, and Fallback Handling.
"""

import math
import pytest
from unittest.mock import patch, MagicMock

from rag.config import RRF_K
from rag.fusion import reciprocal_rank_fusion
from rag.sparse_retriever import SparseBM25Index, tokenize_legal_text
from rag.reranker import rerank_documents, rerank
from rag.retriever import retrieve, retrieve_dense, retrieve_sparse
from rag.state import RAGState


# ============================================================
# 1. Deterministic RRF Test
# ============================================================

def test_deterministic_rrf():
    """
    Verify the mathematical exactness of Reciprocal Rank Fusion.
    Formula: RRF_score(d) = sum 1 / (k + rank)
    """
    k = 60
    dense_docs = [
        {"chunk_id": "doc_A", "title": "Doc A", "score": 0.95},  # rank 1
        {"chunk_id": "doc_B", "title": "Doc B", "score": 0.85},  # rank 2
        {"chunk_id": "doc_C", "title": "Doc C", "score": 0.75},  # rank 3
    ]
    sparse_docs = [
        {"chunk_id": "doc_B", "title": "Doc B", "score": 12.5},  # rank 1
        {"chunk_id": "doc_A", "title": "Doc A", "score": 10.2},  # rank 2
        {"chunk_id": "doc_D", "title": "Doc D", "score": 8.0},   # rank 3
    ]

    fused = reciprocal_rank_fusion(dense_docs, sparse_docs, k=k, top_k=10)

    # Calculate expected scores
    score_A = (1.0 / (k + 1)) + (1.0 / (k + 2))
    score_B = (1.0 / (k + 2)) + (1.0 / (k + 1))
    score_C = 1.0 / (k + 3)
    score_D = 1.0 / (k + 3)

    fused_dict = {d["chunk_id"]: d for d in fused}

    assert math.isclose(fused_dict["doc_A"]["rrf_score"], score_A, rel_tol=1e-6)
    assert math.isclose(fused_dict["doc_B"]["rrf_score"], score_B, rel_tol=1e-6)
    assert math.isclose(fused_dict["doc_C"]["rrf_score"], score_C, rel_tol=1e-6)
    assert math.isclose(fused_dict["doc_D"]["rrf_score"], score_D, rel_tol=1e-6)

    # Top two should be doc_A and doc_B (tied top score)
    top_ids = {fused[0]["chunk_id"], fused[1]["chunk_id"]}
    assert top_ids == {"doc_A", "doc_B"}
    assert fused[0]["rrf_score"] > fused[2]["rrf_score"]


# ============================================================
# 2. Deduplication by chunk_id & Metadata Preservation
# ============================================================

def test_deduplication_and_metadata_preservation():
    """Verify that duplicate chunks are merged and all metadata is preserved."""
    dense = [
        {
            "chunk_id": "chunk_patents_1",
            "doc_id": "patents_act_1970",
            "title": "The Patents Act, 1970",
            "section_title": "Section 3(d)",
            "rule_title": None,
            "authority": "Controller General of Patents",
            "start_page": 12,
            "text": "What is not patentable: the mere discovery of a new form of a known substance...",
            "domain": "patents"
        }
    ]
    sparse = [
        {
            "chunk_id": "chunk_patents_1",
            "doc_id": "patents_act_1970",
            "title": "The Patents Act, 1970",
            "section_title": "Section 3(d)",
            "rule_title": "Rule 12",  # Supplemental field from sparse index
            "authority": "Controller General of Patents",
            "start_page": 12,
            "text": "What is not patentable: the mere discovery of a new form of a known substance...",
            "domain": "patents"
        }
    ]

    fused = reciprocal_rank_fusion(dense, sparse, k=60, top_k=5)
    assert len(fused) == 1

    item = fused[0]
    assert item["chunk_id"] == "chunk_patents_1"
    assert item["doc_id"] == "patents_act_1970"
    assert item["title"] == "The Patents Act, 1970"
    assert item["section_title"] == "Section 3(d)"
    assert item["authority"] == "Controller General of Patents"
    assert item["start_page"] == 12
    assert "What is not patentable" in item["text"]
    assert item["domain"] == "patents"
    assert item["dense_rank"] == 1
    assert item["sparse_rank"] == 1


# ============================================================
# 3. Legal Tokenizer Tests
# ============================================================

def test_tokenize_legal_text():
    """Verify legal constructs like section 3(d), rule 158-B, schedule e(1) are preserved."""
    text = "Under Section 3(d) of the Patents Act and Rule 158-B of Drugs and Cosmetics, Schedule E(1) applies."
    tokens = tokenize_legal_text(text)
    assert "3(d)" in tokens
    assert "158-b" in tokens
    assert "e(1)" in tokens
    assert "patents" in tokens
    assert "section" in tokens


# ============================================================
# 4. Sparse BM25 Retrieval & Domain Filtering
# ============================================================

def test_sparse_bm25_retrieval_and_domain_filtering(tmp_path):
    """Verify BM25 indexing, query matching, and domain filtering."""
    corpus = [
        {
            "chunk_id": "ayush_1",
            "doc_id": "ayush_act",
            "title": "Drugs & Cosmetics Rules",
            "section_title": "Rule 158-B",
            "text": "Requirements for grant of license for Ayurvedic drugs including classical texts Charaka Samhita.",
            "domain": "ayush"
        },
        {
            "chunk_id": "patents_1",
            "doc_id": "patents_act",
            "title": "The Patents Act",
            "section_title": "Section 3(p)",
            "text": "An invention which in effect is traditional knowledge is not an invention.",
            "domain": "patents"
        },
        {
            "chunk_id": "biodiversity_1",
            "doc_id": "nba_act",
            "title": "Biological Diversity Act",
            "section_title": "Section 6",
            "text": "Application for intellectual property rights requires approval of National Biodiversity Authority.",
            "domain": "biodiversity"
        }
    ]

    cache_file = tmp_path / "test_corpus.json"
    index = SparseBM25Index(cache_file=cache_file)
    index._build_index(corpus)
    index._initialized = True

    # 1. Query for Rule 158-B without domain filter -> should match ayush_1
    results = index.search("Rule 158-B license requirements", top_k=5)
    assert len(results) > 0
    assert results[0]["chunk_id"] == "ayush_1"
    assert results[0]["section_title"] == "Rule 158-B"

    # 2. Query with domain filter = ["patents"] -> should only return patent chunks
    patent_results = index.search("traditional knowledge", domains=["patents"], top_k=5)
    assert all(r["domain"] == "patents" for r in patent_results)
    assert len(patent_results) == 1
    assert patent_results[0]["chunk_id"] == "patents_1"

    # 3. Query with non-matching domain -> should return empty
    empty_results = index.search("Rule 158-B", domains=["trademarks"], top_k=5)
    assert len(empty_results) == 0


# ============================================================
# 5. Cross-Encoder Reranking Test
# ============================================================

def test_cross_encoder_reranking():
    """Verify cross-encoder semantic scoring and descending order sorting."""
    query = "Is an Ayurvedic traditional formulation patentable under Indian law?"
    candidates = [
        {
            "chunk_id": "doc_unrelated",
            "title": "Designs Act Rules",
            "section_title": "Rule 10",
            "text": "Classification of goods for registration of industrial designs and shape of bottles.",
            "score": 0.5
        },
        {
            "chunk_id": "doc_relevant",
            "title": "Indian Patents Act, 1970",
            "section_title": "Section 3(p)",
            "text": "Inventions not patentable: An invention which, in effect, is traditional knowledge or which is an aggregation or duplication of known properties of traditionally known components.",
            "score": 0.5
        }
    ]

    reranked = rerank_documents(query=query, candidates=candidates, top_k=2)

    assert len(reranked) == 2
    # The relevant document about Section 3(p) and traditional knowledge must rank first
    assert reranked[0]["chunk_id"] == "doc_relevant"
    assert reranked[0]["rerank_score"] > reranked[1]["rerank_score"]
    assert "rerank_score" in reranked[0]


# ============================================================
# 6. Fallback Behavior Tests
# ============================================================

def test_fallback_when_sparse_retrieval_fails():
    """If sparse retrieval raises an exception, retrieve() should fall back to dense candidates."""
    dense_sample = [
        {"chunk_id": "dense_chunk_1", "score": 0.9, "title": "Dense Doc", "text": "Dense content"}
    ]

    state: RAGState = {
        "product_id": 1,
        "user_id": 1,
        "product": {},
        "classification": {},
        "question": "Can I patent this herbal medicine?",
        "retrieval_query": "patent herbal medicine",
        "relevant_domains": ["patents"],
        "dense_documents": None,
        "sparse_documents": None,
        "fused_documents": None,
        "candidate_documents": [],
        "reranked_documents": [],
        "evidence_sufficient": False,
        "evidence_reason": "",
        "answer": "",
        "key_points": [],
        "verification_needed": [],
        "citations": [],
        "citation_verification": [],
        "confidence": "LOW"
    }

    with patch("rag.retriever.retrieve_dense", return_value=dense_sample), \
         patch("rag.retriever.retrieve_sparse", side_effect=Exception("BM25 index IO Error")):
        result_state = retrieve(state)

    # System must not crash and should contain the dense documents as candidate_documents
    assert result_state["candidate_documents"] == dense_sample
    assert result_state["dense_documents"] == dense_sample


def test_fallback_when_reranker_fails():
    """If the cross-encoder raises an exception, rerank() should fall back to RRF candidate order."""
    fused_candidates = [
        {"chunk_id": "doc_1", "rrf_score": 0.03, "title": "Doc 1", "text": "Content 1"},
        {"chunk_id": "doc_2", "rrf_score": 0.02, "title": "Doc 2", "text": "Content 2"},
    ]

    state: RAGState = {
        "product_id": 1,
        "user_id": 1,
        "product": {},
        "classification": {},
        "question": "Testing question",
        "retrieval_query": "Testing query",
        "relevant_domains": [],
        "dense_documents": None,
        "sparse_documents": None,
        "fused_documents": fused_candidates,
        "candidate_documents": fused_candidates,
        "reranked_documents": [],
        "evidence_sufficient": False,
        "evidence_reason": "",
        "answer": "",
        "key_points": [],
        "verification_needed": [],
        "citations": [],
        "citation_verification": [],
        "confidence": "LOW"
    }

    with patch("rag.reranker.get_cross_encoder", side_effect=RuntimeError("CUDA out of memory")):
        result_state = rerank(state)

    # Must fall back gracefully to fused_candidates ordering
    assert len(result_state["reranked_documents"]) == 2
    assert result_state["reranked_documents"][0]["chunk_id"] == "doc_1"
    assert result_state["reranked_documents"][1]["chunk_id"] == "doc_2"


# ============================================================
# 7. Citation Metadata Preservation Test
# ============================================================

def test_citation_metadata_preservation():
    """
    Verify that every retrieved and reranked chunk retains:
    chunk_id, doc_id, title, section_title, rule_title, authority, start_page, text.
    """
    sample_candidate = {
        "chunk_id": "patents_act_1970:12:1:abcd1234",
        "doc_id": "patents_act_1970",
        "title": "The Patents Act, 1970",
        "document_title": "The Patents Act, 1970",
        "section_title": "Section 3(p)",
        "rule_title": "Rule 12",
        "authority": "Controller General of Patents",
        "start_page": 12,
        "page_start": 12,
        "text": "An invention which in effect is traditional knowledge is not patentable.",
        "domain": "patents",
        "score": 0.88
    }

    state: RAGState = {
        "product_id": 10,
        "user_id": 1,
        "product": {},
        "classification": {},
        "question": "Can I patent traditional knowledge?",
        "retrieval_query": "patent traditional knowledge",
        "relevant_domains": ["patents"],
        "dense_documents": [sample_candidate],
        "sparse_documents": [sample_candidate],
        "fused_documents": [sample_candidate],
        "candidate_documents": [sample_candidate],
        "reranked_documents": [],
        "evidence_sufficient": False,
        "evidence_reason": "",
        "answer": "",
        "key_points": [],
        "verification_needed": [],
        "citations": [],
        "citation_verification": [],
        "confidence": "LOW"
    }

    reranked_state = rerank(state)
    top_doc = reranked_state["reranked_documents"][0]

    # Check that none of the citation fields are stripped or corrupted
    assert top_doc["chunk_id"] == "patents_act_1970:12:1:abcd1234"
    assert top_doc["doc_id"] == "patents_act_1970"
    assert top_doc["title"] == "The Patents Act, 1970"
    assert top_doc["section_title"] == "Section 3(p)"
    assert top_doc["rule_title"] == "Rule 12"
    assert top_doc["authority"] == "Controller General of Patents"
    assert top_doc["start_page"] == 12
    assert "traditional knowledge" in top_doc["text"]
    assert "rerank_score" in top_doc
