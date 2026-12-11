import { createMiddleware } from "hono/factory";
import { HTTPException } from "hono/http-exception";
import { isInstanceAdmin } from "./is-instance-admin";

/**
 * Rejects the request with 403 unless the caller is an instance admin
 * (`user.role === "admin"`, the account that set up the instance or anyone
 * later promoted). Runs after the global authentication middleware, so an
 * unauthenticated caller has already been turned away with 401.
 */
export const requireInstanceAdmin = createMiddleware(async (c, next) => {
  if (!(await isInstanceAdmin(c))) {
    throw new HTTPException(403, {
      message: "Only instance admins can manage cost centers",
    });
  }

  await next();
});
