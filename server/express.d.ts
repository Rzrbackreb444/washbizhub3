import { AuthenticatedUser } from "./services/unified-auth";

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser & {
        claims?: { sub: string; email: string };
        sub?: string;
      };
      authProvider?: string;
    }
  }
}
