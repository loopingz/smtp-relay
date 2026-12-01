import { AddressObject } from "mailparser";
import * as nodemailer from "nodemailer";
import type Mail from "nodemailer/lib/mailer/index.js";
import AddressParser from "nodemailer/lib/addressparser/index.js";
import { SmtpComponentConfig } from "../component.js";
import { SmtpProcessor } from "../processor.js";
import { mapAddressObjects, SmtpSession } from "../server.js";
import type DKIM from "nodemailer/lib/dkim/index.js";
import type SMTPTransport from "nodemailer/lib/smtp-transport/index.js";

/**
 * An email address, either as a string (`"Name" <user@example.com>` or `user@example.com`)
 * or as an object
 */
export type NodeMailerAddress =
  | string
  | {
      /**
       * Display name
       */
      name: string;
      /**
       * Email address
       */
      address: string;
    };

/**
 * One or several email addresses, a string can contain a comma separated list
 */
export type NodeMailerAddresses = NodeMailerAddress | NodeMailerAddress[];

/**
 * Message fields forced on every email sent by the `nodemailer` output
 *
 * Any nodemailer message option is accepted, the most common ones are listed
 *
 * @see https://nodemailer.com/message/
 */
export interface NodeMailerMessageOverride {
  /**
   * Sender address, replaces the From header of the received email
   */
  from?: NodeMailerAddress;
  /**
   * Address for the Sender header
   */
  sender?: NodeMailerAddress;
  /**
   * Recipients of the To header, replaces those of the received email
   */
  to?: NodeMailerAddresses;
  /**
   * Recipients of the Cc header, replaces those of the received email
   */
  cc?: NodeMailerAddresses;
  /**
   * Bcc recipients
   */
  bcc?: NodeMailerAddresses;
  /**
   * Addresses for the Reply-To header
   */
  replyTo?: NodeMailerAddresses;
  /**
   * Message-ID this email replies to, for the In-Reply-To header
   */
  inReplyTo?: string;
  /**
   * Message-IDs for the References header
   */
  references?: string | string[];
  /**
   * Subject of the email, replaces the received one
   */
  subject?: string;
  /**
   * Plain text body, replaces the received one
   */
  text?: string;
  /**
   * HTML body, replaces the received one
   */
  html?: string;
  /**
   * Extra headers to add, header name as key
   */
  headers?: { [header: string]: string | string[] };
  /**
   * Priority of the email, sets the priority headers
   */
  priority?: "high" | "normal" | "low";
  /**
   * SMTP envelope to use instead of the one generated from the headers
   */
  envelope?: {
    /**
     * MAIL FROM address
     */
    from?: string;
    /**
     * RCPT TO addresses
     */
    to?: string | string[];
  };
  /**
   * Value of the X-Mailer header, `false` leaves the header out
   */
  xMailer?: string | false;
  [key: string]: unknown;
}

/**
 * TLS options of the connection to the SMTP server (node `tls.connect` options)
 *
 * Any `tls.connect` option is accepted, the most common ones are listed
 *
 * @see https://nodejs.org/api/tls.html#tlsconnectoptions-callback
 */
export interface NodeMailerTlsOptions {
  /**
   * Reject a server certificate that is not signed by a trusted CA
   *
   * @default true
   */
  rejectUnauthorized?: boolean;
  /**
   * Server name for SNI and for the certificate check
   */
  servername?: string;
  /**
   * Minimum TLS version to allow
   */
  minVersion?: "TLSv1.3" | "TLSv1.2" | "TLSv1.1" | "TLSv1";
  /**
   * Maximum TLS version to allow
   */
  maxVersion?: "TLSv1.3" | "TLSv1.2" | "TLSv1.1" | "TLSv1";
  /**
   * Cipher suite specification, replacing the default
   */
  ciphers?: string;
  /**
   * PEM encoded CA certificates to trust instead of the default ones
   */
  ca?: string | string[];
  /**
   * PEM encoded client certificate chain
   */
  cert?: string | string[];
  /**
   * PEM encoded client private key
   */
  key?: string | string[];
  /**
   * Passphrase of the client private key
   */
  passphrase?: string;
  [key: string]: unknown;
}

/**
 * Authentication against the SMTP server
 *
 * @see https://nodemailer.com/smtp/#authentication
 */
