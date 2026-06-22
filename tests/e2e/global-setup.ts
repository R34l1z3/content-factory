import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";

function run(command: string, args: string[]) {
  const executable = process.platform === "win32" ? "cmd.exe" : command;
  const executableArgs = process.platform === "win32" ? ["/d", "/s", "/c", [command, ...args].join(" ")] : args;

  execFileSync(executable, executableArgs, {
    env: process.env,
    stdio: "inherit"
  });
}

export default async function globalSetup() {
  run("node", ["scripts/ensure-sqlite-database.mjs", process.env.DATABASE_URL ?? "file:./e2e.db", "prisma"]);
  run("npx", ["prisma", "migrate", "deploy"]);
  run("npx", ["prisma", "generate"]);
  run("npm", ["run", "db:seed"]);

  const require = createRequire(import.meta.url);
  const { PrismaClient } = require("@prisma/client") as typeof import("@prisma/client");
  const prisma = new PrismaClient();

  try {
    await prisma.publishAttempt.deleteMany();
    await prisma.scheduledPost.deleteMany();
    await prisma.reviewDecision.deleteMany();
    await prisma.generationJob.deleteMany();
    await prisma.contentDraft.deleteMany();
  } finally {
    await prisma.$disconnect();
  }
}

if (process.argv[1]?.endsWith("global-setup.ts")) {
  globalSetup().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
