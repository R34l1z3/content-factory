import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = join(__dirname, "..");
const appDirectories = ["src/app", "app", "pages", "src/pages"];

const hasAppDirectory = appDirectories.some((directory) =>
  existsSync(join(projectRoot, directory))
);

if (!hasAppDirectory) {
  console.log(
    "Skipping e2e tests: no Next app directory found (src/app, app, pages, or src/pages)."
  );
  process.exit(0);
}

const command = process.platform === "win32" ? "npx.cmd" : "npx";
const child = spawn(command, ["playwright", "test"], {
  cwd: projectRoot,
  stdio: "inherit"
});

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }

  process.exit(code ?? 1);
});

child.on("error", (error) => {
  console.error(error);
  process.exit(1);
});