export interface NodeMailerAuthOptions {
  /**
   * `OAuth2` selects XOAUTH2, anything else is a password login (`login` when not set)
   */
  type?: string;
  /**
   * Username
   */
  user?: string;
  /**
   * Password
   */
  pass?: string;
  /**
   * SASL method to use, e.g. `PLAIN`, `LOGIN` or `CRAM-MD5`
   */
  method?: string;
  /**
   * OAuth2 client id
   */
  clientId?: string;
  /**
   * OAuth2 client secret
   */
  clientSecret?: string;
  /**
   * OAuth2 refresh token, used to get a new access token
   */
  refreshToken?: string;
  /**
   * OAuth2 access token
   */
  accessToken?: string;
  /**
   * Expiration time of the access token, in milliseconds since the epoch
   */
  expires?: number;
  /**
   * OAuth2 token endpoint
   */
  accessUrl?: string;
  /**
   * Service account client id, for the two-legged OAuth2 flow
   */
  serviceClient?: string;
  /**
   * PEM encoded private key of the service account, for the two-legged OAuth2 flow
   */
  privateKey?: string;
  [key: string]: unknown;
}

/**
 * Options of the nodemailer SMTP transport
 *
 * Any SMTP transport option that can be written in a configuration file is accepted,
 * the most common ones are listed
 *
 * @see https://nodemailer.com/smtp/
 */
export interface NodeMailerTransportOptions {
  /**
   * Well-known service name, e.g. `Gmail`, fills in host, port and secure
   */
  service?: string;
  /**
   * Hostname or IP address of the SMTP server
   *
   * @default localhost
   */
  host?: string;
  /**
   * Port of the SMTP server, defaults to 587, or 465 when `secure` is set
   */
  port?: number | string;
  /**
   * Use TLS from the start of the connection (usually port 465), otherwise STARTTLS is used if the server supports it
   *
   * @default false
   */
  secure?: boolean;
  /**
   * Do not use STARTTLS even if the server supports it
   */
  ignoreTLS?: boolean;
  /**
   * Require STARTTLS, fail if the server does not support it
   */
  requireTLS?: boolean;
  /**
   * Hostname sent with EHLO/HELO, defaults to the machine hostname
   */
  name?: string;
  /**
   * Local address to bind to for the outgoing connection
   */
  localAddress?: string;
  /**
   * Authentication against the SMTP server, no authentication when not set
   */
  auth?: NodeMailerAuthOptions;
  /**
   * TLS options of the connection
   */
  tls?: NodeMailerTlsOptions;
  /**
   * Time to wait in milliseconds for the connection to establish
   */
  connectionTimeout?: number;
  /**
   * Time to wait in milliseconds for the greeting once connected
   */
  greetingTimeout?: number;
  /**
   * Time of inactivity in milliseconds before the connection is closed
   */
  socketTimeout?: number;
  /**
   * Use a pool of connections
   */
  pool?: boolean;
  /**
   * Proxy URL to connect through
   */
  proxy?: string;
  /**
   * Log to the console, `true` for the nodemailer default logger
   */
  logger?: boolean;
  /**
   * Log the SMTP traffic, the logger must be enabled
   */
  debug?: boolean;
  [key: string]: unknown;
}

/**
 * DKIM signing of the emails of one sender domain
 *
 * @see https://nodemailer.com/dkim/
 */
export interface NodeMailerDkimOptions {
  /**
   * DKIM key selector, the public key is published in the `<keySelector>._domainkey.<domain>` TXT record
   */
  keySelector?: string;
  /**
   * PEM encoded private key used to sign the messages of this domain
   */
  privateKey: string;
  /**
   * Colon separated list of header field names to sign, defaults to the RFC4871 list
   */
  headerFieldNames?: string;
  /**
   * Colon separated list of header field names to leave out of the signature
   */
  skipFields?: string;
  /**
   * Hash algorithm for the body hash and the signature
   *
   * @default sha256
   */
  hashAlgo?: string;
  /**
   * Directory for buffering large message bodies to disk, no buffering when not set
   */
  cacheDir?: string | false;
  /**
   * Body size in bytes from which the body is buffered to `cacheDir`, defaults to 10 MB
   */
  cacheTreshold?: number;
}

/**
 * Configuration of the `nodemailer` output: send the email through a nodemailer SMTP transport
 *
 * The email is rebuilt from the parsed message: From, To, Cc, subject, text, html and
 * attachments, the other headers of the received email are not forwarded
 */
