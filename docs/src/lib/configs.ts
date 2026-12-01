import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import Ajv from "ajv";
import addFormats from "ajv-formats";
import { parse as parseJsonc, printParseErrorCode, type ParseError } from "jsonc-parser";
import { parse as parseYaml } from "yaml";
import { loadSchema } from "./schema";

export type ConfigLang = "jsonc" | "yaml";

export type LoadedConfig = { name: string; lang: ConfigLang; source: string; config: unknown };

const here = dirname(fileURLToPath(import.meta.url));

/**
 * The repository `configs/` folder. Walks up from this module until it meets `config.schema.json`, so it works from
 * vitest, `astro dev` and the bundled build (where the module lives under `dist/.prerender`).
 */
export function configsDir(): string {
  let dir = here;
  while (!existsSync(resolve(dir, "config.schema.json"))) {
    const parent = dirname(dir);
    if (parent === dir) throw new Error("Cannot locate the repository root (config.schema.json)");
    dir = parent;
  }
  return resolve(dir, "configs");
}

let validator: ReturnType<Ajv["compile"]> | undefined;

function getValidator() {
  if (!validator) {
    const ajv = new Ajv({ allErrors: true, strict: false });
    addFormats(ajv);
    validator = ajv.compile(loadSchema());
  }
  return validator;
}

function parseSource(source: string, lang: ConfigLang, label: string): unknown {
  if (lang === "yaml") {
    try {
      return parseYaml(source);
    } catch (e) {
      throw new Error(`${label}: ${(e as Error).message}`);
    }
  }
  const errors: ParseError[] = [];
  const value = parseJsonc(source, errors, { allowTrailingComma: true });
  if (errors.length) {
    throw new Error(`${label}: ${errors.map(e => `${printParseErrorCode(e.error)} at offset ${e.offset}`).join(", ")}`);
  }
  return value;
}

function validate(config: unknown, label: string): void {
  const check = getValidator();
  if (!check(config)) {
    const details = (check.errors ?? [])
      .map(e => `${e.instancePath || "/"} ${e.message}${e.params ? ` ${JSON.stringify(e.params)}` : ""}`)
      .join("; ");
    throw new Error(`${label}: ${details}`);
  }
}

/** Validate an inline snippet against config.schema.json; throws naming `label` when invalid. */
export function validateSnippet(source: string, lang: ConfigLang, label: string): void {
  validate(parseSource(source, lang, label), label);
}

/** Read `configs/<name>`, parse and validate it. */
export function loadConfigFile(name: string): LoadedConfig {
  const path = resolve(configsDir(), name);
  if (dirname(path) !== configsDir() || !existsSync(path)) {
    throw new Error(`Unknown config file: ${name}`);
  }
  const lang: ConfigLang = /\.ya?ml$/.test(name) ? "yaml" : "jsonc";
  const source = readFileSync(path, "utf8");
  const config = parseSource(source, lang, name);
  validate(config, name);
  return { name, lang, source, config };
}
