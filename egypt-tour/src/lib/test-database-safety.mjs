const TRUSTED_LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);
export const INACTIVE_TEST_DATABASE_URL = "postgresql://127.0.0.1:1/egypt_tour_test?schema=public";

function safeTargetError() {
  return new Error("DATABASE_URL_TEST must target local PostgreSQL database egypt_tour_test with schema=public.");
}

function decodeDatabaseName(pathname) {
  try {
    return decodeURIComponent(pathname.replace(/^\//, ""));
  } catch {
    return "";
  }
}

export function validateTestDatabaseUrl(rawUrl) {
  if (typeof rawUrl !== "string" || !rawUrl.trim()) throw safeTargetError();

  let url;
  try {
    url = new URL(rawUrl);
  } catch {
    throw safeTargetError();
  }

  const protocol = url.protocol.toLowerCase();
  const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  const databaseName = decodeDatabaseName(url.pathname);
  const schemas = url.searchParams.getAll("schema");
  const port = url.port ? Number(url.port) : 5432;

  if (
    !["postgresql:", "postgres:"].includes(protocol) ||
    !TRUSTED_LOCAL_HOSTS.has(hostname) ||
    databaseName !== "egypt_tour_test" ||
    schemas.length !== 1 || schemas[0] !== "public" ||
    !Number.isInteger(port) || port < 1 || port > 65535 ||
    url.hash
  ) {
    throw safeTargetError();
  }

  return rawUrl;
}

export function getOptionalTestDatabaseUrl(env = process.env) {
  const rawUrl = env.DATABASE_URL_TEST;
  if (!rawUrl) {
    if (env.RUN_PG_INTEGRATION === "true") {
      throw new Error("RUN_PG_INTEGRATION requires an explicit DATABASE_URL_TEST for the isolated local test database.");
    }
    return null;
  }
  return validateTestDatabaseUrl(rawUrl);
}

export function requireTestDatabaseUrl(env = process.env) {
  if (!env.DATABASE_URL_TEST) {
    throw new Error("Set DATABASE_URL_TEST explicitly before running PostgreSQL tests or Playwright E2E.");
  }
  return validateTestDatabaseUrl(env.DATABASE_URL_TEST);
}

export async function withRequiredTestDatabase(env, run) {
  const databaseUrl = requireTestDatabaseUrl(env);
  return run(databaseUrl);
}
