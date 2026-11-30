export const ITEM_PER_PAGE = 10;

export type AppRole = "admin" | "lecturer" | "student";

type RouteAccessMap = {
  [key: string]: AppRole[];
};

export const routeAccessMap: RouteAccessMap = {
  "/admin(.*)": ["admin"],
  "/lecturer(.*)": ["lecturer"],
  "/student(.*)": ["student"],
  "/academics(.*)": ["admin"],
  "/people(.*)": ["admin"],
  "/courses(.*)": ["admin", "lecturer", "student"],
  "/timetables(.*)": ["admin", "lecturer", "student"],
  "/attendance(.*)": ["admin", "lecturer", "student"],
  "/materials(.*)": ["admin", "lecturer", "student"],
  "/assignments(.*)": ["admin", "lecturer", "student"],
  "/results/grading-policies(.*)": ["admin"],
  "/results/approvals(.*)": ["admin"],
  "/results/progression(.*)": ["admin"],
  "/results/entry(.*)": ["admin", "lecturer"],
  "/results(.*)": ["admin", "lecturer", "student"],
  "/finance/fees(.*)": ["admin"],
  "/finance/accounts(.*)": ["admin"],
  "/finance/scholarships(.*)": ["admin"],
  "/finance/payments(.*)": ["admin"],
  "/finance(.*)": ["admin", "student"],
  "/announcements(.*)": ["admin", "lecturer", "student"],
  "/notifications(.*)": ["admin", "lecturer", "student"],
  "/reports(.*)": ["admin"],
  "/settings(.*)": ["admin"],
  "/audit-logs(.*)": ["admin"],
  "/profile(.*)": ["admin", "lecturer", "student"],
};

export function normalizeRole(raw: unknown): AppRole | null {
  if (typeof raw !== "string") return null;
  const lower = raw.toLowerCase();
  if (lower === "admin") return "admin";
  if (lower === "lecturer") return "lecturer";
  if (lower === "student") return "student";
  return null;
}
