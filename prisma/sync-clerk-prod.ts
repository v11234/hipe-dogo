import fs from "fs";
import path from "path";
import { createClerkClient } from "@clerk/backend";
import { PrismaClient, Role } from "@prisma/client";

// Load .env without external dotenv dependency
const envPath = path.resolve(process.cwd(), ".env");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = val;
  }
}

const prisma = new PrismaClient();

function roleToClerkString(role: Role): "admin" | "lecturer" | "student" {
  if (role === Role.ADMIN) return "admin";
  if (role === Role.LECTURER) return "lecturer";
  return "student";
}

function sanitizeUsername(raw: string, fallbackPrefix: string): string {
  const clean = raw.toLowerCase().replace(/[^a-z0-9_-]/g, "_").slice(0, 36);
  return clean.length >= 4 ? clean : `${fallbackPrefix}_${Date.now().toString().slice(-5)}`;
}

async function main() {
  const secretKey = process.env.CLERK_SECRET_KEY;
  if (!secretKey) {
    throw new Error("Missing CLERK_SECRET_KEY in .env");
  }

  const mode = secretKey.startsWith("sk_live_")
    ? "PRODUCTION (sk_live_)"
    : "DEVELOPMENT (sk_test_)";
  console.log(`Target Clerk Environment: ${mode}`);

  const clerk = createClerkClient({ secretKey });

  const dbUsers = await prisma.user.findMany({
    include: {
      adminProfile: true,
      lecturer: true,
      student: true,
    },
    orderBy: { createdAt: "asc" },
  });

  console.log(`Found ${dbUsers.length} user(s) in Neon PostgreSQL to sync...\n`);

  let createdCount = 0;
  let updatedCount = 0;
  let linkedCount = 0;
  let failedCount = 0;

  for (const u of dbUsers) {
    const clerkRole = roleToClerkString(u.role);
    const firstName =
      u.adminProfile?.firstName ??
      u.lecturer?.firstName ??
      u.student?.firstName ??
      u.username;
    const lastName =
      u.adminProfile?.lastName ??
      u.lecturer?.lastName ??
      u.student?.lastName ??
      "User";

    const password =
      u.email.toLowerCase() === "vanettijunior@gmail.com"
        ? "Vanetti123"
        : "Hipe@2026";

    try {
      const existingList = await clerk.users.getUserList({
        emailAddress: [u.email],
      });

      let clerkUser = existingList.data[0];

      if (!clerkUser) {
        let username = sanitizeUsername(u.username, clerkRole);
        // Check if username is taken in Clerk
        const byUsername = await clerk.users.getUserList({
          username: [username],
        });
        if (byUsername.data.length > 0) {
          username = `${username.slice(0, 28)}_${Math.floor(1000 + Math.random() * 9000)}`;
        }

        clerkUser = await clerk.users.createUser({
          username,
          emailAddress: [u.email],
          password,
          skipPasswordChecks: true,
          firstName,
          lastName,
          publicMetadata: { role: clerkRole },
        });
        createdCount++;
        console.log(`[CREATED] ${u.email} (${clerkRole}) -> ${clerkUser.id}`);
      } else {
        await clerk.users.updateUser(clerkUser.id, {
          publicMetadata: { role: clerkRole },
        });
        updatedCount++;
        console.log(`[SYNCED]  ${u.email} (${clerkRole}) -> ${clerkUser.id}`);
      }

      // Cascade-update User.id in PostgreSQL to match the Live Clerk Production ID
      if (u.id !== clerkUser.id) {
        const collision = await prisma.user.findUnique({
          where: { id: clerkUser.id },
          select: { id: true },
        });
        if (!collision) {
          await prisma.$executeRaw`UPDATE "User" SET "id" = ${clerkUser.id} WHERE "id" = ${u.id}`;
          linkedCount++;
        }
      }
    } catch (err: unknown) {
      failedCount++;
      const clerkErr = err as {
        errors?: { longMessage?: string; message?: string }[];
      };
      const msg =
        clerkErr?.errors?.[0]?.longMessage ||
        clerkErr?.errors?.[0]?.message ||
        (err instanceof Error ? err.message : String(err));
      console.error(`[FAILED]  ${u.email} (${clerkRole}): ${msg}`);
    }
  }

  console.log("\n--- Clerk Production Sync Complete ---");
  console.log(
    `Created: ${createdCount} | Already existed & synced: ${updatedCount} | DB IDs linked: ${linkedCount} | Failed: ${failedCount}`
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
