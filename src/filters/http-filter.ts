import { SMTPServerAuthentication } from "smtp-server";
import { SmtpComponentConfig } from "../component.js";
import { SmtpFilter } from "../filter.js";
import { SmtpSession } from "../server.js";
import { request } from "./http-auth.js";
import { getCloudEvent } from "../cloudevent.js";

/**
 * HTTP request settings shared by the `http-auth` and `http-filter` filters
 */
export interface HttpConfig extends SmtpComponentConfig {
  /**
   * URL to request
   */
  url: string;
  /**
   * Sign the requests with an HMAC so the endpoint can authenticate them
   *
   * The request carries the time in milliseconds in the `X-SMTP-RELAY-TIME` header and the hex
   * HMAC of `<url>\n<method>\n<time>` (followed by `\n<body>` when there is a body) in the `header` header
   */
  hmac?: {
    /**
     * Secret key of the HMAC
     */
    secret: string;
    /**
     * Hash algorithm of the HMAC, any algorithm of node `crypto.getHashes()`
     *
     * @default sha256
     */
    algo?: string;
    /**
     * Name of the header carrying the signature
     *
     * @default X-SMTP-RELAY
     */
    header?: string;
  };
}

/**
 * Configuration of the `http-filter` filter: send the email, as a JSON CloudEvent, to an HTTP
 * endpoint once received (DATA) and accept it if the endpoint answers with a 2xx status
 */
export interface HttpFilterConfig extends HttpConfig {
  type: "http-filter";
  /**
   * URL receiving the CloudEvent describing the email
   */
  url: string;
  /**
   * HTTP method of the request
   *
   * @default POST
   */
  method?: "PUT" | "POST";
  /**
   * Accept any SMTP authentication, whatever the username and password, leaving the decision to
   * the endpoint (the CloudEvent carries the username in `data.server.username`)
   *
   * @default false
   */
  allowAnyUser?: boolean;
}

/**
 *
 */
export class HttpFilter extends SmtpFilter<HttpFilterConfig> {
  type: string = "http-filter";

  /**
   * @override
   */
  init() {
    if (this.config.url === undefined) {
      throw new Error("http-auth filter requires an url");
    }
    this.config.allowAnyUser ??= false;
    this.config.method ??= "POST";
  }

  async onData(session: SmtpSession): Promise<boolean> {
    let res = await request({
      ...this.config,
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify(getCloudEvent(session))
    });
    return res.ok;
  }

  /**
   * Based on config allow any user
   *
   * @returns
   */
  async onAuth(auth: SMTPServerAuthentication, session: SmtpSession): Promise<boolean | undefined> {
    return this.config.allowAnyUser || undefined;
  }
}
