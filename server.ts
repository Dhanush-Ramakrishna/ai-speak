import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";

dotenv.config();

const app = express();
const PORT = 3000;

// Set up body parsing limits higher to accommodate base64 documents
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Initialize Gemini Client
const apiKey = process.env.GEMINI_API_KEY;
const ai = new GoogleGenAI({
  apiKey: apiKey,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// API Routes

// 1. Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", apiKeyConfigured: !!apiKey });
});

// 2. Parse PDF via Gemini (performs layout analysis and raw text extraction)
app.post("/api/parse-pdf", async (req, res) => {
  try {
    const { pdfBase64 } = req.body;
    if (!pdfBase64) {
      return res.status(400).json({ error: "Missing pdfBase64 parameter" });
    }

    if (!apiKey) {
      return res.status(500).json({ error: "Gemini API key is not configured in environment." });
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: [
        {
          inlineData: {
            data: pdfBase64,
            mimeType: "application/pdf",
          },
        },
        "Extract all readable text from this PDF document verbatim. Keep paragraphs, spacing, headers, list numbers, and basic structures intact. Do not summarize, skip content, or explain anything — just output the extracted document text itself. If no readable text is found, return an empty string.",
      ],
    });

    res.json({ text: response.text || "" });
  } catch (error: any) {
    console.error("Error parsing PDF via Gemini:", error);
    res.status(500).json({ error: error.message || "Failed to parse PDF document" });
  }
});

// 3. Summarize document
app.post("/api/summarize", async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) {
      return res.status(400).json({ error: "Missing document text" });
    }

    if (!apiKey) {
      return res.status(500).json({ error: "Gemini API key is not configured." });
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: `You are an advanced reader and analyzer. Provide a highly professional, well-structured, and elegant summary of the following document.
      
Structure your response exactly with these sections (using Markdown format):

# Summary Overview
[A concise 2-3 sentence high-level executive summary of the document's purpose, scope, and core message.]

# Key Takeaways
- **Takeaway 1**: [Bullet point explanation]
- **Takeaway 2**: [Bullet point explanation]
- [Add more as necessary, up to 5 points]

# Action Items & Details
[Outline any explicit action items, next steps, or crucial facts found in the document. If none exist, outline key contextual parameters or definitions.]

Keep the formatting clean, direct, and free of conversational fluff.

Document Text:
${text.substring(0, 80000)}`, // Guard length to avoid extreme context token costs
    });

    res.json({ summary: response.text || "No summary could be generated." });
  } catch (error: any) {
    console.error("Error generating summary:", error);
    res.status(500).json({ error: error.message || "Failed to generate document summary" });
  }
});

// 4. Q&A chat on document
app.post("/api/qa", async (req, res) => {
  try {
    const { documentText, question, chatHistory } = req.body;
    if (!documentText) {
      return res.status(400).json({ error: "Missing document context" });
    }
    if (!question) {
      return res.status(400).json({ error: "Missing user question" });
    }

    if (!apiKey) {
      return res.status(500).json({ error: "Gemini API key is not configured." });
    }

    // Build standard prompt with document context and conversation history
    const historyPrompt = chatHistory && chatHistory.length > 0 
      ? chatHistory.map((msg: any) => `${msg.role === "user" ? "User" : "Assistant"}: ${msg.content}`).join("\n")
      : "";

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: `You are an expert interactive assistant analyzing a document. Answer the user's question precisely, based strictly on the document text provided below. If the answer is not mentioned or cannot be inferred from the document, state that clearly but offer any relevant nearby context from the text.

Document Text context:
---
${documentText.substring(0, 60000)}
---

${historyPrompt ? `Previous Chat History:\n${historyPrompt}\n` : ""}
User's Question: ${question}

Assistant:`,
    });

    res.json({ answer: response.text || "" });
  } catch (error: any) {
    console.error("Error answering document Q&A:", error);
    res.status(500).json({ error: error.message || "Failed to perform Q&A on document" });
  }
});

