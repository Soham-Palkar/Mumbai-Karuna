import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", env: process.env.NODE_ENV });
  });

  // API Route for sending notifications (proxies to Resend)
  app.post("/api/notify", async (req, res) => {
    console.log(`[API] Received notification request for ${req.body.to}`);
    const { to, subject, html } = req.body;
    const RESEND_API_KEY = process.env.RESEND_API_KEY;

    if (!RESEND_API_KEY) {
      console.warn("[API] RESEND_API_KEY is not defined. Skipping email.");
      return res.status(200).json({ success: true, mocked: true });
    }

    try {
      console.log("[API] Calling Resend API...");
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: "NGO Coordinator <ngo@updates.yourdomain.com>",
          to,
          subject,
          html,
        }),
      });

      const data = await response.json();
      console.log(`[API] Resend API responded with status ${response.status}`);
      res.status(response.status).json(data);
    } catch (error) {
      console.error("[API] Error calling Resend API:", error);
      res.status(500).json({ error: "Failed to send notification via Resend.", details: error instanceof Error ? error.message : String(error) });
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
    // Production serving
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
