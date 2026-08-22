import express from "express";
import dotenv from "dotenv";
import OpenAI from "openai";

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;
const client = process.env.OPENAI_API_KEY ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null;

app.use(express.json({ limit: "12mb" }));
app.use(express.static("public"));

const PRICES = {
  mowing: { weekly: 25, biweekly: 52.50, monthly: 80 },
  bush: { medium: 15, large: 25 },
  weeds: { small: 15, medium: 35, large: 45 },
  leaves: { small: 15, medium: 35, large: 50 },
  blowing: { medium: 15, large: 30 },
  seasonal: { oneTime: 125 }
};

function money(n) {
  return Math.round(n * 100) / 100;
}

function calculate(items = []) {
  const breakdown = [];
  let total = 0;

  for (const item of items) {
    const service = item.service;
    const size = item.size;
    let price = null;
    let label = "";

    if (service === "mowing" && PRICES.mowing[size] != null) {
      price = PRICES.mowing[size];
      label = `Lawn mowing & edging — ${size}`;
    } else if (service === "bush" && PRICES.bush[size] != null) {
      price = PRICES.bush[size];
      label = `Bush trimming — ${size}`;
    } else if (service === "weeds" && PRICES.weeds[size] != null) {
      price = PRICES.weeds[size];
      label = `Weed removal — ${size}`;
    } else if (service === "leaves" && PRICES.leaves[size] != null) {
      price = PRICES.leaves[size];
      label = `Leaf raking — ${size}`;
    } else if (service === "blowing" && PRICES.blowing[size] != null) {
      price = PRICES.blowing[size];
      label = `Blowing surfaces — ${size}`;
    } else if (service === "seasonal" && size === "oneTime") {
      price = PRICES.seasonal.oneTime;
      label = "Seasonal cleanup — one time";
    }

    if (price != null) {
      total += price;
      breakdown.push({ label, price });
    }
  }

  return { breakdown, total: money(total) };
}

app.get("/api/status", (_req, res) => {
  res.json({ aiAvailable: Boolean(client) });
});

app.post("/api/estimate", async (req, res) => {
  if (!client) {
    return res.status(503).json({
      error: "AI photo estimating is not configured. The manual estimator still works."
    });
  }

  const { image, notes = "" } = req.body || {};
  if (!image || typeof image !== "string" || !image.startsWith("data:image/")) {
    return res.status(400).json({ error: "Please upload a valid yard photo." });
  }

  try {
    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-5.6-luna",
      input: [{
        role: "user",
        content: [
          {
            type: "input_text",
            text: `You are a conservative lawn-care photo estimator for Lawn & Yard Care.
Use ONLY the services and size tiers listed below. Do not invent prices.
Your job is to identify visible work, choose a size tier, and return JSON.

Allowed services:
- mowing: weekly | biweekly | monthly
- bush: medium | large
- weeds: small | medium | large
- leaves: small | medium | large
- blowing: medium | large
- seasonal: oneTime

Pricing is applied by the server, not by you.

Rules:
- Only include a service when it is reasonably visible in the photo.
- Do not assume hidden areas.
- If a task cannot be confidently sized, use the smaller reasonable tier and explain uncertainty.
- Seasonal cleanup is appropriate only when the photo shows a broad cleanup job rather than a single small task.
- For mowing, choose a frequency only if the customer notes support it; otherwise omit mowing.
- Return valid JSON only with this shape:
{
  "summary": "short description",
  "items": [{"service":"bush","size":"large","reason":"..."}],
  "confidence": "high|medium|low",
  "questions": ["optional question"]
}
Customer notes: ${String(notes).slice(0, 1000)}`
          },
          { type: "input_image", image_url: image }
        ]
      }]
    });

    let raw = response.output_text || "";
    raw = raw.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();

    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return res.status(502).json({ error: "The AI returned an invalid estimate. Please try again." });
    }

    const safeItems = Array.isArray(parsed.items) ? parsed.items.slice(0, 8) : [];
    const result = calculate(safeItems);

    res.json({
      ai: {
        summary: parsed.summary || "Photo reviewed.",
        confidence: parsed.confidence || "low",
        questions: Array.isArray(parsed.questions) ? parsed.questions.slice(0, 5) : []
      },
      ...result
    });
  } catch (error) {
    console.error("AI estimate error:", error?.message || error);
    res.status(500).json({
      error: "The AI estimate could not be completed. You can still use the manual estimator."
    });
  }
});

app.listen(port, () => {
  console.log(`Lawn & Yard Care running on http://localhost:${port}`);
});
