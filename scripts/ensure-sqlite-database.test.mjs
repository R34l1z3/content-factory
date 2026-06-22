import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import assert from "node:assert/strict";

test("creates a missing SQLite file relative to the schema directory", () => {
  const schemaDirectory = mkdtempSync(join(tmpdir(), "content-factory-sqlite-"));
  const databasePath = join(schemaDirectory, "fresh.db");

  try {
    const result = spawnSync(
      process.execPath,
      ["scripts/ensure-sqlite-database.mjs", "file:./fresh.db", schemaDirectory],
      { cwd: join(import.meta.dirname, ".."), encoding: "utf8" }
    );

    assert.equal(result.status, 0, result.stderr);
    assert.equal(existsSync(databasePath), true);
  } finally {
    rmSync(schemaDirectory, { recursive: true, force: true });
  }
});
