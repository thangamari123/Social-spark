import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";

let loaded = false;

export function loadEnv(projectRoot = process.cwd()) {
  if (loaded) return;
  loaded = true;

  for (const filename of [".env", ".env.local"]) {
    const filePath = path.join(projectRoot, filename);
    if (!fs.existsSync(filePath)) continue;

    dotenv.config({ path: filePath, override: false, quiet: true });

    // Also populate keys that exist in process.env as empty string "" (e.g. set by parent shell)
    const parsed = dotenv.parse(fs.readFileSync(filePath, "utf8"));
    for (const [key, val] of Object.entries(parsed)) {
      if (process.env[key] === undefined || process.env[key] === "") {
        process.env[key] = val;
      }
    }
  }
}
