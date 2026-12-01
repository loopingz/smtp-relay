import { AddressObject } from "mailparser";
import * as nodemailer from "nodemailer";
import type Mail from "nodemailer/lib/mailer/index.js";
import AddressParser from "nodemailer/lib/addressparser/index.js";
import { SmtpComponentConfig } from "../component.js";
import { SmtpProcessor } from "../processor.js";
import { mapAddressObjects, SmtpSession } from "../server.js";
import type DKIM from "nodemailer/lib/dkim/index.js";
import type SMTPTransport from "nodemailer/lib/smtp-transport/index.js";

type Pojo<T> = {
  [K in keyof T]: T[K] extends Function ? never : T[K];
};

/**
 * nodemailer types a private key as `crypto.KeyLike`, which also covers Buffer and
 * crypto.KeyObject. This configuration is deserialized from a JSON/YAML file, so a
 * PEM string is the only representable form.
 */
type PemPrivateKey<T> = Omit<T, "privateKey"> & { privateKey?: string };

export interface NodeMailerProcessorConfig extends SmtpComponentConfig {
  type: "nodemailer";
  /**
   * Message fields to force on every email
   *
   * `dkim` is not part of it, use the `dkims` attribute instead, and per message
   * `auth` is not either as credentials belong to the `nodemailer` transport
   */
  override?: Omit<Mail.Options, "dkim" | "auth">;
  /**
   * You can define the nodemailer transport options here
   * @see https://nodemailer.com/usage/
   */
  nodemailer?:
    | string
    | (Omit<Pojo<SMTPTransport.Options>, "auth" | "dkim" | "oauth2" | "customAuth" | "getSocket"> & {
        /**
         * Authentication settings, no authentication when not set
         *
         * The attributes expecting a callback (`customAuth`, `getSocket`) or a live
         * instance (`oauth2`) are not part of it as they cannot be expressed in a
         * configuration file, and `dkim` is configured with `dkims` instead
         */
        auth?: PemPrivateKey<NonNullable<SMTPTransport.Options["auth"]>>;
      });
  /**
   * Configuration DKIM per sender domain
   */
  dkims?: {
    [domain: string]: Omit<DKIM.SingleKeyOptions, "domainName" | "privateKey"> & {
      /**
       * PEM encoded private key used to sign the messages of this domain
       *
       * nodemailer also accepts a Buffer or a crypto.KeyObject here, but this
       * is read from a JSON/YAML file so only a string is representable
       */
      privateKey: string;
    };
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
    this.transporter = nodemailer.createTransport(this.config.nodemailer);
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
