import hmac
import os
import time
from functools import lru_cache
from pathlib import Path
from typing import Any

import chromadb
from chromadb.utils import embedding_functions
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field


PROJECT_ROOT = Path(__file__).resolve().parents[1]
CHROMA_DIR = Path(os.getenv("CHROMA_DIR", str(PROJECT_ROOT / "chroma_data")))
RAG_API_KEY = os.getenv("RAG_API_KEY", "")
COLLECTIONS = {
    "pedoman_debat_arel": {
        "model": "all-MiniLM-L6-v2",
        "normalize_embeddings": False,
        "metric": "cosine",
    },
    "pedoman_debat_arel_multi": {
        "model": "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2",
        "normalize_embeddings": True,
        "metric": "cosine",
    },
}

client = chromadb.PersistentClient(path=str(CHROMA_DIR))
app = FastAPI(title="Debate Material Retrieval", version="1.0.0")


class RetrievalRequest(BaseModel):
    mosi: str = Field(default="", max_length=2_000)
    argumen: str = Field(min_length=1, max_length=20_000)
    k: int = Field(default=4, ge=1, le=10)
    collection: str


@lru_cache(maxsize=2)
def get_embedding_function(collection_name: str):
    config = COLLECTIONS[collection_name]
    return embedding_functions.SentenceTransformerEmbeddingFunction(
        model_name=config["model"],
        normalize_embeddings=config["normalize_embeddings"],
    )


@lru_cache(maxsize=2)
def get_collection(collection_name: str):
    if collection_name not in COLLECTIONS:
        raise ValueError("Collection is not allowed")
    return client.get_collection(
        name=collection_name,
        embedding_function=get_embedding_function(collection_name),
    )


@app.get("/health")
def health() -> dict[str, Any]:
    available: dict[str, Any] = {}
    for name, config in COLLECTIONS.items():
        try:
            collection = client.get_collection(name=name, embedding_function=None)
            metric = collection.configuration.get("hnsw", {}).get("space")
            available[name] = {
                "available": True,
                "count": collection.count(),
                "model": config["model"],
                "metric": metric,
                "normalize_embeddings": config["normalize_embeddings"],
            }
        except Exception as error:
            available[name] = {"available": False, "error": str(error)}

    return {"status": "ok", "chroma_dir": str(CHROMA_DIR), "collections": available}


@app.post("/retrieve")
def retrieve(
    request: RetrievalRequest,
    x_api_key: str | None = Header(default=None, alias="X-API-Key"),
) -> dict[str, Any]:
    if not RAG_API_KEY:
        raise HTTPException(status_code=503, detail="RAG_API_KEY is not configured")
    if not x_api_key or not hmac.compare_digest(x_api_key, RAG_API_KEY):
        raise HTTPException(status_code=401, detail="Invalid API key")
    if request.collection not in COLLECTIONS:
        raise HTTPException(status_code=400, detail="Collection is not allowed")

    try:
        collection = get_collection(request.collection)
        result_count = collection.count()
        if result_count == 0:
            return {
                "collection": request.collection,
                "model": COLLECTIONS[request.collection]["model"],
                "metric": COLLECTIONS[request.collection]["metric"],
                "duration_ms": 0.0,
                "results": [],
            }

        query = f"Mosi: {request.mosi}\nArgumen: {request.argumen}"
        started = time.perf_counter()
        matches = collection.query(
            query_texts=[query],
            n_results=min(request.k, result_count),
            include=["documents", "metadatas", "distances"],
        )
        duration_ms = round((time.perf_counter() - started) * 1000, 3)

        results = []
        ids = matches.get("ids", [[]])[0]
        documents = matches.get("documents", [[]])[0]
        metadatas = matches.get("metadatas", [[]])[0]
        distances = matches.get("distances", [[]])[0]
        for index, chunk_id in enumerate(ids):
            metadata = metadatas[index] or {}
            results.append({
                "rank": index + 1,
                "id": chunk_id,
                "text": documents[index],
                "source": metadata.get("source"),
                "chunk_index": metadata.get("chunk_index"),
                "distance": distances[index],
            })

        return {
            "collection": request.collection,
            "model": COLLECTIONS[request.collection]["model"],
            "metric": COLLECTIONS[request.collection]["metric"],
            "duration_ms": duration_ms,
            "results": results,
        }
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(status_code=503, detail=f"Retrieval failed: {error}") from error