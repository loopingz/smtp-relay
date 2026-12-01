import * as crypto from "crypto";
import { SMTPServerAuthentication } from "smtp-server";
import { SmtpComponentConfig } from "../component.js";
import { SmtpFilter } from "../filter.js";

/**
 * Configuration of the `static-auth` filter: accept the SMTP authentication of a single user
 * with a username and password (PLAIN or LOGIN, XOAUTH2 is refused)
 */
export interface StaticAuthConfiguration extends SmtpComponentConfig {
  type: "static-auth";
  /**
   * Username to accept
   *
   * Read from the SMTP_USERNAME environment variable when not set
   */
  username?: string;
  /**
   * Password to accept, as `plain:<password>` or `<hash algorithm>:<hex digest>`
   * (e.g. `sha256:<hex sha256 of the password>`), any algorithm of node `crypto.getHashes()` is accepted
   *
   * Read from the SMTP_PASSWORD environment variable when not set
   */
  password?: string;
  /**
   * Salt of a hashed `password`: the digest is then the HMAC of the password keyed with this salt
   *
   * Read from the SMTP_PASSWORD_SALT environment variable when not set
   */
  salt?: string;
}

/**
 * Ensure a static authentication
 *
 * It could add support for multi-user, htpasswd files or more based on user needs
 */
export class StaticAuthFilter extends SmtpFilter<StaticAuthConfiguration> {
  type: string = "static-auth";

  /**
   * @override
   */
  init() {
    this.config.username ??= process.env.SMTP_USERNAME;
    this.config.password ??= process.env.SMTP_PASSWORD;
    this.config.salt ??= process.env.SMTP_PASSWORD_SALT;
    if (this.config.username === undefined || this.config.password === undefined) {
      throw new Error("static-auth filter requires to have authentication defined");
    }
    const info = this.config.password.split(":");
    if (info[0] !== "plain" && !crypto.getHashes().includes(info[0])) {
      throw new Error(
        `static-auth do not recognize hash\nValid options: ${["plain", ...crypto.getHashes()].join(",")}`
      );
    }
  }

  /**
   * Validate a user is correct
   * @param auth
   * @param session
   * @returns
   */
  async onAuth(auth: SMTPServerAuthentication): Promise<boolean | undefined> {
    if (
      auth.method !== "XOAUTH2" &&
      this.validatePassword(<string>auth.password) &&
      auth.username === this.config.username
    ) {
      return true;
    }
    return false;
  }

  /**
   * Validate a password
   * @param password
   * @returns
   */
  validatePassword(password: string): boolean {
    const info = this.config.password!.split(":");
    if (info[0] === "plain") {
      return this.safeEqual(info[1], password);
    } else if (this.config.salt) {
      const computed = crypto.createHmac(info[0], this.config.salt).update(password).digest("hex");
      return this.safeEqual(computed, info[1]);
    } else {
      const computed = crypto.createHash(info[0]).update(password).digest("hex");
      return this.safeEqual(computed, info[1]);
    }
  }

  private safeEqual(a: string, b: string): boolean {
    const bufA = Buffer.from(a ?? "");
    const bufB = Buffer.from(b ?? "");
    if (bufA.length !== bufB.length) {
      return false;
    }
    return crypto.timingSafeEqual(bufA, bufB);
  }
}