// 5. Translate text
app.post("/api/translate", async (req, res) => {
  try {
    const { text, targetLanguage } = req.body;
    if (!text) {
      return res.status(400).json({ error: "Missing text to translate" });
    }
    if (!targetLanguage) {
      return res.status(400).json({ error: "Missing target language" });
    }

    if (!apiKey) {
      return res.status(500).json({ error: "Gemini API key is not configured." });
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: `Translate the following text into ${targetLanguage}. Preserve paragraphs, structure, lists, and formatting. Do not include any translation notes, explanations, or conversational prefixes — output ONLY the translated text:

Text:
---
${text}
---`,
    });

    res.json({ translatedText: response.text || "" });
  } catch (error: any) {
    console.error("Error translating text:", error);
    res.status(500).json({ error: error.message || "Translation failed" });
  }
});

// 6. Fetch URL content and extract clean text
app.post("/api/fetch-url", async (req, res) => {
  try {
    const { url } = req.body;
    if (!url) {
      return res.status(400).json({ error: "Missing url parameter" });
    }

    // Quick regex validation of URL
    if (!/^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(url)) {
      return res.status(400).json({ error: "Invalid URL format" });
    }

    const fetchResponse = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      },
    });

    if (!fetchResponse.ok) {
      return res.status(fetchResponse.status).json({ error: `Failed to fetch URL: ${fetchResponse.statusText}` });
    }

    const rawHtml = await fetchResponse.text();

    // Clean HTML scripts and styles to keep payload manageable
    const cleanHtml = rawHtml
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
      .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, "")
      .replace(/<svg\b[^<]*(?:(?!<\/svg>)<[^<]*)*<\/svg>/gi, "")
      .substring(0, 150000); // Truncate extreme websites

    if (!apiKey) {
      // Fallback: simple tag stripping if Gemini is not configured
      const stripped = cleanHtml.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
      return res.json({ text: stripped, title: "Webpage Content" });
    }

    // Ask Gemini to extract the core readable article content, discarding junk
    const geminiResponse = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: `You are an expert article cleaner. Extract only the primary readable content, article text, headers, and core structure from the provided HTML. Completely ignore navigation menus, footers, advertisements, sidebars, cookie notices, and other non-content webpage noise. Output the content clearly as clean text or markdown:

HTML:
${cleanHtml}`,
    });

    // Also try to extract a suitable page title using simple heuristic
    const titleMatch = rawHtml.match(/<title>([^<]*)<\/title>/i);
    const title = titleMatch ? titleMatch[1].trim() : "Webpage Article";

    res.json({ text: geminiResponse.text || "", title });
  } catch (error: any) {
    console.error("Error fetching URL:", error);
    res.status(500).json({ error: error.message || "Failed to fetch and process URL content" });
  }
});

// 7. Premium Text-To-Speech generation via Gemini TTS Model
app.post("/api/premium-tts", async (req, res) => {
  try {
    const { text, voiceName } = req.body;
    if (!text) {
      return res.status(400).json({ error: "Missing text for TTS" });
    }

    const selectedVoice = voiceName || "Kore"; // Puck, Charon, Kore, Fenrir, Zephyr

    if (!apiKey) {
      return res.status(500).json({ error: "Gemini API key is not configured." });
    }

    // Chunk text if it is very long to avoid TTS limits (TTS is best for shorter segments)
    const textSegment = text.substring(0, 600); // 600 chars is plenty for natural premium snippet feedback

    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text: textSegment }] }],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: selectedVoice },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      throw new Error("No audio data returned from Gemini TTS model");
    }

    res.json({ base64Audio, voiceName: selectedVoice });
  } catch (error: any) {
    console.error("Error generating Premium TTS:", error);
    res.status(500).json({ error: error.message || "Failed to generate premium voice audio" });
  }
});

// Vite Dev Middleware & Static Client Serving Setup
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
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
