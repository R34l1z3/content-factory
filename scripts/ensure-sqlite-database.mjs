import { closeSync, existsSync, mkdirSync, openSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export function ensureSqliteDatabaseFile(databaseUrl, schemaDirectory) {
  if (!databaseUrl.startsWith("file:")) {
    return;
  }

  const databasePath = resolve(schemaDirectory, decodeURIComponent(databaseUrl.slice("file:".length).split("?")[0]));

  if (existsSync(databasePath)) {
    return;
  }

  mkdirSync(dirname(databasePath), { recursive: true });
  closeSync(openSync(databasePath, "a"));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  ensureSqliteDatabaseFile(process.argv[2], process.argv[3]);
}
