import { writeFile, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";
import nextEnv from "@next/env";

const require = createRequire(import.meta.url);
const project = process.cwd();
nextEnv.loadEnvConfig(project, process.env.NODE_ENV !== "production", {
  info() {},
  error() { console.error("Could not load website environment variables."); },
});

const command = process.argv[2];
const directUrl = command === "deploy" ? process.env.DATABASE_DIRECT_URL : undefined;
const databaseUrl = directUrl || process.env.DATABASE_URL || "file:./soundi.dev.db";
const sqlite = databaseUrl.startsWith("file:");
if (!sqlite && !/^postgres(?:ql)?:\/\//.test(databaseUrl)) {
  throw new Error("DATABASE_URL must use file: for local SQLite or postgresql: for PostgreSQL.");
}
if (command === "deploy" && sqlite) throw new Error("db:deploy requires PostgreSQL.");
if (command === "setup" && !sqlite) throw new Error("Use db:deploy with PostgreSQL.");

const schemaPath = "prisma/schema.prisma";
const activeSchemaPath = sqlite ? "prisma/schema.sqlite.prisma" : schemaPath;
if (sqlite) {
  const schema = await readFile(schemaPath, "utf8");
  await writeFile(activeSchemaPath, schema.replace('provider = "postgresql"', 'provider = "sqlite"'));
}

const commands = {
  generate: ["generate"],
  setup: ["db", "push", "--skip-generate"],
  deploy: ["migrate", "deploy"],
};
if (!Object.hasOwn(commands, command)) throw new Error("Use generate, setup or deploy.");

const prismaEnv = { ...process.env, DATABASE_URL: databaseUrl };
if (command === "setup" && prismaEnv.RUST_LOG) {
  // Prisma 6's SQLite schema engine expects its default logging filter during db push.
  delete prismaEnv.RUST_LOG;
}
const result = spawnSync(
  process.execPath,
  [require.resolve("prisma/build/index.js"), ...commands[command], "--schema", activeSchemaPath],
  { stdio: "inherit", env: prismaEnv },
);
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
