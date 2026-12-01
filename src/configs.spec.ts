import { suite, test } from "@testdeck/mocha";
import * as assert from "assert";
import { Ajv } from "ajv";
import addFormatsModule from "ajv-formats";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { SmtpServer } from "./server.js";

// ajv-formats is CommonJS: its default export is the module object under nodenext
const addFormats = addFormatsModule as unknown as typeof addFormatsModule.default;

const root = join(import.meta.dirname, "..");
const configsDir = join(root, "configs");

/**
 * Compile config.schema.json once
 */
function getValidator() {
  const ajv = new Ajv({ allErrors: true, strict: false });
  addFormats(ajv);
  return ajv.compile(JSON.parse(readFileSync(join(root, "config.schema.json")).toString()));
}

@suite
class SampleConfigsTest {
  @test
  validateAgainstSchema() {
    const validate = getValidator();
    const files = readdirSync(configsDir).filter(f => /\.(jsonc?|ya?ml)$/.test(f));
    assert.ok(files.length > 0, "No sample configuration found in configs/");
    const failures: string[] = [];
    for (const file of files) {
      // Parse the file exactly as the server does
      if (!validate(SmtpServer.loadConfigFile(join(configsDir, file)))) {
        const errors = validate.errors!.map(e => `  ${e.instancePath || "/"} ${e.message} ${JSON.stringify(e.params)}`);
        failures.push(`${file}:\n${errors.join("\n")}`);
      }
    }
    assert.deepStrictEqual(
      failures,
      [],
      `Sample configurations do not match config.schema.json:\n${failures.join("\n")}`
    );
  }

  @test
  rejectsInvalidConfig() {
    // Guard against a schema that would accept anything
    const validate = getValidator();
    assert.strictEqual(validate({ flows: { test: { outputs: [{ type: "gcp", pubsub: "" }] } } }), false);
  }
}
