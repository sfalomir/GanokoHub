import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

const distPath = path.join(process.cwd(), 'dist');

// Serve static files from the dist directory
app.use(express.static(distPath));

// API routes can be added here
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// Fallback to index.html for SPA routing
app.get("*", (req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
