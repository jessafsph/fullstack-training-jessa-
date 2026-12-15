// Application configuration, read once at startup.
// Day 8: replace this with a validated schema that fails fast on missing or invalid values.
export interface Config {
  port: number;
  databaseUrl: string | undefined;
  pgDataDir: string;
  paylaneUrl: string;
  paylaneApiKey: string;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  return {
    port: Number(env.PORT ?? 3000),
    databaseUrl: env.DATABASE_URL || undefined,
    pgDataDir: env.PGDATA_DIR ?? './.pgdata',
    paylaneUrl: env.PAYLANE_URL ?? 'http://localhost:4100',
    paylaneApiKey: env.PAYLANE_API_KEY ?? 'dev-key-not-secret',
  };
}
