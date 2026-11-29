import { afterAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { PrismaClient } from "@prisma/client";
import { readPrivateFile, saveAndCreatePrivateRecord } from "@/lib/storage";
import { getOptionalTestDatabaseUrl, INACTIVE_TEST_DATABASE_URL } from "../../scripts/test-database-safety.mjs";

const testUrl = getOptionalTestDatabaseUrl();
const enabled = process.env.RUN_PG_INTEGRATION === "true";
const pgDescribe = enabled ? describe : describe.skip;
const prisma = new PrismaClient({ datasources: { db: { url: testUrl ?? INACTIVE_TEST_DATABASE_URL } } });

pgDescribe("PostgreSQL private document cleanup", () => {
  afterAll(async () => { await prisma.$disconnect(); });

  it("removes only an uploaded file when the real PostgreSQL insert fails", async () => {
    const directory = await mkdtemp(join(tmpdir(), "egypt-tour-pg-doc-"));
    const unrelatedPath = join(directory, "unrelated.keep");
    const marker = randomUUID();
    await writeFile(unrelatedPath, "preserve unrelated user data");
    let key = "";
    try {
      await expect(saveAndCreatePrivateRecord(
        new File(["%PDF-1.7\nPostgreSQL cleanup fixture\n%%EOF"], "license.pdf", { type: "application/pdf" }),
        async (stored) => {
          key = stored.key;
          return prisma.agencyDocument.create({ data: { agencyId: `missing-${marker}`, type: "LICENSE", storageKey: stored.key, fileName: stored.fileName, mimeType: stored.mimeType, sizeBytes: stored.sizeBytes } });
        },
        directory,
      )).rejects.toThrow();
      expect(key).toMatch(/^[0-9a-f-]{36}$/i);
      await expect(readPrivateFile(key, directory)).rejects.toMatchObject({ code: "ENOENT" });
      expect(await readdir(directory)).toEqual(["unrelated.keep"]);
      expect(await prisma.agencyDocument.findFirst({ where: { storageKey: key } })).toBeNull();
      expect((await readFile(unrelatedPath, "utf8"))).toBe("preserve unrelated user data");
    } finally { await rm(directory, { recursive: true, force: true }); }
  });
});
