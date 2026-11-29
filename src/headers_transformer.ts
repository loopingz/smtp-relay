import { Transform, TransformOptions } from "node:stream";

/**
 * Configuration for mail headers
 *
 * If key is prefixed with a - then the header is removed
 * If key is prefixed with a ? then the header is added only if not present
 */
export type HeadersTransformConfig = {
  [key: string]: string;
};

/**
 * Stop looking for the end of the headers after this many bytes and pass the
 * rest through untouched, so a message without a header/body separator is
 * not buffered whole.
 */
const MAX_HEADERS_BYTES = 1024 * 1024;

/**
 * Inject or remove headers from a DATA stream
 *
 * Only the header block (up to the first empty line) is rewritten; the body
 * is passed through byte for byte. Line endings (CRLF on the wire) are kept.
 */
export class HeadersTransform extends Transform {
  headersDone = false;
  headersToRemove: string[] = [];
  headersToUpsert: Set<string>;
  /**
   * Bytes received while still in the header block
   */
  private pending: Buffer = Buffer.alloc(0);

  constructor(
    protected headers: HeadersTransformConfig,
    options?: TransformOptions
  ) {
    super(options);
    this.headersToRemove = Object.keys(headers)
      .filter(key => key.startsWith("-"))
      .map(key => key.substring(1).toLowerCase());
    this.headersToUpsert = new Set(
      Object.keys(headers)
        .filter(key => key.startsWith("?"))
        .map(key => key.substring(1).toLowerCase())
    );
  }

  /**
   * Check if the header should be included and also remember headers seen
   *
   * @param line first line of the header
   * @returns
   */
  includeHeader(line: string): boolean {
    const header = line.split(":")[0].trim().toLowerCase();
    // Found header no need to add
    this.headersToUpsert.delete(header);
    return !this.headersToRemove.includes(header);
  }

  /**
   * Headers to add, each ended by eol
   */
  addedHeaders(eol: string): string {
    let added = "";
    for (let key in this.headers) {
      if (key.startsWith("-")) {
        continue;
      }
      if (key.startsWith("?")) {
        if (this.headersToUpsert.has(key.substring(1).toLowerCase())) {
          added += `${key.substring(1)}: ${this.headers[key]}${eol}`;
        }
        continue;
      }
      added += `${key}: ${this.headers[key]}${eol}`;
    }
    return added;
  }

  /**
   * Rewrite a header block: every line keeps its own line ending, a folded
   * header (continuation lines start with a space or a tab) is kept or removed
   * as a whole.
   */
  rewriteHeaders(block: string): string {
    const eol = block.includes("\r\n") ? "\r\n" : "\n";
    // Split after each \n so the line endings are preserved
    const lines = block.match(/[^\n]*\n|[^\n]+$/g) ?? [];
    let out = "";
    let keep = true;
    for (const line of lines) {
      if (/^[ \t]/.test(line)) {
        // Continuation of the previous header
        if (keep) out += line;
        continue;
      }
      keep = this.includeHeader(line);
      if (keep) out += line;
    }
    // A last header without line ending would swallow the added ones
    if (out.length && !out.endsWith("\n")) out += eol;
    return out + this.addedHeaders(eol);
  }

  /**
   * Override
   * @param chunk
   * @param encoding
   * @param callback
   * @returns
   */
  _transform(chunk: any, encoding: BufferEncoding, callback: () => void) {
    const data = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding);
    // Do not filter headers if headers are already done
    if (this.headersDone) {
      this.push(data);
      callback();
      return;
    }
    this.pending = Buffer.concat([this.pending, data]);
    // latin1 maps each byte to one char: indexes are byte offsets and a
    // multi-byte UTF-8 character split across chunks is not mangled
    const text = this.pending.toString("latin1");
    const match = /\r?\n\r?\n/.exec(text);
    if (match) {
      this.headersDone = true;
      // Keep the first line ending with the headers, the empty line starts the body
      const firstEol = text.startsWith("\r\n", match.index) ? 2 : 1;
      const headersEnd = match.index + firstEol;
      this.push(Buffer.from(this.rewriteHeaders(text.substring(0, headersEnd)), "latin1"));
      this.push(this.pending.subarray(headersEnd));
      this.pending = Buffer.alloc(0);
    } else if (this.pending.length > MAX_HEADERS_BYTES) {
      this.headersDone = true;
      this.push(this.pending);
      this.pending = Buffer.alloc(0);
    }
    callback();
  }

  /**
   * A message with no body: rewrite what was received as headers
   */
  _flush(callback: () => void) {
    if (!this.headersDone && this.pending.length) {
      this.push(Buffer.from(this.rewriteHeaders(this.pending.toString("latin1")), "latin1"));
    }
    callback();
  }
}
