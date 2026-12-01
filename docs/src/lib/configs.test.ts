import { mkdtempSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { configsDir, loadConfigFile, validateSnippet } from "./configs";

describe("loadConfigFile", () => {
  const files = readdirSync(configsDir()).filter(f => /\.(jsonc|json|ya?ml)$/.test(f));

  it("finds the sample configs", () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it.each(files)("loads %s", name => {
    const loaded = loadConfigFile(name);
    expect(loaded.name).toBe(name);
    expect(loaded.source.length).toBeGreaterThan(0);
    expect(loaded.config).toBeTypeOf("object");
  });

  it("rejects names that escape the folder", () => {
    expect(() => loadConfigFile("../config.schema.json")).toThrow("Unknown config file: ../config.schema.json");
  });

  it("names the file when it does not match the schema", () => {
    const dir = mkdtempSync(join(tmpdir(), "configs-"));
    writeFileSync(join(dir, "stale.jsonc"), '{"flows":{"a":{"outputs":[{"type":"aws","ses":{}}]}}}');
    expect(() => loadConfigFile("stale.jsonc", dir)).toThrow(/^stale\.jsonc: .*ses/s);
  });

  it("names the file on a JSONC syntax error", () => {
    const dir = mkdtempSync(join(tmpdir(), "configs-"));
    writeFileSync(join(dir, "broken.jsonc"), '{"flows": ');
    expect(() => loadConfigFile("broken.jsonc", dir)).toThrow(/^broken\.jsonc: /);
  });

  it("throws for a missing file", () => {
    expect(() => loadConfigFile("missing.jsonc")).toThrow("Unknown config file: missing.jsonc");
  });
});

describe("validateSnippet", () => {
  it("accepts a valid YAML snippet", () => {
    expect(() =>
      validateSnippet(
        "$schema: https://raw.githubusercontent.com/loopingz/smtp-relay/main/config.schema.json\noptions: {}\nflows:\n  a:\n    outputs:\n      - type: log\n",
        "yaml",
        "ok"
      )
    ).not.toThrow();
  });

  it("rejects an invalid snippet naming the label and the offending key", () => {
    expect(() => validateSnippet('{"flows":{"a":{"outputs":[{"type":"aws","ses":{}}]}}}', "jsonc", "bad")).toThrow(
      /bad.*ses/s
    );
  });

  it("rejects malformed YAML with the label", () => {
    expect(() => validateSnippet("a: [", "yaml", "broken")).toThrow(/broken/);
  });
});
