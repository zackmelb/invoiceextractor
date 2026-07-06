import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";

const UPLOAD_ROOT = path.join(process.cwd(), "storage", "uploads");

export async function saveUploadedFile(
  userId: string,
  filename: string,
  base64Data: string
): Promise<string> {
  const userDir = path.join(UPLOAD_ROOT, userId);
  await fs.mkdir(userDir, { recursive: true });

  const safeName = filename.replace(/[^a-zA-Z0-9_.-]/g, "_");
  const storedName = `${randomUUID()}-${safeName}`;
  const fullPath = path.join(userDir, storedName);

  await fs.writeFile(fullPath, Buffer.from(base64Data, "base64"));

  // Return a path relative to the upload root so it can be safely re-joined later.
  return path.join(userId, storedName);
}

export async function readUploadedFile(relativePath: string): Promise<Buffer> {
  const fullPath = path.join(UPLOAD_ROOT, relativePath);
  if (!fullPath.startsWith(UPLOAD_ROOT)) {
    throw new Error("Invalid file path");
  }
  return fs.readFile(fullPath);
}
