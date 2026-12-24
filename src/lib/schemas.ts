import { z } from 'zod';

// strictObject rejects unknown keys, so a client cannot smuggle extra fields (mass assignment).
export const loginSchema = z.strictObject({
  email: z.email().max(254),
  password: z.string().min(1).max(128),
});

export const registerSchema = z.strictObject({
  code: z.string().regex(/^[A-Z]{3}\d{3}$/),
});

/** Parses a JSON body against a schema. Invalid JSON is treated like any other bad input. */
export async function parseBody<T>(req: Request, schema: z.ZodType<T>) {
  return schema.safeParse(await req.json().catch(() => undefined));
}
