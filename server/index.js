import express from "express";
import { readFileSync } from "node:fs";

// Pre-computed LLM evaluations of the first 100 `query=paris&menu[category]=flat`
// results, scored against a fixed buyer brief. Frozen to JSON — no live model call.
const data = JSON.parse(
  readFileSync(new URL("./data/evaluations.json", import.meta.url), "utf8"),
);

const PORT = Number(process.env.PORT ?? 3001);
// Simulated per-request latency so that fetching scores for a page of results
// one-by-one is visibly slow — the motivation for a batch endpoint.
const LATENCY_MIN = Number(process.env.EVAL_LATENCY_MIN_MS ?? 250);
const LATENCY_MAX = Number(process.env.EVAL_LATENCY_MAX_MS ?? 600);

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const randomLatency = () =>
  LATENCY_MIN + Math.floor(Math.random() * Math.max(0, LATENCY_MAX - LATENCY_MIN));

const app = express();
app.use(express.json());

// Permissive CORS so the endpoint can be called directly from the Vite app
// (the dev server also proxies `/api` to this port — see vite.config.ts).
app.use((req, res, next) => {
  res.set("Access-Control-Allow-Origin", "*");
  res.set("Access-Control-Allow-Headers", "Content-Type");
  res.set("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, count: data.count });
});

// The buyer brief the evaluations were scored against.
app.get("/api/brief", (_req, res) => {
  res.json(data.brief);
});

// Single-property evaluation by Algolia ObjectID.
app.get("/api/evaluations/:objectID", async (req, res) => {
  await wait(randomLatency());
  const evaluation = data.evaluations[req.params.objectID];
  if (!evaluation) {
    return res
      .status(404)
      .json({ error: "No evaluation for that objectID", objectID: req.params.objectID });
  }
  res.json(evaluation);
});

app.listen(PORT, () => {
  console.log(`Evaluation API listening on http://localhost:${PORT}`);
  console.log(`  GET /api/health`);
  console.log(`  GET /api/brief`);
  console.log(`  GET /api/evaluations/:objectID`);
});
