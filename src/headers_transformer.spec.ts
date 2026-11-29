import { suite, test } from "@testdeck/mocha";
import * as assert from "assert";
import { pipeline } from "node:stream/promises";
import { Readable, Writable } from "node:stream";
import { createReadStream } from "node:fs";
import { HeadersTransform } from "./headers_transformer.js";

class BufferWritable extends Writable {
  buffer: Buffer;

  constructor(options?: any) {
    super(options);
    this.buffer = Buffer.alloc(0); // Initialize an empty buffer
  }

  _write(chunk: any, encoding: BufferEncoding, callback: () => void) {
    // Concatenate the incoming chunk to the buffer
    this.buffer = Buffer.concat([this.buffer, chunk]);
    callback();
  }

  toString() {
    return this.buffer.toString();
  }
}

@suite
class HeadersTransformerTest {
  TEST_FILE = import.meta.dirname + "/../tests/data-headers.txt";

  @test
  async normal() {
    await this.test(createReadStream(this.TEST_FILE));
  }
  @test
  async chunked() {
    await this.test(createReadStream(this.TEST_FILE, { highWaterMark: 4 }));
  }

  async test(readable: NodeJS.ReadableStream) {
    const writable = new BufferWritable();
    await pipeline(
      readable,
      new HeadersTransform({ "-X-Test": "", "X-Received": "Add", "?X-Upsert-1": "Value", "?X-Upsert-2": "Value2" }),
      writable
    );
    const wr = writable.toString();

    assert.ok(!wr.includes("X-Test: plop"), "Should remove X-Test");
    assert.ok(wr.includes("X-Received: whatever"), "Should keep X-Received");
    assert.ok(wr.includes("X-Received: Add"), "Should add X-Received");
    assert.ok(wr.includes("X-Upsert-2: Value2"), "Should upsert X-Upsert-2");
    assert.ok(!wr.includes("X-Upsert-1: Value"), "Should not upsert X-Upsert-1");
    assert.ok(wr.includes("X-Upsert-1: test"), "Should keep X-Upsert-1");
    assert.ok(wr.includes("X-Test: still here"), "Should keep X-Test");
  }

  /**
   * A multipart email as it arrives over SMTP: CRLF line endings, quoted-printable
   * soft line breaks, a folded header and body lines that look like headers
   */
  crlfEmail(): Buffer {
    const lines = [
      "From: a@example.com",
      "To: b@example.com",
      "Subject: =?UTF-8?Q?Ton_activit=C3=A9_est_ici?=",
      "X-Test: remove me",
      "X-Folded: first part",
      "\tsecond part",
      "Content-Type: multipart/alternative;",
      ' boundary="--_NmP-abc"',
      "",
      "----_NmP-abc",
      "Content-Type: text/html; charset=utf-8",
      "Content-Transfer-Encoding: quoted-printable",
      "",
      ...Array.from(
        { length: 400 },
        (_, i) => `<p>ligne ${i} : caf=C3=A9 cr=C3=A8me br=C3=BBl=C3=A9e et du texte pour remplir=`
      ),
      "X-Test: body line that looks like a header",
      "</p>",
      "----_NmP-abc--",
      ""
    ];
    return Buffer.from(lines.join("\r\n"));
  }

  async run(input: Buffer, chunkSize: number, config: Record<string, string>): Promise<Buffer> {
    const chunks: Buffer[] = [];
    for (let i = 0; i < input.length; i += chunkSize) chunks.push(input.subarray(i, i + chunkSize));
    const writable = new BufferWritable();
    await pipeline(Readable.from(chunks), new HeadersTransform(config), writable);
    return writable.buffer;
  }

  @test
  async crlfBodyUnchangedWhateverTheChunks() {
    const email = this.crlfEmail();
    const body = email.subarray(email.indexOf("\r\n\r\n"));
    for (const size of [1, 2, 3, 7, 64, 1400, 4096, 16384, email.length]) {
      const out = await this.run(email, size, { "x-smtp-relay": "3.1.3" });
      const outBody = out.subarray(out.indexOf("\r\n\r\n"));
      assert.ok(outBody.equals(body), `body changed with ${size}-byte chunks`);
      assert.ok(!/\r(?!\n)/.test(out.toString("latin1")), `bare CR with ${size}-byte chunks`);
    }
  }

  @test
  async crlfIdentityWithoutConfig() {
    const email = this.crlfEmail();
    for (const size of [1, 5, 1400]) {
      assert.ok((await this.run(email, size, {})).equals(email), `email changed with ${size}-byte chunks`);
    }
  }

  @test
  async crlfHeaders() {
    for (const size of [1, 3, 1400]) {
      const out = (
        await this.run(this.crlfEmail(), size, {
          "-x-test": "",
          "-X-Folded": "",
          "X-Relay": "added",
          "?Subject": "not added",
          "?X-Missing": "upserted"
        })
      ).toString("latin1");
      const headers = out.substring(0, out.indexOf("\r\n\r\n") + 2);
      assert.ok(!headers.includes("X-Test"), "removes a header whatever its case");
      assert.ok(!headers.includes("X-Folded") && !headers.includes("second part"), "removes a folded header whole");
      assert.ok(headers.includes('\r\n boundary="--_NmP-abc"\r\n'), "keeps the folded Content-Type");
      assert.ok(headers.endsWith("X-Relay: added\r\nX-Missing: upserted\r\n"), "adds headers with CRLF");
      assert.ok(!headers.includes("not added"), "does not upsert a present header");
      assert.ok(out.includes("\r\nX-Test: body line that looks like a header\r\n"), "never touches the body");
    }
  }

  @test
  async utf8HeaderSplitAcrossChunks() {
    const email = Buffer.from("Subject: Crème brûlée\r\nX-Test: 1\r\n\r\nbody\r\n");
    for (const size of [1, 2, 3]) {
      const out = await this.run(email, size, { "-X-Test": "" });
      assert.strictEqual(out.toString(), "Subject: Crème brûlée\r\n\r\nbody\r\n");
    }
  }

  @test
  async headersOnlyMessage() {
    const out = await this.run(Buffer.from("Subject: hi\r\nX-Test: 1"), 4, { "-X-Test": "", "X-Relay": "1" });
    assert.strictEqual(out.toString(), "Subject: hi\r\nX-Relay: 1\r\n");
  }

  @test
  async lastHeaderWithoutLineEnding() {
    const out = await this.run(Buffer.from("Subject: hi\r\nX-Other: 1"), 4, { "X-Relay": "1" });
    assert.strictEqual(out.toString(), "Subject: hi\r\nX-Other: 1\r\nX-Relay: 1\r\n");
  }

  @test
  async everyHeaderRemoved() {
    const out = await this.run(Buffer.from("X-Test: 1"), 4, { "-X-Test": "", "X-Relay": "1" });
    assert.strictEqual(out.toString(), "X-Relay: 1\n");
  }

  @test
  async stringChunks() {
    const writable = new BufferWritable();
    await pipeline(
      Readable.from(["Subject: hi\r\nX-Te", "st: 1\r\n\r\nbo", "dy\r\n"]),
      new HeadersTransform({ "-X-Test": "" }, { decodeStrings: false }),
      writable
    );
    assert.strictEqual(writable.toString(), "Subject: hi\r\n\r\nbody\r\n");
  }

  @test
  async noHeaderSeparator() {
    // Past 1 MiB without an empty line the data is passed through untouched
    const data = Buffer.alloc(1024 * 1024 + 70000, "a");
    const out = await this.run(data, 65536, { "-X-Test": "", "X-Relay": "1" });
    assert.ok(out.equals(data));
  }
}
