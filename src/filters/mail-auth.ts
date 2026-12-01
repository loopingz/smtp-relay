import { SmtpComponentConfig } from "../component.js";
import { SmtpFilter } from "../filter.js";
import { SmtpSession } from "../server.js";
import { authenticate } from "mailauth";
import { createReadStream } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import dns from "node:dns/promises";

/**
 * Configuration of the `mail-auth` filter: check SPF, DKIM, DMARC, ARC and BIMI of the received email
 * (DATA) with mailauth
 *
 * The email is refused only when DMARC fails and the DMARC policy is `reject`. Otherwise it is
 * accepted and the authentication result headers (e.g. `Authentication-Results`) are prepended to it
 */
export interface MailAuthConfig extends SmtpComponentConfig {
  type: "mail-auth";
  /**
   * Options of the mailauth `authenticate` call
   *
   * @see https://www.npmjs.com/package/mailauth
   */
  mailauth?: {
    /**
     * Minimum allowed bits of RSA public keys. If a DKIM or ARC key has fewer bits, then validation is considered as failed
     * @default 1024
     */
    minBitLength?: number;
    /**
     * Disable ARC checks
     */
    disableArc?: boolean;
    /**
     * Disable Dmarc checks
     */
    disableDmarc?: boolean;
    /**
     * Disable Bimi checks
     */
    disableBimi?: boolean;
    /**
     * DNS lookup limit for SPF. RFC7208 requires this limit to be 10.
     *
     * @default 10
     */
    maxResolveCount?: number;
    /**
     * DNS lookup limit for SPF that produce an empty result. RFC7208 requires this limit to be 2.
     *
     * @default 2
     */
    maxVoidCount?: number;
    /**
     * Custom DNS resolver function, cannot be set from a configuration file
     *
     * @hidden
     */
    resolver?: (domain: string, type: string) => Promise<any>;
  };
  /**
   * DMARC record used for every domain instead of its published `_dmarc` record, e.g. `v=DMARC1; p=reject;`
   */
  enforceDmarc?: string;
}

/**
 * Ensure SPF, DKIM, DMARC, ARC, BIMI and Received headers are valid
 */
export class MailAuthFilter extends SmtpFilter<MailAuthConfig> {
  type: string = "mail-auth";

  async onData(session: SmtpSession, flow: string): Promise<boolean> {
    const mailauthConfig = this.config.mailauth ?? {};
    const { dkim, spf, arc, dmarc, bimi, receivedChain, headers } = await authenticate(
      createReadStream(session.emailPath!),
      {
        ...mailauthConfig,
        sender: session.envelope.mailFrom !== false ? session.envelope.mailFrom.address : undefined,
        helo: session.hostNameAppearsAs,
        ip: session.remoteAddress,
        resolver: this.config.enforceDmarc
          ? async (domain: string, type: string) => {
              if (domain.startsWith("_dmarc.")) {
                return [[this.config.enforceDmarc]];
              }
              return mailauthConfig.resolver ? mailauthConfig.resolver(domain, type) : dns.resolve(domain, type);
            }
          : mailauthConfig.resolver
      }
    );
    session.context[flow] = { dkim, spf, dmarc, arc, bimi, receivedChain, headers };

    if (dmarc !== false && dmarc?.status.result === "fail" && dmarc.policy === "reject") {
      return false;
    }

    // Append headers to the email
    const originalContent = await readFile(session.emailPath!, "utf8");
    await writeFile(session.emailPath!, headers + originalContent, "utf8");

    return true;
  }
}
