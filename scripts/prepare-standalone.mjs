import { cp, rm, stat } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const standaloneDir = path.join(root, ".next", "standalone");

async function exists(target) {
  try {
    await stat(target);
    return true;
  } catch {
    return false;
  }
}

if (!(await exists(standaloneDir))) {
  console.error("Standalone output was not found at .next/standalone.");
  process.exit(1);
}

await cp(path.join(root, "public"), path.join(standaloneDir, "public"), {
  recursive: true,
});

if (await exists(path.join(root, ".next", "static"))) {
  await cp(
    path.join(root, ".next", "static"),
    path.join(standaloneDir, ".next", "static"),
    { recursive: true },
  );
}

// Next copies .env / .env.production into standalone output. Never ship secrets;
// provide environment variables at runtime instead.
for (const file of [".env", ".env.production"]) {
  await rm(path.join(standaloneDir, file), { force: true });
}

console.log("Standalone output prepared at .next/standalone.");
console.log("Provide database and APP_URL environment variables at runtime.");
