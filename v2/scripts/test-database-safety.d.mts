export type TestDatabaseEnvironment = {
  [key: string]: string | undefined;
  DATABASE_URL_TEST?: string;
  RUN_PG_INTEGRATION?: string;
};

export declare const INACTIVE_TEST_DATABASE_URL: string;
export declare function validateTestDatabaseUrl(rawUrl: string | undefined): string;
export declare function getOptionalTestDatabaseUrl(env?: TestDatabaseEnvironment): string | null;
export declare function requireTestDatabaseUrl(env?: TestDatabaseEnvironment): string;
export declare function withRequiredTestDatabase<T>(env: TestDatabaseEnvironment, run: (databaseUrl: string) => T | Promise<T>): Promise<T>;

export declare function demoDatabaseUrl(env: TestDatabaseEnvironment): string;
