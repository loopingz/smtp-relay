import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

let root: string | undefined;

/**
 * The repository root, found by walking up from this module until `config.schema.json` exists. Independent of the
 * working directory, and valid from vitest, `astro dev` and the bundled build (under `dist/.prerender`).
 */
export function repoRoot(): string {
  if (root) return root;
  let dir = dirname(fileURLToPath(import.meta.url));
  while (!existsSync(resolve(dir, "config.schema.json"))) {
    const parent = dirname(dir);
    if (parent === dir) throw new Error("Cannot locate the repository root (config.schema.json)");
    dir = parent;
  }
  return (root = dir);
}
