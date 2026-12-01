import { describe, expect, it } from "vitest";
import { loadSchema, optionRows, renderInline, type JSONSchema } from "./schema";

const schema = loadSchema();
const rows = (name: string) => optionRows(name, schema);
const row = (name: string, option: string) => {
  const found = rows(name).find(r => r.name === option);
  expect(found, `${name}.${option}`).toBeDefined();
  return found!;
};

describe("optionRows", () => {
  it("lists the whitelist filter options with descriptions", () => {
    for (const name of ["ips", "subnets", "domains", "to", "from"]) {
      expect(row("WhitelistFilterConfiguration", name).description).not.toBe("");
    }
    expect(row("WhitelistFilterConfiguration", "type").required).toBe(true);
    expect(row("WhitelistFilterConfiguration", "ips").required).toBe(false);
    expect(row("WhitelistFilterConfiguration", "ips").type).toBe("string[]");
  });

  it("flattens nested objects of the aws processor as parent.child", () => {
    expect(row("AWSProcessorConfig", "pubsub.topic").description).toMatch(/SQS/);
    expect(row("AWSProcessorConfig", "storage.bucket").description).toMatch(/bucket/);
    expect(row("AWSProcessorConfig", "storage.bucket").required).toBe(true);
    expect(row("AWSProcessorConfig", "ses").type).toBe("boolean");
    expect(row("AWSProcessorConfig", "ses").default).toBe("false");
    expect(rows("AWSProcessorConfig").some(r => /google/i.test(r.description))).toBe(false);
  });

  it("links the AWS SDK documentation from client and call options", () => {
    for (const name of ["sesClient", "s3client", "sqsclient", "sendRawEmailOptions", "putOptions", "sendMessageOptions"]) {
      expect(row("AWSProcessorConfig", name).link, name).toMatch(/^https:\/\/docs\.aws\.amazon\.com\//);
    }
    expect(row("AWSProcessorConfig", "sesClient.region").link).toMatch(/^https:\/\/docs\.aws\.amazon\.com\//);
    expect(row("AWSProcessorConfig", "ses").link).toBeUndefined();
  });

  it("shows enum values and defaults", () => {
    const op = row("SmtpFlowConfig", "filtersOperator");
    expect(op.type).toBe('"AND" | "OR"');
    expect(op.default).toBe('"AND"');
    expect(row("CloudStorageConfig", "type").type).toBe('"raw" | "attachments" | "text" | "html"');
  });

  it("adds a final row for options accepted beyond the listed ones", () => {
    const all = rows("AWSClientOptions");
    expect(all[all.length - 1]).toMatchObject({ name: "…", required: false });
    expect(rows("AWSProcessorConfig").some(r => r.name === "sesClient.…")).toBe(true);
    expect(rows("WhitelistFilterConfiguration").some(r => r.name === "…")).toBe(false);
    expect(rows("HeadersTransformConfig").map(r => r.name)).toEqual(["…"]);
  });

  it("merges anyOf / allOf object members", () => {
    const custom: JSONSchema = {
      definitions: {
        A: { type: "object", properties: { a: { type: "string", description: "a" } } },
        B: { type: "object", properties: { b: { type: "number" } }, required: ["b"] },
        U: { anyOf: [{ $ref: "#/definitions/A" }, { $ref: "#/definitions/B" }] },
        I: { allOf: [{ $ref: "#/definitions/A" }, { $ref: "#/definitions/B" }] }
      }
    };
    expect(optionRows("U", custom).map(r => r.name)).toEqual(["a", "b"]);
    expect(optionRows("I", custom).map(r => r.name)).toEqual(["a", "b"]);
    expect(optionRows("U", custom)[1].required).toBe(false);
    expect(optionRows("I", custom)[1].required).toBe(true);
  });

  it("throws on an unknown definition", () => {
    expect(() => rows("Nope")).toThrow("Unknown schema definition: Nope");
  });

  it("yields rows for every output and filter of a flow", () => {
    const flow = (schema.definitions as Record<string, any>).SmtpFlowConfig;
    const refs: string[] = [...flow.properties.filters.items.anyOf, ...flow.properties.outputs.items.anyOf].map(
      (s: { $ref: string }) => s.$ref.replace("#/definitions/", "")
    );
    expect(refs.length).toBeGreaterThanOrEqual(10);
    for (const ref of refs) {
      expect(rows(ref).length, ref).toBeGreaterThan(0);
    }
    expect(rows("SmtpConfig").length).toBeGreaterThan(0);
  });
});

describe("renderInline", () => {
  it("escapes html and renders code, links and paragraphs", () => {
    expect(renderInline("a <b> & `x<y`")).toBe("<p>a &lt;b&gt; &amp; <code>x&lt;y</code></p>");
    expect(renderInline("[see](https://example.com/a?b=1&c=2)")).toBe(
      '<p><a href="https://example.com/a?b=1&amp;c=2">see</a></p>'
    );
    expect(renderInline("see https://example.com/x.")).toBe('<p>see <a href="https://example.com/x.">https://example.com/x.</a></p>');
    expect(renderInline("one\n\ntwo")).toBe("<p>one</p><p>two</p>");
    expect(renderInline("[x](javascript:alert(1))")).not.toContain("<a");
  });
});
