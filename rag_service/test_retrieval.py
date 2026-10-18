import csv
import json
import os
import re
import sys
import time
from pathlib import Path

import chromadb
import requests
from rank_bm25 import BM25Okapi


PROJECT_ROOT = Path(__file__).resolve().parents[1]
QUERY_FILE = Path(os.getenv("RETRIEVAL_QUERY_FILE", str(PROJECT_ROOT / "uji_retrieval.json")))
OUTPUT_FILE = Path(os.getenv("RETRIEVAL_CSV_FILE", str(PROJECT_ROOT / "rag_service" / "hasil_uji_retrieval_v2.csv")))
SERVICE_URL = os.getenv("RAG_SERVICE_URL", "http://127.0.0.1:8001").rstrip("/")
API_KEY = os.getenv("RAG_API_KEY", "")
CHROMA_DIR = Path(os.getenv("CHROMA_DIR", str(PROJECT_ROOT / "chroma_data")))
VECTOR_COLLECTION = os.getenv("RAG_COLLECTION", "pedoman_debat_arel_multi")
K_VALUES = [2, 3, 4]
CSV_FIELDS = [
    "query_id",
    "mosi",
    "argumen",
    "retriever",
    "collection",
    "retriever_model",
    "k",
    "rank",
    "chunk_id",
    "source",
    "chunk_index",
    "score",
    "distance",
    "duration_ms",
    "manual_relevance",
]


def tokenize(text: str) -> list[str]:
    return re.findall(r"\w+", text.lower())


def load_corpus() -> tuple[list[str], list[str], list[dict]]:
    client = chromadb.PersistentClient(path=str(CHROMA_DIR))
    collection = client.get_collection(name=VECTOR_COLLECTION, embedding_function=None)
    records = collection.get(include=["documents", "metadatas"])
    documents = [document or "" for document in records["documents"]]
    if not documents:
        raise ValueError(f"Chroma collection is empty: {VECTOR_COLLECTION}")
    return records["ids"], documents, records["metadatas"]


def load_queries() -> list[dict[str, str]]:
    if not QUERY_FILE.exists():
        raise FileNotFoundError(f"Query file not found: {QUERY_FILE}")

    with QUERY_FILE.open(encoding="utf-8") as file:
        payload = json.load(file)

    queries = payload.get("queries") if isinstance(payload, dict) else payload
    if not isinstance(queries, list) or len(queries) != 10:
        raise ValueError("uji_retrieval.json must contain exactly 10 queries.")

    normalized = []
    seen_ids = set()
    for index, query in enumerate(queries, start=1):
        if not isinstance(query, dict):
            raise ValueError(f"Query {index} must be an object.")
        query_id = str(query.get("id", f"Q{index:02d}")).strip()
        mosi = str(query.get("mosi", "")).strip()
        argumen = str(query.get("argumen", "")).strip()
        if not query_id or query_id in seen_ids or not mosi or not argumen:
            raise ValueError(f"Query {index} needs a unique id, mosi, and argumen.")
        seen_ids.add(query_id)
        normalized.append({"id": query_id, "mosi": mosi, "argumen": argumen})
    return normalized


def main() -> int:
    try:
        queries = load_queries()
    except (OSError, ValueError, json.JSONDecodeError) as error:
        print(f"Cannot start retrieval comparison: {error}", file=sys.stderr)
        return 2

    if not API_KEY:
        print("Set RAG_API_KEY before running the retrieval comparison.", file=sys.stderr)
        return 2

    try:
        chunk_ids, documents, metadatas = load_corpus()
    except Exception as error:
        print(f"Cannot load comparison corpus: {error}", file=sys.stderr)
        return 2

    bm25 = BM25Okapi([tokenize(document) for document in documents])
    headers = {"X-API-Key": API_KEY}
    rows = []
    for query in queries:
        query_text = f"Mosi: {query['mosi']}\nArgumen: {query['argumen']}"
        started = time.perf_counter()
        scores = bm25.get_scores(tokenize(query_text))
        ranked_indices = sorted(range(len(scores)), key=lambda index: (scores[index], -index), reverse=True)
        bm25_duration = round((time.perf_counter() - started) * 1000, 3)

        for k in K_VALUES:
            for rank, index in enumerate(ranked_indices[:k], start=1):
                metadata = metadatas[index] or {}
                rows.append({
                    "query_id": query["id"],
                    "mosi": query["mosi"],
                    "argumen": query["argumen"],
                    "retriever": "BM25",
                    "collection": VECTOR_COLLECTION,
                    "retriever_model": "rank-bm25/BM25Okapi",
                    "k": k,
                    "rank": rank,
                    "chunk_id": chunk_ids[index],
                    "source": metadata.get("source"),
                    "chunk_index": metadata.get("chunk_index"),
                    "score": scores[index],
                    "distance": "",
                    "duration_ms": bm25_duration,
                    "manual_relevance": "",
                })

            response = requests.post(
                f"{SERVICE_URL}/retrieve",
                headers=headers,
                json={
                    "mosi": query["mosi"],
                    "argumen": query["argumen"],
                    "k": k,
                    "collection": VECTOR_COLLECTION,
                },
                timeout=120,
            )
            response.raise_for_status()
            payload = response.json()
            for result in payload.get("results", []):
                rows.append({
                    "query_id": query["id"],
                    "mosi": query["mosi"],
                    "argumen": query["argumen"],
                    "retriever": "Chroma",
                    "collection": VECTOR_COLLECTION,
                    "retriever_model": payload.get("model"),
                    "k": k,
                    "rank": result.get("rank"),
                    "chunk_id": result.get("id"),
                    "source": result.get("source"),
                    "chunk_index": result.get("chunk_index"),
                    "score": "",
                    "distance": result.get("distance"),
                    "duration_ms": payload.get("duration_ms"),
                    "manual_relevance": "",
                })

    OUTPUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    with OUTPUT_FILE.open("w", newline="", encoding="utf-8-sig") as file:
        writer = csv.DictWriter(file, fieldnames=CSV_FIELDS)
        writer.writeheader()
        writer.writerows(rows)

    print(f"Completed {len(queries) * 2 * len(K_VALUES)} paired retrieval runs.")
    print(f"Saved {len(rows)} ranked chunk rows to {OUTPUT_FILE}.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())