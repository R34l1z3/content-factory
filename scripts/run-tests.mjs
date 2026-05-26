import { spawn } from "node:child_process";

const TEST_DATABASE_URL = "file:./test.db";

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
