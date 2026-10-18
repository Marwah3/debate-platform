# Local retrieval experiment

The service reads the two persistent Chroma collections and does not access MySQL or Groq.

## Connect the debate evaluator

The Next.js `/api/evaluate` route retrieves AREL guidance from Chroma and sends that guidance, the motion, the selected side, and the student's argument to Groq. Chroma supplies the debate rubric; the Groq-hosted model uses its general knowledge for motion-specific reasoning. The model does not independently verify current or disputed facts, so the response flags claims that need external sources.

Set these server-side values in `.env.local` (do not use `NEXT_PUBLIC_` variables):

```dotenv
GROQ_API_KEY=your-groq-api-key
GROQ_MODEL=openai/gpt-oss-120b
RAG_SERVICE_URL=http://127.0.0.1:8001
RAG_API_KEY=your-local-rag-key
RAG_COLLECTION=pedoman_debat_arel_multi
```

Use the same `RAG_API_KEY` for the Next.js server and the RAG service. Start the service and Next.js in separate terminals. For deployment, `RAG_SERVICE_URL` must point to a reachable server; `127.0.0.1` only works when both processes share the same machine. The evaluator fails rather than silently skipping Chroma if retrieval is unavailable or returns no guidance.

## Start the service

Run these commands from the project root in PowerShell:

```powershell
$env:RAG_API_KEY = 'choose-a-local-test-key'
& '.venv\Scripts\python.exe' -m uvicorn rag_service.app:app --host 127.0.0.1 --port 8001
```

Check `http://127.0.0.1:8001/health`. It reports each collection's count, embedding model, distance metric, and normalization setting.

## Prepare the comparison queries

Fill `uji_retrieval.json` with exactly 10 query objects. Keep the same mosi and argument when comparing both collections:

```json
{
  "queries": [
    {
      "id": "Q01",
      "mosi": "Mosi debat di sini",
      "argumen": "Argumen uji di sini"
    }
  ]
}
```

The runner refuses to send requests unless there are exactly 10 valid queries.

## Run retrieval comparison

In a second PowerShell terminal, use the same API key as the service:

```powershell
$env:RAG_API_KEY = 'choose-a-local-test-key'
$env:RETRIEVAL_CSV_FILE = 'rag_service/hasil_uji_retrieval_v2.csv'
& '.venv\Scripts\python.exe' rag_service/test_retrieval.py
```

The runner performs 60 paired runs: 10 queries, BM25 and Chroma over the same corpus, and `k` values 2, 3, and 4. It writes ranked chunk IDs, source, retriever score/distance, latency, and a blank `manual_relevance` column to the versioned v2 CSV. Install `rank-bm25` from `requirements.txt` before running the comparison. Label relevance using the AREL-method definition in `desain_uji_answer_correctness.md`; do not treat generic debate guidance as evidence for the motion.

The retrieval experiment uses no MySQL records and makes no Groq calls. Keep this service bound to `127.0.0.1` during local research runs.