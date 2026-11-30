import { describe, expect, it, vi } from "vitest";
import {
  getOptionalTestDatabaseUrl,
  requireTestDatabaseUrl,
  validateTestDatabaseUrl,
  withRequiredTestDatabase,
} from "../../scripts/test-database-safety.mjs";

const localUrl = "postgresql://egypt:egypt_dev_pw@localhost:5432/egypt_tour_test?schema=public";

describe("isolated PostgreSQL test database guard", () => {
  it.each([
    ["localhost", "postgresql://egypt:pw@localhost:5432/egypt_tour_test?schema=public"],
    ["IPv4 loopback", "postgresql://egypt:pw@127.0.0.1:5432/egypt_tour_test?schema=public"],
    ["IPv6 loopback", "postgresql://egypt:pw@[::1]:5432/egypt_tour_test?schema=public"],
  ])("accepts the trusted local %s host", (_label, url) => {
    expect(validateTestDatabaseUrl(url)).toBe(url);
  });

  it.each([
    ["wrong database", "postgresql://egypt:pw@localhost:5432/egypt_tour?schema=public"],
    ["remote host", "postgresql://egypt:private-secret@db.example.net:5432/egypt_tour_test?schema=public"],
    ["malformed URL", "not-a-postgres-url"],
    ["wrong schema", "postgresql://egypt:pw@localhost:5432/egypt_tour_test?schema=private"],
    ["missing schema", "postgresql://egypt:pw@localhost:5432/egypt_tour_test"],
    ["duplicate schema", "postgresql://egypt:pw@localhost:5432/egypt_tour_test?schema=public&schema=public"],
    ["invalid protocol", "mysql://egypt:pw@localhost:5432/egypt_tour_test?schema=public"],
  ])("rejects %s", (_label, url) => {
    expect(() => validateTestDatabaseUrl(url)).toThrow("DATABASE_URL_TEST must target local PostgreSQL database egypt_tour_test with schema=public.");
  });

  it("accepts custom ports only when the host remains trusted local PostgreSQL", () => {
    expect(validateTestDatabaseUrl("postgresql://egypt:pw@[::1]:55432/egypt_tour_test?schema=public")).toContain(":55432/");
    expect(() => validateTestDatabaseUrl("postgresql://egypt:pw@remote.example:55432/egypt_tour_test?schema=public")).toThrow();
  });

  it("requires DATABASE_URL_TEST when integration tests are enabled and never substitutes DATABASE_URL", () => {
    const env = { RUN_PG_INTEGRATION: "true", DATABASE_URL: "postgresql://app:secret@localhost:5432/egypt_tour?schema=public" };
    expect(() => getOptionalTestDatabaseUrl(env)).toThrow("explicit DATABASE_URL_TEST");
    expect(() => requireTestDatabaseUrl(env)).toThrow("Set DATABASE_URL_TEST explicitly");
    expect(() => getOptionalTestDatabaseUrl({})).not.toThrow();
    expect(getOptionalTestDatabaseUrl({})).toBeNull();
  });

  it("validates configured optional targets even when PostgreSQL tests are disabled", () => {
    expect(getOptionalTestDatabaseUrl({ DATABASE_URL_TEST: localUrl })).toBe(localUrl);
    expect(() => getOptionalTestDatabaseUrl({ DATABASE_URL_TEST: "postgresql://remote/db?schema=public" })).toThrow();
  });

  it("does not reveal database credentials in validation errors", () => {
    let message = "";
    try {
      validateTestDatabaseUrl("postgresql://egypt:private-secret@203.0.113.5:5432/egypt_tour_test?schema=public");
    } catch (error) {
      message = error instanceof Error ? error.message : String(error);
    }
    expect(message).toContain("DATABASE_URL_TEST");
    expect(message).not.toContain("private-secret");
    expect(message).not.toContain("203.0.113.5");
  });

  it("rejects an unsafe target before the runner can execute migration, seed, or browser commands", async () => {
    const mutateDatabase = vi.fn();
    const remoteUrl = "postgresql://egypt:pw@remote.example:5432/egypt_tour_test?schema=public";
    await expect(withRequiredTestDatabase({ DATABASE_URL_TEST: remoteUrl }, mutateDatabase)).rejects.toThrow();
    expect(mutateDatabase).not.toHaveBeenCalled();
  });
});
