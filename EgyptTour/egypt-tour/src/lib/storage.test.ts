import { afterEach, describe, expect, it } from "vitest";
import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { deletePrivateFile, readPrivateFile, saveAndCreatePrivateRecord, savePrivateFile } from "@/lib/storage";

const created: string[] = [];
afterEach(async () => { await Promise.all(created.splice(0).map((key) => deletePrivateFile(key))); });

describe("private document storage validation", () => {
  it("accepts matching PDF, JPEG and PNG signatures and stores opaque keys", async () => {
    const fixtures = [
      new File(["%PDF-1.7\nbody\n%%EOF"], "../safe.pdf", { type: "application/pdf" }),
      new File([new Uint8Array([0xff, 0xd8, 0xff, 0, 0xff, 0xd9])], "photo.jpg", { type: "image/jpeg" }),
      new File([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 73, 69, 78, 68, 0, 0, 0, 0])], "photo.png", { type: "image/png" }),
    ];
    for (const file of fixtures) {
      const saved = await savePrivateFile(file);
      created.push(saved.key);
      expect(saved.key).toMatch(/^[0-9a-f-]{36}$/i);
      expect(saved.fileName).not.toContain("..");
      expect((await readPrivateFile(saved.key)).length).toBe(file.size);
    }
  });

  it("rejects MIME spoofing, invalid extensions, oversized files and traversal keys", async () => {
    await expect(savePrivateFile(new File(["not a pdf"], "doc.pdf", { type: "application/pdf" }))).rejects.toThrow(/contents/);
    await expect(savePrivateFile(new File(["x"], "doc.exe", { type: "application/pdf" }))).rejects.toThrow(/matching/);
    await expect(savePrivateFile(new File([new Uint8Array(5 * 1024 * 1024 + 1)], "large.pdf", { type: "application/pdf" }))).rejects.toThrow(/5 MB/);
    await expect(readPrivateFile("../../outside" )).rejects.toThrow(/storage key/);
  });

  it("cleans only the uploaded file when record creation fails", async () => {
    const directory = await mkdtemp(join(tmpdir(), "egypt-tour-doc-test-"));
    const unrelated = join(directory, "unrelated.keep");
    await writeFile(unrelated, "retain this unrelated file");
    try {
      await expect(saveAndCreatePrivateRecord(
        new File(["%PDF-1.7\nbody\n%%EOF"], "license.pdf", { type: "application/pdf" }),
        async () => { throw new Error("forced database insert failure"); },
        directory,
      )).rejects.toThrow("forced database insert failure");
      expect(await readdir(directory)).toEqual(["unrelated.keep"]);
      await expect(readPrivateFile("../../outside", directory)).rejects.toThrow();
    } finally { await rm(directory, { recursive: true, force: true }); }
  });
});
