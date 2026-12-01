import { SmtpComponentConfig } from "../component.js";
import { SmtpProcessor } from "../processor.js";
import { SmtpSession } from "../server.js";
import { NodeMailerProcessor } from "./nodemailer.js";

/**
 * Configuration of the `log` output: log the email at INFO level
 */
export interface LogProcessorConfig extends SmtpComponentConfig {
  type: "log";
  /**
   * Fields of the email to log, among `from`, `to`, `cc`, `subject`, `text` and `html`,
   * fields without a value are skipped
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
   * Send with current NodeMailer transporter
   * @param session
   * @returns
   */
  async onMail(session: SmtpSession): Promise<void> {
    const email = NodeMailerProcessor.transformEmail(session);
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
