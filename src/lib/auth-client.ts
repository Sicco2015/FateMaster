import { createAuthClient } from "better-auth/react";

/** Same-origin by default — avoids Failed to fetch when port differs from .env */
export const authClient = createAuthClient();
