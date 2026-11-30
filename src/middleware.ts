import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { normalizeRole, routeAccessMap } from "./lib/settings";

const matchers = Object.keys(routeAccessMap).map((route) => ({
  matcher: createRouteMatcher([route]),
  allowedRoles: routeAccessMap[route],
}));

const isPublicRoute = createRouteMatcher([
  "/",
  "/sign-in(.*)",
  "/api/webhooks/(.*)",
]);

export default clerkMiddleware(async (auth, req) => {
  if (isPublicRoute(req)) {
    return NextResponse.next();
  }

  const { userId, sessionClaims } = await auth();
  const claimRole = normalizeRole(
    (sessionClaims?.metadata as { role?: string } | undefined)?.role
  );

  for (const { matcher, allowedRoles } of matchers) {
    if (matcher(req)) {
      if (!userId) {
        return NextResponse.redirect(new URL("/", req.url));
      }
      // If Clerk session token includes metadata.role, enforce immediately at middleware.
      // Otherwise let Server Components & Server Actions enforce exact role from PostgreSQL / Clerk user.
      if (claimRole && !allowedRoles.includes(claimRole)) {
        return NextResponse.redirect(new URL(`/${claimRole}`, req.url));
      }
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
