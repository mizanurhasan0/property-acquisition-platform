import type { AdminRole } from "@huurbaken/shared";

declare global {
  namespace Express {
    interface Request {
      admin?: { id: string; name: string; email: string; role: AdminRole; sessionVersion: number };
      /** Output of validate(schema, 'query'). */
      validatedQuery?: unknown;
    }
  }
}
export {};
