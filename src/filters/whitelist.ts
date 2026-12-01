import { SMTPServerAddress } from "smtp-server";
import { SmtpComponentConfig } from "../component.js";
import { SmtpFilter } from "../filter.js";
import { SmtpSession } from "../server.js";
import { createChecker } from "is-in-subnet";

/**
 * Configuration of the `whitelist` filter: accept connections, senders or recipients from lists
 *
 * Each entry of `from`, `to`, `ips` and `domains` is either a value compared case-insensitively
 * with the whole value, or a regular expression prefixed with `regexp:` (e.g. `regexp:.*@example.com`)
 * that must match the whole value. A list that is not set does not take part in the decision
 */
export interface WhitelistFilterConfiguration extends SmtpComponentConfig {
  type: "whitelist";
  /**
   * Allowed senders: the envelope sender address (MAIL FROM) must match one entry
   */
  from?: (string | RegExp)[];
  /**
   * Allowed recipients: every envelope recipient address (RCPT TO) must match one entry
   */
  to?: (string | RegExp)[];
  /**
   * Allowed client IP addresses, checked on connection
   *
   * On connection, the client is accepted if its address matches `ips` or `subnets`,
   * or if its hostname matches `domains`
   */
  ips?: (string | RegExp)[];
  /**
   * Allowed client hostnames, as resolved by reverse DNS lookup of the client address, checked on connection
   *
   * On connection, the client is accepted if its address matches `ips` or `subnets`,
   * or if its hostname matches `domains`
   */
  domains?: (string | RegExp)[];
  /**
   * Allowed client subnets in CIDR notation (e.g. `10.0.0.0/8`, `fd00::/8`), checked on connection
   *
   * On connection, the client is accepted if its address matches `ips` or `subnets`,
   * or if its hostname matches `domains`
   */
  subnets?: string[];
}

/**
 * Whitelist Ips, domains, senders or recipients
 */
export class WhitelistFilter extends SmtpFilter<WhitelistFilterConfiguration> {
  type: string = "whitelist";
  subnetChecker?: (ip: string) => boolean;

  init() {
    // Ensure regexps do not allow any partial match
    (["from", "to", "ips", "domains"] as const)
      .filter(a => this.config[a])
      .forEach(attr => {
        this.config[attr] = this.config[attr]!.map(r => this.getRegExp(r));
      });
    if (this.config.subnets) {
      this.subnetChecker = createChecker(this.config.subnets);
    }
  }
  /**
   * Filter on sender
   * @param account
   * @returns
   */
  async onMailFrom(account: SMTPServerAddress) {
    return this.check("from", account.address);
  }

  /**
   * Avoid regexp to have partial match
   * @param reg
   */
  getRegExp(reg: string | RegExp): RegExp | string {
    if (reg instanceof RegExp) {
      return reg;
    }
    if (!reg.startsWith("regexp:")) {
      return reg;
    }
    reg = reg.substring(7);
    if (!reg.startsWith("^")) {
      reg = "^" + reg;
    }
    if (!reg.endsWith("$")) {
      reg += "$";
    }
    try {
      return new RegExp(reg);
    } catch (e) {
      // `new RegExp` can only ever throw a SyntaxError
      throw new Error(`Invalid regex pattern in whitelist filter: '${reg}' - ${(e as SyntaxError).message}`);
    }
  }

  /**
   * Check if we have condition on the field and return if the value
   * match any of the regexp configured
   *
   * @param attr
   * @param value
   * @returns
   */
  check(attr: "to" | "from" | "ips" | "domains", value: string) {
    if (this.config[attr]) {
      for (let f of this.config[attr]) {
        if (typeof f === "string") {
          if (f.toLowerCase() === value.toLowerCase()) {
            return true;
          }
        } else if (f instanceof RegExp && f.test(value)) {
          return true;
        }
      }
      return false;
    }
    return undefined;
  }

  /**
   * Filter on IPS and Domains with a "OR"
   *
   * @param session
   * @returns
   */
  async onConnect(session: SmtpSession) {
    let ip = this.check("ips", session.remoteAddress);
    let domain = this.check("domains", session.clientHostname);
    if (this.subnetChecker) {
      ip ??= false;
      ip ||= this.subnetChecker(session.remoteAddress);
    }
    if (ip === undefined && domain === undefined) {
      return undefined;
    }
    domain ??= false;
    ip ??= false;
    return ip || domain;
  }

  /**
   * Filter on receptient
   * @param account
   * @returns
   */
  async onRcptTo(account: SMTPServerAddress) {
    return this.check("to", account.address);
  }
}
