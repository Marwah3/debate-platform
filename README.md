# Debate Platform
Platform pembelajaran debat parlementer berbasis web dengan materi, kuis, gamifikasi, dan evaluator argumen AREL berbantuan RAG.

## Getting Started

Install dependencies, configure `.env.local` (`DATABASE_URL`, `SESSION_SECRET`, `GROQ_API_KEY`, `GROQ_MODEL`, `RAG_SERVICE_URL`, and `RAG_API_KEY`), then run the development server:

```bash
npm run dev
```

`npm run dev` starts both the Next.js dev server and the local RAG service (`rag_service`, port 8001) using the Python virtualenv in `.venv` and `RAG_API_KEY` from `.env.local`, so the AI Evaluator uses Chroma + Groq without a second terminal. If the RAG service is already running it is reused; if it cannot start, Next.js keeps running and the evaluator uses fallback mode. Use `npm run dev:next` for Next.js only, or `npm run dev:rag` for the RAG service only.

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

See [rag_service/README.md](rag_service/README.md) for starting the retrieval service. Generate a 32-byte session secret with `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`; keep it private and use HTTPS in production.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
