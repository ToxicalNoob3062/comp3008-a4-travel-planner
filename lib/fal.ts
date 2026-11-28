// Server-side fal client. FAL_KEY is read from the server environment only
// (Vercel env var, or .env.local in development). Never import this file
// from a "use client" component: browser code should call a route under
// app/api that uses this client instead.
import { createFalClient } from "@fal-ai/client";

if (typeof window !== "undefined") {
  throw new Error("lib/fal.ts is server-only. Call it from an API route.");
}

export function hasFalKey(): boolean {
  return Boolean(process.env.FAL_KEY);
}

let client: ReturnType<typeof createFalClient> | null = null;

export function getFal() {
  if (!process.env.FAL_KEY) {
    throw new Error("FAL_KEY is not set. Add it to .env.local or the Vercel project's environment variables.");
  }
  client ??= createFalClient({ credentials: () => process.env.FAL_KEY as string });
  return client;
}
