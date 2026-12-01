import { requireTestDatabaseUrl } from "../src/lib/test-database-safety.mjs";

export {
  getOptionalTestDatabaseUrl,
  INACTIVE_TEST_DATABASE_URL,
  requireTestDatabaseUrl,
  validateTestDatabaseUrl,
  withRequiredTestDatabase,
} from "../src/lib/test-database-safety.mjs";

export function demoDatabaseUrl(env) {
  if (env.SEED_DEMO !== "true" || env.NODE_ENV === "production" || env.VERCEL_ENV) {
    throw new Error("Demo fixtures require explicit authorization in a disposable local test environment.");
  }
  const target = requireTestDatabaseUrl(env);
  if (env.DATABASE_URL !== target || [...new URL(target).searchParams.keys()].some(key => key !== "schema")) {
    throw new Error("Demo fixtures require matching isolated URLs with only the public schema parameter.");
  }
  return target;
}
