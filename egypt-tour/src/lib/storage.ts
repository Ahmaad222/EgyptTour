import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

const root = process.env.PRIVATE_UPLOAD_DIR || path.join(process.cwd(), ".private_uploads");
export type StoredPrivateFile = { key: string; sizeBytes: number; mimeType: string; fileName: string };

export class PrivateStorageUnavailableError extends Error {
  constructor() {
    super("Private document uploads and downloads are disabled on this preview until persistent private object storage is configured.");
    this.name = "PrivateStorageUnavailableError";
  }
}

function assertPrivateStorageAvailable() {
  if (process.env.VERCEL === "1") throw new PrivateStorageUnavailableError();
}
export async function savePrivateFile(file: File, directory = root): Promise<StoredPrivateFile> {
  assertPrivateStorageAvailable();
  if (file.size < 1 || file.size > 5 * 1024 * 1024) throw new Error("Files must be between 1 byte and 5 MB.");
  const ext = path.extname(file.name).toLowerCase();
  const allowed: Record<string, string[]> = { ".pdf": ["application/pdf"], ".jpg": ["image/jpeg"], ".jpeg": ["image/jpeg"], ".png": ["image/png"] };
  if (!allowed[ext]?.includes(file.type)) throw new Error("Only matching PDF, JPG, and PNG files are accepted.");
  const bytes = Buffer.from(await file.arrayBuffer());
  const signatureOk = ext === ".pdf"
    ? bytes.subarray(0, 5).toString() === "%PDF-" && bytes.subarray(Math.max(0, bytes.length - 1024)).includes(Buffer.from("%%EOF"))
    : ext === ".png"
      ? bytes.length >= 20 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) && bytes.subarray(-8, -4).toString() === "IEND"
      : bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9;
  if (!signatureOk) throw new Error("The file contents do not match the selected file type.");
  const key = randomUUID(); await mkdir(directory, { recursive: true }); await writeFile(path.join(/*turbopackIgnore: true*/ directory, key), bytes, { flag: "wx" });
  const fileName = path.basename(file.name).replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 255) || `document${ext}`;
  return { key, sizeBytes: file.size, mimeType: file.type, fileName };
}
function safeKey(key: string) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(key)) throw new Error("Invalid private storage key.");
  return key;
}
export async function readPrivateFile(key: string, directory = root) { assertPrivateStorageAvailable(); return readFile(path.join(/*turbopackIgnore: true*/ directory, safeKey(key))); }
export async function deletePrivateFile(key: string, directory = root) { assertPrivateStorageAvailable(); await rm(path.join(/*turbopackIgnore: true*/ directory, safeKey(key)), { force: true }); }

export async function saveAndCreatePrivateRecord<T>(file: File, createRecord: (stored: StoredPrivateFile) => Promise<T>, directory = root) {
  const stored = await savePrivateFile(file, directory);
  try { return { stored, record: await createRecord(stored) }; }
  catch (error) { await deletePrivateFile(stored.key, directory); throw error; }
}
