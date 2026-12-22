import { z } from "zod";

const authEnvSchema = z.object({
  NEON_AUTH_BASE_URL: z.url({ protocol: /^https?$/ }),
  NEON_AUTH_COOKIE_SECRET: z.string().min(32),
});

const dataApiEnvSchema = z.object({
  NEON_DATA_API_URL: z.url({ protocol: /^https?$/ }),
});

type EnvSource = Record<string, string | undefined>;

function parseEnv<Schema extends z.ZodType>(schema: Schema, source: EnvSource): z.infer<Schema> {
  const result = schema.safeParse(source);
  if (!result.success) {
    // Names only: values must never reach a log.
    const names = [...new Set(result.error.issues.map((issue) => issue.path.join(".")))].join(", ");
    throw new Error(`Missing or invalid environment variables: ${names}. See .env.example.`);
  }
  return result.data;
}

/**
 * Validated on first use, so the app still builds without Neon. None of these
 * may ever be read in a Client Component.
 */
export const parseAuthEnv = (source: EnvSource) => parseEnv(authEnvSchema, source);
export const parseDataApiEnv = (source: EnvSource) => parseEnv(dataApiEnvSchema, source);

export const hasAuthEnv = (source: EnvSource) => authEnvSchema.safeParse(source).success;
