import { getCloudEvent } from "../cloudevent.js";
import { SmtpComponentConfig } from "../component.js";
import { SmtpProcessor } from "../processor.js";
import { SmtpServer, SmtpSession } from "../server.js";
import { readFile, writeFile } from "node:fs/promises";

/**
 * Sanitize a value for safe inclusion in email headers.
 * Strips CR and LF characters to prevent header injection.
 */
function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\r\n]/g, "");
}

/**
 * Where to store the email, or a part of it
 */
export interface CloudStorageConfig {
  /**
   * Name of the bucket to write to
   */
  bucket: string;
  /**
   * Key of the object to write within the bucket
   *
   * Variables written as `${name}` are replaced: `${iso8601}`, `${timestamp}`, `${id}`,
   * `${messageId}`, `${from}`, `${subject}`, `${to}`, and `${attachment}` (the attachment
   * file name) when `type` is `attachments`. Use `${attachment}` or `${id}` to avoid
   * overwriting objects
   */
  path: string;
  /**
   * Part of the email to save
   *
   * raw: the whole email as received by our SMTP
   * attachments: any files attached to the email, one object per attachment, ignoring emails without attachments
   * text: The text content of the email if it exists
   * html: The html content of the email if it exists
   *
   * @default "raw"
   */
  type?: "raw" | "attachments" | "text" | "html";
  /**
   * Prepend `X-smtp-relay-*` headers to a `raw` email before storing it: the envelope recipients
   * (`RCPT_TO`), the envelope sender (`MAIL_FROM`), the authenticated user (`USER`), the client
   * hostname (`CLIENT_HOSTNAME`) and the HELO name (`HELO`)
   *
   * Only used when `type` is `raw`
   *
   * @default true
   */
  addRawHeaders?: boolean;
}

/**
 * Where to publish a CloudEvent describing the email
 */
export interface CloudPubSubConfig {
  /**
   * Maximum length of the subject, text, html, attachment file names and client hostname in the CloudEvent,
   * longer values are truncated
   *
   * @default 8192
   */
  truncate?: number;
  /**
   * Destination of the message
   */
  topic: string;
}

/**
 * Configuration shared by the cloud processors (`aws` and `gcp`)
 */
export interface CloudProcessorConfig extends SmtpComponentConfig {
  /**
   * Store the email, or a part of it, in a bucket
   */
  storage?: CloudStorageConfig;
  /**
   * Publish a CloudEvent describing the email, after `storage` when both are set
   */
  pubsub?: CloudPubSubConfig;
}

export abstract class CloudProcessor<T extends CloudProcessorConfig = CloudProcessorConfig> extends SmtpProcessor<T> {
  /**
   * @override
   */
  init() {
    if (this.config.storage) {
      this.config.storage.type ??= "raw";
      this.config.storage.addRawHeaders ??= true;
      if (!this.config.storage.bucket) {
        throw new Error("Need to specify a bucket for CloudStorage");
      }
      if (!this.config.storage.path) {
        throw new Error("Need to specify a path for CloudStorage");
      }
    }
    if (this.config.pubsub) {
      if (!this.config.pubsub.topic) {
        throw new Error("Need to specify a topic for PubSub");
      }
    }
  }

  abstract storeData(destination: string, content: Buffer | string): Promise<void>;
  abstract storeFile(destination: string, sourceFile: string): Promise<void>;
  abstract publishMessage(message: string): Promise<void>;

  /**
   * Store the email in the bucket based on the configuration
   * @param session
   */
  async store(session: SmtpSession) {
    const logger = this.logger ?? console;
    const storage = this.config.storage!;
    const email = session.email!;
    if (storage.type === "attachments") {
      if (email.attachments.length === 0) {
        logger.log("INFO", `Output[${this.name}] No attachment ignoring ${email.messageId}`);
      }
      for (const i in email.attachments) {
        const attachment = email.attachments[i];
        const destFileName = SmtpServer.replaceVariables(storage.path, session, {
          attachment: attachment.filename || `attachment_${i}`
        });
        logger.log("INFO", `Output[${this.name}] Storing attachment ${attachment.filename} to ${destFileName}`);
        await this.storeData(destFileName, attachment.content);
      }
    } else {
      const destFileName = SmtpServer.replaceVariables(storage.path, session);
      if (storage.type === "raw") {
        logger.log("INFO", `Output[${this.name}] Storing ${this.config.type} to ${destFileName}`);
        let file: string = session.emailPath!;
        if (storage.addRawHeaders) {
          // We might want to prepend
          await readFile(session.emailPath!).then(data => {
            const prefix = `X-smtp-relay-`;
            // Store the RCPT_TO and MAIL_FROM in the email
            const headers = session.envelope.rcptTo.map(a => `${prefix}RCPT_TO: ${sanitizeHeaderValue(a.address)}`);
            if (session.envelope.mailFrom) {
              headers.push(`${prefix}MAIL_FROM:${sanitizeHeaderValue(session.envelope.mailFrom.address)}`);
            }
            if (session.user) {
              headers.push(`${prefix}USER:${sanitizeHeaderValue(session.user)}`);
            }
            headers.push(`${prefix}CLIENT_HOSTNAME:${sanitizeHeaderValue(session.clientHostname)}`);
            headers.push(`${prefix}HELO:${sanitizeHeaderValue(session.hostNameAppearsAs)}`);
            file = session.emailPath + ".raw";
            return writeFile(file, `${headers.join("\n")}\n${data}`);
          });
        }
        await this.storeFile(destFileName, file);
      } else {
        let data: string | undefined;
        if (storage.type === "text") {
          data = email.text;
        } else if (storage.type === "html" && email.html !== false) {
          data = email.html;
        }
        if (data) {
          logger.log("INFO", `Output[${this.name}] Storing ${storage.type} to ${destFileName}`);
          await this.storeData(destFileName, data);
        } else {
          logger.log("DEBUG", `Output[${this.name}] No data(${storage.type}) ignoring ${email.messageId}`);
        }
      }
    }
  }

  /**
   * @override
   */
  async onMail(session: SmtpSession): Promise<void> {
    if (this.config.storage) {
      await this.store(session);
    }
    if (this.config.pubsub) {
      (this.logger ?? console).log("INFO", `Output[${this.name}] Publishing cloudevent to ${this.config.pubsub.topic}`);
      await this.publishMessage(JSON.stringify(getCloudEvent(session, this.config.pubsub.truncate)));
    }
  }
}
