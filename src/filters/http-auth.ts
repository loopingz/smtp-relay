import { createHmac } from "crypto";
import { SMTPServerAuthentication } from "smtp-server";
import { SmtpFilter } from "../filter.js";
import { HttpConfig } from "./http-filter.js";

/**
 * Expose the fetch api (node>18) and add hmac signature
 * @param options
 * @returns
 */
export async function request(options: RequestInit & HttpConfig) {
  const headers: Record<string, string | number> = (options.headers ?? {}) as Record<string, string | number>;
  if (options.hmac) {
    options.hmac.algo ??= "sha256";
    options.hmac.header ??= "X-SMTP-RELAY";
    headers["X-SMTP-RELAY-TIME"] = Date.now();
    const data: (string | number)[] = [options.url, options.method ?? "GET", headers["X-SMTP-RELAY-TIME"]];
    if (options.body) {
      data.push(options.body as string);
    }
    headers[options.hmac.header] = createHmac(options.hmac.algo, options.hmac.secret)
      .update(data.join("\n"))
      .digest("hex");
  }
  options.headers = headers as any;
  return fetch(options.url, options);
}

export function jsonPathValue(object: any, path: string, value?: string) {
  if (path.startsWith("$.")) {
    path = path.substring(2);
  }
  const parts = path.split(".");
  let current = object;
  const isUnsafeKey = (key: string) => key === "__proto__" || key === "prototype" || key === "constructor";
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    // Prevent prototype pollution by blocking unsafe keys
    if (isUnsafeKey(part)) {
      return undefined;
    }
    // Only objects can carry properties: refuse to read through or write onto
    // anything else (null included) rather than throwing a TypeError
    if (current === null || typeof current !== "object") {
      return undefined;
    }
    if (i === parts.length - 1 && value !== undefined) {
      current[part] = value;
      return;
    }
    if (current[part] === undefined) {
      if (value === undefined) {
        return undefined;
      }
      current[part] = {};
    }
    current = current[part];
  }
  return current;
}

/**
 * Configuration of the `http-auth` filter: check the SMTP authentication credentials against an HTTP endpoint
 *
 * The authentication is accepted when the endpoint answers with a 2xx status (and, with `json_result`,
 * when the JSON response holds the expected value)
 */
export interface HttpAuthConfig extends HttpConfig {
  type: "http-auth";
  /**
   * URL called with the credentials
   */
  url: string;
  /**
   * HTTP method of the request, `GET` is only allowed with `BASIC_AUTH`
   *
   * Defaults to `GET` with `BASIC_AUTH` and to `POST` otherwise
   */
  method?: "PUT" | "POST" | "GET";
  /**
   * Only with `JSON`: read the response as JSON and accept the authentication only if the value at
   * `path` equals `value`
   *
   * When not set, the HTTP status alone decides
   */
  json_result?: {
    /**
     * Dot separated path of the value in the response, e.g. `$.result.allowed`
     */
    path: string;
    /**
     * Expected value, the authentication is accepted if the value at `path` is equal
     */
    value: string;
  };
  /**
   * How to send the credentials
   *
   * BASIC_AUTH: in an `Authorization: Basic` header, without body
   * JSON: in a JSON body, at the `userField` and `passwordField` paths
   * FORM_URLENCODED: in an `application/x-www-form-urlencoded` body, in the `userField` and `passwordField` fields
   *
   * @default BASIC_AUTH
   */
  credentialsMethod?: "BASIC_AUTH" | "JSON" | "FORM_URLENCODED";
  /**
   * Field of the username: form field name with `FORM_URLENCODED` (default `username`),
   * dot separated path with `JSON` (default `$.username`)
   */
  userField?: string;
  /**
   * Field of the password: form field name with `FORM_URLENCODED` (default `password`),
   * dot separated path with `JSON` (default `$.password`)
   */
  passwordField?: string;
}

/**
 *
 */
export class HttpAuthFilter extends SmtpFilter<HttpAuthConfig> {
  type: string = "http-auth";

  /**
   * @override
   */
  init() {
    if (this.config.url === undefined) {
      throw new Error("http-auth filter requires an url");
    }
    this.config.credentialsMethod ??= "BASIC_AUTH";
    if (this.config.credentialsMethod === "FORM_URLENCODED") {
      this.config.userField ??= "username";
      this.config.passwordField ??= "password";
    } else if (this.config.credentialsMethod === "JSON") {
      this.config.userField ??= "$.username";
      this.config.passwordField ??= "$.password";
    }
    this.config.method ??= this.config.credentialsMethod === "BASIC_AUTH" ? "GET" : "POST";
    if (this.config.credentialsMethod !== "BASIC_AUTH" && this.config.method === "GET") {
      throw new Error("http-auth filter cannot use GET method with other than BASIC_AUTH");
    }
  }

  /**
   * Check based on http request
   * @param auth
   * @returns
   */
  async onAuth(auth: SMTPServerAuthentication): Promise<boolean | undefined> {
    if (this.config.credentialsMethod === "BASIC_AUTH") {
      const b64 = Buffer.from(`${auth.username}:${auth.password}`).toString("base64");
      const res = await request({ ...this.config, headers: { Authorization: `Basic ${b64}` } });
      return res.ok;
    } else if (this.config.credentialsMethod === "FORM_URLENCODED") {
      // application/x-www-form-urlencoded
      const res = await request({
        ...this.config,
        body: `${this.config.userField!}=${encodeURIComponent(auth.username ?? "")}&${
          this.config.passwordField!
        }=${encodeURIComponent(auth.password ?? "")}`,
        headers: { "Content-Type": "application/x-www-form-urlencoded" }
      });
      return res.ok;
    } else if (this.config.credentialsMethod === "JSON") {
      const data = {};
      jsonPathValue(data, this.config.userField || "$.username", auth.username);
      jsonPathValue(data, this.config.passwordField || "$.password", auth.password ?? "");
      const res = await request({
        ...this.config,
        body: JSON.stringify(data),
        headers: { "Content-Type": "application/json" }
      });
      // If jsonpath is defined then we parse the answer
      if (this.config.json_result && res.ok) {
        if (jsonPathValue(await res.json(), this.config.json_result.path) === this.config.json_result.value) {
          return true;
        }
        return false;
      } else {
        return res.ok;
      }
    }
  }
}
