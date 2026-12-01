import { readdirSync } from "node:fs";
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

  it("throws for a missing file", () => {
    expect(() => loadConfigFile("missing.jsonc")).toThrow("Unknown config file: missing.jsonc");
  });
});

describe("validateSnippet", () => {
  it("accepts a valid YAML snippet", () => {
    expect(() => validateSnippet(
          "$schema: https://raw.githubusercontent.com/loopingz/smtp-relay/main/config.schema.json\noptions: {}\nflows:\n  a:\n    outputs:\n      - type: log\n",
          "yaml",
          "ok"
        )).not.toThrow();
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
