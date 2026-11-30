import fs from "fs";
import path from "path";
import { PrismaClient } from "@prisma/client";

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

async function main() {
  const existing = await prisma.gradingPolicy.findFirst({
    where: { isDefault: true },
  });

  if (existing) {
    await prisma.$transaction(async (tx) => {
      await tx.gradingPolicy.update({
        where: { id: existing.id },
        data: {
          name: "Standard University 100-Point / 4.0 GPA",
          maxMark: 100,
          caWeight: 30,
          examWeight: 70,
          passMark: 50,
          gpaScale: 4.0,
          probationGpaThreshold: 2.0,
        },
      });
      await tx.gradeBoundary.deleteMany({ where: { policyId: existing.id } });
      await tx.gradeBoundary.createMany({
        data: [
          { policyId: existing.id, letter: "A", minScore: 80, maxScore: 100, gradePoint: 4.0, remark: "Excellent" },
          { policyId: existing.id, letter: "B+", minScore: 70, maxScore: 79.99, gradePoint: 3.5, remark: "Very Good" },
          { policyId: existing.id, letter: "B", minScore: 60, maxScore: 69.99, gradePoint: 3.0, remark: "Good" },
          { policyId: existing.id, letter: "C+", minScore: 55, maxScore: 59.99, gradePoint: 2.5, remark: "Fair" },
          { policyId: existing.id, letter: "C", minScore: 50, maxScore: 54.99, gradePoint: 2.0, remark: "Pass" },
          { policyId: existing.id, letter: "F", minScore: 0, maxScore: 49.99, gradePoint: 0.0, remark: "Fail" },
        ],
      });
    });
    console.log("Updated default GradingPolicy in Neon to CA /30 + Exam /70 = Total /100.");
  } else {
    console.log("No existing default policy found; run `npx prisma db seed`.");
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
