import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Gemini client initialization
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("GEMINI_API_KEY is not set in environment variables.");
  }
  const ai = new GoogleGenAI({
    apiKey: apiKey!,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });

  // API endpoint for interview coach
  app.post("/api/coach", async (req, res) => {
    const { question } = req.body;
    const maxRetries = 3;
    let attempt = 0;

    if (!apiKey) {
      return res.status(500).json({ error: "Gemini API Key is missing." });
    }

    while (attempt < maxRetries) {
      try {
        const response = await ai.models.generateContent({
          model: "gemini-1.5-flash",
          contents: `Act as an expert interview coach. Provide a concise, professional answer suggestion for the following interview question: "${question}". Keep it brief and ready to be spoken.`,
        });
        return res.json({ suggestion: response.text });
      } catch (error: any) {
        attempt++;
        console.error(`Gemini API Error (attempt ${attempt}):`, error.message || error);
        if (attempt >= maxRetries) {
          return res.status(500).json({ error: `Failed to generate suggestion: ${error.message || 'Unknown error'}` });
        }
        // Wait a bit before retrying
        await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
      }
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
