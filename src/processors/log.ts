import { SmtpComponentConfig } from "../component.js";
import { SmtpProcessor } from "../processor.js";
import { AddressObject } from "mailparser";
import { SmtpSession } from "../server.js";
import { NodeMailerProcessor } from "./nodemailer.js";

/**
 * Configuration of the `log` output: log the email at INFO level
 */
export interface LogProcessorConfig extends SmtpComponentConfig {
  type: "log";
  /**
   * Fields of the email to log, among `from`, `to`, `cc`, `bcc`, `subject`, `text` and `html`,
   * fields without a value are skipped
   *
   * `bcc` lists the recipients of the flow (RCPT TO) missing from the To and Cc headers
   *
   * @default ["from", "to", "cc", "bcc", "subject", "text"]
   */
  fields?: string[];
}

export class LogProcessor<T extends LogProcessorConfig = LogProcessorConfig> extends SmtpProcessor<T> {
  type: string = "log";

  init(): void {
    this.config.fields ??= ["from", "to", "cc", "bcc", "subject", "text"];
  }

  /**
   * Recipients of the flow (RCPT TO) missing from the To and Cc headers
   *
   * An email without headers has nothing to compare with, so it has no Bcc recipient
   * @param session
   * @returns
   */
  static getBccRecipients(session: SmtpSession): string[] | undefined {
    const email = session.email!;
    if (!email.headerLines?.length) {
      return undefined;
    }
    const visible = [email.to, email.cc]
      .flat()
      .filter((a): a is AddressObject => !!a)
      .flatMap(a => a.value.map(v => v.address?.toLowerCase()));
    const bcc = session.envelope.rcptTo.map(a => a.address).filter(a => !visible.includes(a.toLowerCase()));
    return bcc.length ? bcc : undefined;
  }

  /**
   * Log the fields of the email
   * @param session
   * @returns
   */
  async onMail(session: SmtpSession): Promise<void> {
    const email = { ...NodeMailerProcessor.transformEmail(session), bcc: LogProcessor.getBccRecipients(session) };
    let content = `Email received ${new Date().toISOString()} from ${session.remoteAddress}
${"-".repeat(80)}
`;

    this.config
      .fields!.filter(f => (email as any)[f] !== undefined)
      .forEach(f => {
        let value = (email as any)[f];
        if (value instanceof Array) {
          value = (email as any)[f].join(", ");
        }
        content += `${f}: ${value}\n`;
      });
    content += `${"-".repeat(80)}\n`;
    (this.logger ?? console).log("INFO", content);
  }
}
