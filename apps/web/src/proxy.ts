import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

export default createMiddleware(routing);

export const config = {
  // Exclude admin, api, Next internals and any path containing a file extension.
  matcher: ["/((?!admin|api|_next|_vercel|.*\\..*).*)"],
};
