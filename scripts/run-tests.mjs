import { spawn } from "node:child_process";
import { join } from "node:path";
import { ensureSqliteDatabaseFile } from "./ensure-sqlite-database.mjs";

const TEST_DATABASE_URL = "file:./test.db";
const PRISMA_DIRECTORY = join(import.meta.dirname, "..", "prisma");

const args = process.argv.slice(2);
const watchIndex = args.findIndex((arg) => arg === "--watch" || arg === "-w");
const watch = watchIndex !== -1;

if (watchIndex !== -1) {
  args.splice(watchIndex, 1);
}

const env = {
  ...process.env,
  DATABASE_URL: TEST_DATABASE_URL
};

ensureSqliteDatabaseFile(TEST_DATABASE_URL, PRISMA_DIRECTORY);

function quoteArg(arg) {
  if (/^[\w./:@=-]+$/.test(arg)) {
    return arg;
  }

  return `"${arg.replace(/"/g, '\\"')}"`;
}

function run(commandArgs) {
  return new Promise((resolve) => {
    const child = spawn(commandArgs.map(quoteArg).join(" "), {
      env,
      shell: true,
      stdio: "inherit"
    });

    child.on("close", (code) => resolve(code ?? 1));
    child.on("error", () => resolve(1));
  });
}

const migrationCode = await run(["npx", "prisma", "migrate", "deploy"]);

if (migrationCode !== 0) {
  process.exit(migrationCode);
}

const vitestArgs = watch ? ["vitest", "--passWithNoTests", ...args] : ["vitest", "run", "--passWithNoTests", ...args];
const testCode = await run(["npx", ...vitestArgs]);

process.exit(testCode);