export interface NodeMailerProcessorConfig extends SmtpComponentConfig {
  type: "nodemailer";
  /**
   * Message fields to force on every email
   *
   * `dkim` is not part of it, use the `dkims` attribute instead
   */
  override?: NodeMailerMessageOverride;
  /**
   * Nodemailer SMTP transport: a connection URL (e.g. `smtps://user:pass@smtp.example.com`)
   * or the transport options
   *
   * @see https://nodemailer.com/smtp/
   */
  nodemailer?: string | NodeMailerTransportOptions;
  /**
   * DKIM signing configuration per sender domain, the domain of the envelope sender (MAIL FROM)
   * selects the entry, emails of other domains are not signed
   */
  dkims?: {
    [domain: string]: NodeMailerDkimOptions;
  };
}

export class NodeMailerProcessor<
  T extends NodeMailerProcessorConfig = NodeMailerProcessorConfig
> extends SmtpProcessor<T> {
  type: string = "nodemailer";
  transporter!: nodemailer.Transporter;

  /**
   * @override
   */
  init() {
    this.config.dkims ??= {};
    this.transporter = nodemailer.createTransport(this.config.nodemailer as string | SMTPTransport.Options);
  }

  /**
   * Transform received email into a mail option for NodeMailer
   * @param email
   * @returns
   */
  static transformEmail(session: SmtpSession): Mail.Options {
    const email = session.email!;
    const addressTransformer = (a: AddressObject): string[] => {
      return a.value.map(ad => ad.address).filter((addr): addr is string => addr !== undefined);
    };
    // If no headers we do not fill the bcc as we have no to,cc headers
    if (email.headerLines?.length && !email.bcc) {
      const noBcc = [email.cc, email.to].flat().filter((a): a is AddressObject => !!a);
      const bcc: AddressObject[] = session.envelope.rcptTo
        .filter(a => {
          // Find address that are not included in the to/cc headers
          return !noBcc.find(b => b.value.find(v => v.address === a.address));
        })
        .map(a => ({ value: AddressParser(a.address), text: a.address, html: a.address }));
      if (bcc.length) {
        email.bcc = bcc.length === 1 ? bcc.pop() : bcc;
      }
    }
    return {
      from: email.from?.text,
      to: mapAddressObjects<string[]>(email.to, addressTransformer)?.flat(),
      cc: mapAddressObjects<string[]>(email.cc, addressTransformer)?.flat(),
      text: email.text,
      html: email.html === false ? undefined : email.html,
      subject: email.subject,
      attachments: email.attachments.map(a => ({
        ...a,
        contentDisposition: a.contentDisposition === "inline" ? "inline" : ("attachment" as const),
        headers: ((headers: Map<string, string>) => {
          let res: { [key: string]: string } = {};
          [...headers.keys()].forEach(k => {
            res[k] = headers.get(k)!;
          });
          return res;
        })(a.headers as unknown as Map<string, string>)
      }))
    };
  }

  /**
   * Get the DKIM configuration for the specific domain
   * @param domain
   * @returns
   */
  getDkimForDomain(domain: string): DKIM.SingleKeyOptions | undefined {
    for (const d in this.config.dkims) {
      if (d === domain) {
        return { ...this.config.dkims[d], domainName: d };
      }
    }
  }

  /**
   * Send with current NodeMailer transporter
   * @param session
   * @returns
   */
  async onMail(session: SmtpSession): Promise<void> {
    const domain = (<any>session.envelope.mailFrom.valueOf()).address.split("@").pop();
    const mail = NodeMailerProcessor.transformEmail(session);
    await this.transporter.sendMail({
      ...mail,
      envelope: NodeMailerProcessor.getEnvelope(mail, session, this.config.override),
      ...this.config.override,
      dkim: this.getDkimForDomain(domain)
    });
  }

  /**
   * Deliver to the envelope recipients (the ones accepted by the flow), not to the
   * To/Cc headers that nodemailer would use otherwise
   *
   * An `override` redefining the recipients or the envelope keeps control of the delivery
   *
   * @param mail
   * @param session
   * @param override
   * @returns
   */
  static getEnvelope(
    mail: Mail.Options,
    session: SmtpSession,
    override: Mail.Options = {}
  ): Mail.Options["envelope"] | undefined {
    if ((["to", "cc", "bcc", "envelope"] as const).some(k => override[k] !== undefined)) {
      return undefined;
    }
    return { from: mail.from, to: session.envelope.rcptTo.map(a => a.address) };
  }
}
