import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { repoRoot } from "./root";

export type JSONSchema = Record<string, any>;

export type OptionRow = {
  name: string;
  type: string;
  required: boolean;
  description: string;
  default?: string;
  link?: string;
};

const AWS_DOCS = /https:\/\/docs\.aws\.amazon\.com\/[^\s)"'`]+/;
const ANY_OTHER = "…";

/** Load the JSON schema, by default `config.schema.json` at the repository root. */
export function loadSchema(path: string = resolve(repoRoot(), "config.schema.json")): JSONSchema {
  return JSON.parse(readFileSync(path, "utf8"));
}

const refName = (ref: string): string => ref.replace(/^#\/definitions\//, "");

function resolveRef(node: JSONSchema, schema: JSONSchema): JSONSchema {
  let current = node;
  const seen = new Set<string>();
  while (current && typeof current.$ref === "string") {
    const name = refName(current.$ref);
    if (seen.has(name)) break;
    seen.add(name);
    const target = schema.definitions?.[name];
    if (!target) throw new Error(`Unknown schema definition: ${name}`);
    // keep the local keywords (description, default) over the referenced ones
    const { $ref, ...local } = current;
    current = { ...target, ...local };
  }
  return current;
}

const literal = (value: unknown): string => JSON.stringify(value);

function typeOf(node: JSONSchema, schema: JSONSchema): string {
  const s = resolveRef(node, schema);
  if (s.const !== undefined) return literal(s.const);
  if (s.enum) return s.enum.map(literal).join(" | ");
  const union = s.anyOf ?? s.oneOf;
  if (union) return [...new Set<string>(union.map((m: JSONSchema) => typeOf(m, schema)))].join(" | ");
  if (Array.isArray(s.type)) return s.type.join(" | ");
  if (s.type === "array") {
    const item = s.items ? typeOf(s.items, schema) : "any";
    return item.includes(" ") ? `(${item})[]` : `${item}[]`;
  }
  return s.type ?? "any";
}

/** Properties and required names of an object schema, merging allOf / anyOf members. */
function objectOf(
  node: JSONSchema,
  schema: JSONSchema
): { properties: JSONSchema; required: Set<string>; extra?: JSONSchema } {
  const s = resolveRef(node, schema);
  const properties: JSONSchema = { ...(s.properties ?? {}) };
  const required = new Set<string>(s.required ?? []);
  let extra: JSONSchema | undefined =
    s.additionalProperties && s.additionalProperties !== false ? s.additionalProperties : undefined;
  const members = s.allOf ?? s.anyOf ?? [];
  for (const member of members) {
    const m = objectOf(member, schema);
    Object.assign(properties, m.properties);
    // a member of a union is not required as a whole, only the members of an intersection are
    if (s.allOf) m.required.forEach(r => required.add(r));
    extra ??= m.extra;
  }
  return { properties, required, extra };
}

const isObject = (node: JSONSchema, schema: JSONSchema): boolean => {
  const s = resolveRef(node, schema);
  return s.type === "object" || !!s.properties || !!s.allOf;
};

function extraRow(prefix: string, extra: JSONSchema, schema: JSONSchema): OptionRow {
  const type = (extra as unknown) === true || Object.keys(extra).length === 0 ? "any" : typeOf(extra, schema);
  return {
    name: `${prefix}${ANY_OTHER}`,
    type,
    required: false,
    description: "Any other option of the underlying SDK or library is accepted"
  };
}

function rowFor(
  name: string,
  property: JSONSchema,
  required: boolean,
  schema: JSONSchema,
  inherited?: string
): OptionRow {
  const resolved = resolveRef(property, schema);
  const target = property.$ref ? schema.definitions?.[refName(property.$ref)] : undefined;
  const description: string = property.description ?? resolved.description ?? "";
  const link =
    (property.description ?? "").match(AWS_DOCS)?.[0] ?? (target?.description ?? "").match(AWS_DOCS)?.[0] ?? inherited;
  const row: OptionRow = {
    name,
    type: isObject(property, schema) ? "object" : typeOf(property, schema),
    required,
    description
  };
  if (resolved.default !== undefined) row.default = literal(resolved.default);
  if (link) row.link = link;
  return row;
}

/** The documented options of a schema definition, as table rows. */
export function optionRows(definition: string, schema: JSONSchema = loadSchema()): OptionRow[] {
  const root = schema.definitions?.[definition];
  if (!root) throw new Error(`Unknown schema definition: ${definition}`);
  const { properties, required, extra } = objectOf(root, schema);
  const rows: OptionRow[] = [];
  for (const [name, property] of Object.entries<JSONSchema>(properties)) {
    const row = rowFor(name, property, required.has(name), schema);
    rows.push(row);
    if (row.type === "object") {
      const child = objectOf(property, schema);
      for (const [childName, childProperty] of Object.entries<JSONSchema>(child.properties)) {
        rows.push(rowFor(`${name}.${childName}`, childProperty, child.required.has(childName), schema, row.link));
      }
      if (child.extra) rows.push(extraRow(`${name}.`, child.extra, schema));
    }
  }
  if (extra) rows.push(extraRow("", extra, schema));
  return rows;
}

const escapeHtml = (text: string): string =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Render schema descriptions (paragraphs, `code`, [links](https://...)) as safe HTML. */
export function renderInline(text: string): string {
  return text
    .split(/\n{2,}/)
    .map(p => p.trim())
    .filter(Boolean)
    .map(paragraph => {
      let html = escapeHtml(paragraph);
      html = html.replace(/`([^`]+)`/g, "<code>$1</code>");
      html = html.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2">$1</a>');
      html = html.replace(/(^|[\s(])(https:\/\/[^\s<)]+)/g, '$1<a href="$2">$2</a>');
      return `<p>${html}</p>`;
    })
    .join("");
}
