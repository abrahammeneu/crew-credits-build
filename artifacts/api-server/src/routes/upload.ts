import { Router, type IRouter } from "express";
import { requireAuth } from "../middlewares/requireAuth";
import path from "path";
import fs from "fs";
import { randomUUID } from "crypto";

const router: IRouter = Router();

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "video/mp4": "mp4",
  "video/webm": "webm",
};

const MAX_SIZE = 20 * 1024 * 1024;

router.post(
  "/upload",
  requireAuth,
  async (req, res): Promise<void> => {
    const contentType = req.headers["content-type"] ?? "";

    if (!contentType.includes("multipart/form-data")) {
      res.status(400).json({ error: "Must be multipart/form-data" });
      return;
    }

    const boundary = contentType.split("boundary=")[1];
    if (!boundary) {
      res.status(400).json({ error: "No boundary in content-type" });
      return;
    }

    const chunks: Buffer[] = [];
    for await (const chunk of req) {
      chunks.push(chunk as Buffer);
    }
    const body = Buffer.concat(chunks);

    const delimiter = Buffer.from(`--${boundary}`);
    const parts: Buffer[] = [];
    let start = 0;

    while (true) {
      const idx = body.indexOf(delimiter, start);
      if (idx === -1) break;
      const partStart = idx + delimiter.length;
      if (body[partStart] === 0x2d && body[partStart + 1] === 0x2d) break;
      const skip = body[partStart] === 0x0d ? 2 : 1;
      const nextIdx = body.indexOf(delimiter, partStart + skip);
      if (nextIdx === -1) break;
      const partEnd = nextIdx - 2;
      parts.push(body.slice(partStart + skip, partEnd));
      start = nextIdx;
    }

    const urls: string[] = [];

    for (const part of parts) {
      const headerEnd = part.indexOf("\r\n\r\n");
      if (headerEnd === -1) continue;

      const headerStr = part.slice(0, headerEnd).toString();
      const contentTypeMatch = headerStr.match(/Content-Type:\s*([^\r\n]+)/i);
      const mimeType = contentTypeMatch ? contentTypeMatch[1].trim() : "image/jpeg";

      const ext = ALLOWED_TYPES[mimeType];
      if (!ext) continue;

      const fileData = part.slice(headerEnd + 4);
      if (fileData.length > MAX_SIZE) continue;

      const filename = `${randomUUID()}.${ext}`;
      const filePath = path.join(UPLOAD_DIR, filename);
      fs.writeFileSync(filePath, fileData);
      urls.push(`/api/uploads/${filename}`);
    }

    if (urls.length === 0) {
      res.status(400).json({ error: "No valid files found" });
      return;
    }

    res.json({ urls });
  },
);

export default router;
