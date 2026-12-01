import { ConsoleLogger, FileLogger, WorkerLogLevel, WorkerOutput } from "@webda/workout";
import * as fs from "fs";
import * as http from "http";
import { AddressObject, ParsedMail, simpleParser } from "mailparser";
import * as path from "path";
import { collectDefaultMetrics, Counter, register } from "prom-client";
import {
  SMTPServer,
  SMTPServerAddress,
  SMTPServerAuthentication,
  SMTPServerDataStream,
  SMTPServerOptions,
  SMTPServerSession
} from "smtp-server";
import stripJsonComments from "strip-json-comments";
import { parse as YAMLParse } from "yaml";
import { SmtpFilter } from "./filter.js";
import { SmtpFlow, SmtpFlowConfig } from "./flow.js";
import { HeadersTransform, HeadersTransformConfig } from "./headers_transformer.js";
import { TlsOptions } from "tls";

export type SmtpCallback = (err?: any, result?: any) => void;
export type SmtpNext = () => void;

export interface LoggerOptions {
  level?: WorkerLogLevel;
  format?: string;
}
export interface ConsoleLoggerOptions extends LoggerOptions {
  type: "CONSOLE";
}

export interface FileLoggerOptions extends LoggerOptions {
  type: "FILE";
  filepath: string;
  sizeLimit: number;
}
export interface SmtpConfig {
  /**
   * @pattern https:\/\/raw\.githubusercontent\.com\/loopingz\/smtp-relay\/(main|v\d+\.\d+\.\d+)\/config\.schema\.json
   */
  $schema: string;
  /**
   * Define email flows
   */
  flows: { [key: string]: SmtpFlowConfig };

  /**
   * Manipulate headers
   *
   * @default {"x-smtp-relay": "current-version"}
   */
  mailHeaders?: HeadersTransformConfig;
  /**
   * options defines the behavior of the server
        options.secure if true, the connection will use TLS. The default is false. If the server doesn’t start in TLS mode, it is still possible to upgrade clear text socket to TLS socket with the STARTTLS command (unless you disable support for it). If secure is true, additional tls options for tls.createServer can be added directly onto this options object.
        options.name optional hostname of the server, used for identifying to the client (defaults to os.hostname())
        options.banner optional greeting message. This message is appended to the default ESMTP response.
        options.size optional maximum allowed message size in bytes, see details here
        options.hideSize if set to true then does not expose the max allowed size to the client but keeps size related values like stream.sizeExceeded
        options.authMethods optional array of allowed authentication methods, defaults to [‘PLAIN’, ‘LOGIN’]. Only the methods listed in this array are allowed, so if you set it to [‘XOAUTH2’] then PLAIN and LOGIN are not available. Use [‘PLAIN’, ‘LOGIN’, ‘XOAUTH2’] to allow all three. Authentication is only allowed in secure mode (either the server is started with secure:true option or STARTTLS command is used)
        options.authOptional allow authentication, but do not require it
        options.disabledCommands optional array of disabled commands (see all supported commands here). For example if you want to disable authentication, use [‘AUTH’] as this value. If you want to allow authentication in clear text, set it to [‘STARTTLS’].
        options.hideSTARTTLS optional boolean, if set to true then allow using STARTTLS but do not advertise or require it. It only makes sense when creating integration test servers for testing the scenario where you want to try STARTTLS even when it is not advertised
        options.hidePIPELINING optional boolean, if set to true then does not show PIPELINING in feature list
        options.hide8BITMIME optional boolean, if set to true then does not show 8BITMIME in features list
        options.hideSMTPUTF8 optional boolean, if set to true then does not show SMTPUTF8 in features list
        options.allowInsecureAuth optional boolean, if set to true allows authentication even if connection is not secured first
        options.disableReverseLookup optional boolean, if set to true then does not try to reverse resolve client hostname
        options.sniOptions optional Map or an object of TLS options for SNI where servername is the key. Overrided by SNICallback.
        options.logger optional bunyan compatible logger instance. If set to true then logs to console. If value is not set or is false then nothing is logged
        options.maxClients sets the maximum number of concurrently connected clients, defaults to Infinity
        options.useProxy boolean, if set to true expects to be behind a proxy that emits a PROXY header (version 1 only)
        options.useXClient boolean, if set to true, enables usage of XCLIENT extension to override connection properties. See session.xClient (Map object) for the details provided by the client
        options.useXForward boolean, if set to true, enables usage of XFORWARD extension. See session.xForward (Map object) for the details provided by the client
        options.lmtp boolean, if set to true use LMTP protocol instead of SMTP
        options.socketTimeout how many milliseconds of inactivity to allow before disconnecting the client (defaults to 1 minute)
        options.closeTimeout how many milliseconds to wait before disconnecting pending connections once server.close() has been called (defaults to 30 seconds)
   */
  options: Pick<
    SMTPServerOptions,
    | "secure"
    | "name"
    | "banner"
    | "size"
    | "disabledCommands"
    | "hide8BITMIME"
    | "hidePIPELINING"
    | "hideSMTPUTF8"
    | "hideSTARTTLS"
    | "allowInsecureAuth"
    | "closeTimeout"
    | "socketTimeout"
    | "lmtp"
    | "useXForward"
    | "useXClient"
    | "useProxy"
    | "maxClients"
    | "maxVersion"
    | "authMethods"
    | "authOptional"
    | "disableReverseLookup"
  > & {
    loggers?: (ConsoleLoggerOptions | FileLoggerOptions)[];
  } & TlsOptions;
  /**
   * @default 10025
   */
  port?: number;
  /**
   * @default localhost
   */
  bind?: string;
  /**
   * @default `.email_${iso8601}_${id}.eml`
   */
  cachePath?: string;
  /**
   * @default false
   */
  keepCache?: boolean;
  /**
   * Timeout in milliseconds for filter execution
   * @default 30000
   */
  filterTimeout?: number;
  /**
   * Configure prometheus metrics
   */
  prometheus?: {
    /**
     * Port to bind to serve prometheus metrics
     */
    portNumber: number;
    /**
     * Url to use
     * @default /metrics
     */
    url?: string;
    /**
     * Collect node metrics
     */
    nodeMetrics?: boolean;
    /**
     * Default labels to add to prometheus
     */
    defaultLabels?: { [key: string]: string };
    /**
     * Bind to a specific address
     */
    bind?: string;
  };
}

/**
 * Session object that is passed to the handler functions includes the following properties
 */
export interface SmtpSession extends SMTPServerSession {
  /**
   * Time when the session was established
   */
  time: Date;
  /**
   * Path to the email file
   * 
   * Parsed mail* object has the following properties

      headers – a Map object with lowercase header keys
      subject is the subject line (also available from the header mail.headers.get(‘subject’))
      from is an address object for the From: header
      to is an address object for the To: header
      cc is an address object for the Cc: header
      bcc is an address object for the Bcc: header (usually not present)
      date is a Date object for the Date: header
      messageId is the Message-ID value string
      inReplyTo is the In-Reply-To value string
      reply-to is an address object for the Cc: header
      references is an array of referenced Message-ID values
      html is the HTML body of the message. If the message included embedded images as cid: urls then these are all replaced with base64 formatted data: URIs
      text is the plaintext body of the message
      textAsHtml is the plaintext body of the message formatted as HTML
      attachments is an array of attachments
   */
  email?: ParsedMail;
  /**
   * Path of the email content
   */
  emailPath?: string;
  /**
   * Current flows status within the relay, from the filters that are not recipient based
   * (connection, authentication, sender and data)
   *
   * A flow refused by an AND filter is removed
   */
  flows: { [key: string]: "PENDING" | "ACCEPTED" };
  /**
   * Recipients of the current transaction per flow
   *
   * Each RCPT TO is evaluated by every flow on its own: an address absent from a flow
   * was refused by it, PENDING ones wait for a decision of the DATA filters.
   * Once the data is received, only the ACCEPTED recipients are kept and the outputs of a
   * flow only receive the recipients it accepted.
   */
  recipients?: { [flow: string]: { [address: string]: "PENDING" | "ACCEPTED" } };
  /**
   * Context
   */
  context: { [key: string]: any };
}

export class SmtpServer {
  server!: SMTPServer;
  config: SmtpConfig;
  flows: { [key: string]: SmtpFlow };
  logger: WorkerOutput;
  counter?: Counter;
  promServer?: http.Server<typeof http.IncomingMessage, typeof http.ServerResponse>;

  constructor(configFile?: string) {
    if (!configFile) {
      configFile = "./smtp-relay.json";
    }
    if (!fs.existsSync(configFile)) {
      throw new Error(`Configuration '${configFile}' not found`);
    }
    if (configFile.match(/\.jsonc?$/)) {
      this.config = JSON.parse(stripJsonComments(fs.readFileSync(configFile).toString())) || {};
    } else if (configFile.match(/\.ya?ml$/)) {
      this.config = YAMLParse(fs.readFileSync(configFile).toString()) || {};
    } else {
      throw new Error(`Configuration format not handled ${configFile}`);
    }

    // Allow file:// for TLS options
    (["key", "ca", "cert", "pfx"] as const).forEach(attr => {
      if (
        this.config.options &&
        typeof (this.config.options as any)[attr] === "string" &&
        (this.config.options as any)[attr]?.startsWith("file://")
      ) {
        (this.config.options as any)[attr] = fs
          .readFileSync((this.config.options as any)[attr].replace("file://", ""))
          .toString();
      }
    });
    this.config.port ??= 10025;
    this.config.bind ??= "localhost";
    this.config.cachePath ??= ".email_${iso8601}_${id}.eml";
    this.config.filterTimeout ??= 30000;
    this.config.options ??= {};
    if (!this.config.mailHeaders) {
      const packageDesc = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, "..", "package.json")).toString());
      this.config.mailHeaders ??= {
        "x-smtp-relay": packageDesc.version
      };
    }
    // Default to console
    this.config.options.loggers ??= [{ type: "CONSOLE" }];
    if (this.config.prometheus) {
      register.setDefaultLabels(this.config.prometheus.defaultLabels || {});
      if (this.config.prometheus.nodeMetrics) {
        collectDefaultMetrics();
      }
      this.config.prometheus.url ??= "/metrics";
      this.counter = new Counter({
        name: "smtp_relay_emails_total",
        labelNames: ["flow", "status", "output"],
        help: "Emails counter"
      });
      this.promServer = http
        .createServer(async (req, res) => {
          if (req.method === "GET" && req.url === this.config.prometheus!.url) {
            res.writeHead(200, { "Content-Type": register.contentType });
            res.write(await register.metrics());
            res.end();
          }
          res.writeHead(404);
          res.end();
        })
        .listen(this.config.prometheus.portNumber, this.config.prometheus.bind);
    }
    this.logger = new WorkerOutput();
    fs.mkdirSync(path.dirname(this.config.cachePath), { recursive: true });
    this.flows = {};
    for (let i in this.config.flows) {
      this.flows[i] = new SmtpFlow(i, this.config.flows[i], this.logger);
    }
  }

  init() {
    this.config.options.loggers!.forEach(logger => {
      if (logger.type === "CONSOLE") {
        // Constructor registers itself on the WorkerOutput as a side effect
        new ConsoleLogger(this.logger, logger.level as WorkerLogLevel, logger.format);
      } else if (logger.type === "FILE") {
        // Constructor registers itself on the WorkerOutput as a side effect
        new FileLogger(this.logger, logger.level as WorkerLogLevel, logger.filepath, logger.sizeLimit, logger.format);
      }
    });

    const logger = this.logger.getBunyanLogger();
    this.server = new SMTPServer({
      banner: "loopingz/smtp-relay",
      ...this.config.options,
      // We move SMTPServer log INFO level to DEBUG as it is very verbose
      logger: this.config.options.loggers!.length > 0 ? { ...logger, info: logger.debug } : false,
      onAuth: (auth: SMTPServerAuthentication, session: SmtpSession, callback: SmtpCallback) =>
        this.onAuth(auth, session, callback),
      onConnect: (session: SmtpSession, callback: SmtpCallback) => this.onConnect(session, callback),
      onMailFrom: (address: SMTPServerAddress, session: SmtpSession, callback: SmtpCallback) =>
        this.onEvent("MailFrom", address, session, callback),
      onRcptTo: (address: SMTPServerAddress, session: SmtpSession, callback: SmtpCallback) =>
        this.onEvent("RcptTo", address, session, callback),
      onData: (stream: SMTPServerDataStream, session: SmtpSession, callback: SmtpCallback) =>
        this.onData(stream, session, callback)
    });

    /* c8 ignore next 3 */
    this.server.on("error", err => {
      this.logger.log("ERROR", err.message);
    });
    this.server.listen(this.config.port);
    this.logger.log("INFO", `smtp-relay listening on ${this.config.port}`);
  }

  /**
   * Add a flow to the server
   * @param flow
   */
  addFlow(flow: SmtpFlow) {
    this.flows[flow.name] = flow;
  }

  /**
   * Remove a flow from the server
   * @param flow
   */
  removeFlow(flow: SmtpFlow) {
    delete this.flows[flow.name];
  }

  private withTimeout<T>(promise: Promise<T> | T, label: string): Promise<T> {
    let timer: ReturnType<typeof setTimeout>;
    return Promise.race([
      Promise.resolve(promise).finally(() => clearTimeout(timer)),
      new Promise<T>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error(`${label} timed out after ${this.config.filterTimeout}ms`)),
          this.config.filterTimeout
        );
      })
    ]);
  }

  /**
   * Run the filters of a flow for one event and combine their answers with the flow operator
   *
   * @returns true if accepted, false if refused, undefined if no filter gave an answer
   */
  private async runFilters(
    flow: SmtpFlow,
    evt: "Auth" | "MailFrom" | "RcptTo" | "Data" | "Connect" | "Close",
    args: any[]
  ): Promise<boolean | undefined> {
    let verdict: boolean | undefined;
    for (let filter of flow.filters) {
      const method = `on${evt}` as keyof SmtpFilter;
      let res = await this.withTimeout(
        (filter[method] as (...a: any[]) => Promise<boolean | undefined>)(...args, flow.name),
        `Filter '${filter.config.type}' on ${evt}`
      );
      // If undefined the filter is not giving an answer so skipping
      if (res === undefined) {
        continue;
      }
      if (flow.config.filtersOperator === "OR") {
        verdict ||= res;
      } else if (!res) {
        return false;
      } else {
        verdict = true;
      }
    }
    return verdict;
  }

  /**
   * Apply the filters of every flow for an event that concerns the whole session
   * (connection, authentication, sender or data)
   */
  async filter(evt: "Auth" | "MailFrom" | "RcptTo" | "Data" | "Connect" | "Close", session: SmtpSession, args: any[]) {
    for (let name in this.flows) {
      let flow = this.flows[name];
      if (session.flows[name] === "ACCEPTED" && flow.config.filtersOperator === "OR") {
        continue;
      }
      const verdict = await this.runFilters(flow, evt, args);
      if (verdict) {
        session.flows[name] = "ACCEPTED";
      } else if (verdict === false && flow.config.filtersOperator !== "OR") {
        delete session.flows[name];
      }
    }
  }

  /**
   * Evaluate one RCPT TO in every flow, independently of the other recipients
   *
   * A flow refused for the session does not get the recipient. Otherwise the recipient is
   * refused if the RcptTo filters refuse it (AND), accepted if they or the session filters
   * accepted it, and pending until the DATA filters otherwise.
   *
   * @returns true if at least one flow may still deliver to this recipient
   */
  async filterRecipient(address: SMTPServerAddress, session: SmtpSession): Promise<boolean> {
    const recipients = (session.recipients ??= {});
    let kept = false;
    for (let name in this.flows) {
      const flow = this.flows[name];
      const status = session.flows[name];
      delete recipients[name]?.[address.address];
      if (status === undefined) {
        continue;
      }
      let accepted = status === "ACCEPTED";
      if (!accepted || flow.config.filtersOperator !== "OR") {
        const verdict = await this.runFilters(flow, "RcptTo", [address, session]);
        if (verdict === false && flow.config.filtersOperator !== "OR") {
          continue;
        }
        accepted ||= verdict === true;
      }
      (recipients[name] ??= {})[address.address] = accepted ? "ACCEPTED" : "PENDING";
      kept = true;
    }
    return kept;
  }

  /**
   * Once the DATA filters ran, keep for each flow only the recipients it accepted
   *
   * @returns true if at least one recipient is delivered by a flow
   */
  resolveRecipients(session: SmtpSession): boolean {
    const recipients = (session.recipients ??= {});
    for (const name of Object.keys(recipients)) {
      const status = session.flows[name];
      const accepted = Object.keys(recipients[name]).filter(
        a => status === "ACCEPTED" || (status !== undefined && recipients[name][a] === "ACCEPTED")
      );
      if (accepted.length) {
        recipients[name] = Object.fromEntries(accepted.map(a => [a, "ACCEPTED" as const]));
      } else {
        delete recipients[name];
      }
    }
    const routed = new Set(Object.values(recipients).flatMap(r => Object.keys(r)));
    session.envelope.rcptTo
      .filter(a => !routed.has(a.address))
      .forEach(a => this.logger.log("INFO", `No flow accepted the recipient ${a.address}, it is not delivered`));
    return routed.size > 0;
  }

  /**
   * Recipients a flow delivers to: the ones it accepted, or the whole envelope when
   * the session was not routed per recipient
   */
  static getFlowRecipients(session: SmtpSession, flow: string): SMTPServerAddress[] {
    if (!session.recipients) {
      return session.envelope.rcptTo;
    }
    return session.envelope.rcptTo.filter(a => session.recipients![flow]?.[a.address] === "ACCEPTED");
  }

  /**
   * Manage connection filters
   * @param session
   * @param callback
   */
  async onConnect(session: SmtpSession, callback: SmtpCallback) {
    try {
      session.time = new Date();
      session.flows = {};
      session.context = {};
      session.recipients = {};
      Object.keys(this.flows).forEach(n => (session.flows[n] = "PENDING"));
      await this.filter("Connect", session, [session]);
      this.manageCallback(session, callback);
    } catch (err) {
      callback(err);
    }
  }

  /**
   * Replace variables so they can be used to define storage path or other
   *
   * @param value
   * @param session
   * @param replacements
   * @returns
   */
  static replaceVariables(value: string, session: SmtpSession, replacements: { [key: string]: any } = {}): string {
    replacements.timestamp = session.time.getTime().toString();
    replacements.iso8601 = session.time.toISOString().replace(/[-:\.]/g, "");
    replacements.id = session.id;
    replacements.messageId = session.email?.messageId || "";
    replacements.from = session.envelope.mailFrom ? session.envelope.mailFrom.address : "";
    replacements.subject = session.email?.subject || "";
    replacements.to = session.envelope.rcptTo.map(a => a.address).join(",") || "";

    for (let i in replacements) {
      value = value.replace(new RegExp("\\$\\{" + i + "\\}", "g"), replacements[i]?.toString());
    }
    return value;
  }

  /**
   * Manage the Data filter
   * @param stream
   * @param session
   * @param callback
   */
  async onData(stream: SMTPServerDataStream, session: SmtpSession, callback: SmtpCallback) {
    // Data
    session.emailPath = SmtpServer.replaceVariables(this.config.cachePath!, { ...session });

    const writestream = fs.createWriteStream(session.emailPath!);
    const transform = new HeadersTransform(this.config.mailHeaders!);
    let callbackCalled = false;
    const callbackOnce = (err?: any) => {
      if (callbackCalled) return;
      callbackCalled = true;
      callback(err);
    };
    // Handle write errors explicitly
    writestream.on("error", err => {
      this.logger.log("ERROR", `Error writing email to ${session.emailPath}`, err);
      callbackOnce(err);
    });
    transform.on("error", err => {
      this.logger.log("ERROR", `Error transforming headers for ${session.emailPath}`, err);
      callbackOnce(err);
    });
    stream.pipe(transform).pipe(writestream);
    writestream.on("finish", async () => {
      session.email = await simpleParser(fs.createReadStream(session.emailPath!));
      await this.filter("Data", session, [session]);
      // Recipients without an explicit decision after DATA are refused
      if (!this.resolveRecipients(session)) {
        this.refuse(session, callback);
        return;
      }
      this.processAndCleanup(session).then(() => callback(), callback);
    });

    stream.on("error", err => {
      try {
        transform.destroy();
        writestream.destroy();
      } catch (e) {
        this.logger.log("ERROR", `Error destroying streams for ${session.emailPath}`, e);
      }
      callbackOnce(`error converting stream - ${err}`);
    });
  }

  /**
   * Manage the authentication filter
   * @param auth
   * @param session
   * @param callback
   */
  async onAuth(auth: SMTPServerAuthentication, session: SmtpSession, callback: SmtpCallback) {
    try {
      await this.filter("Auth", session, [auth, session]);
      // No filter have approved the auth
      if (Object.keys(session.flows).length === 0) {
        throw new Error("Invalid authentication");
      }
      // Return user as valid
      callback(null, { user: auth.username });
    } catch (err) {
      callback(err);
    }
  }

  /**
   * Manage RcptTo and MailFrom filtering
   * @param evt
   * @param param
   * @param session
   * @param callback
   */
  async onEvent(evt: "MailFrom" | "RcptTo", param: SMTPServerAddress, session: SmtpSession, callback: SmtpCallback) {
    try {
      if (evt === "RcptTo") {
        // Each recipient is routed on its own, refuse it if no flow takes it
        if (await this.filterRecipient(param, session)) {
          callback();
        } else {
          this.refuse(session, callback, { stage: evt, address: param });
        }
        return;
      }
      // A new transaction starts: recipients are evaluated again
      session.recipients = {};
      await this.filter(evt, session, [param, session]);
      // Send an error if no more flows are active
      this.manageCallback(session, callback, { stage: evt, address: param });
    } catch (err) {
      callback(err);
    }
  }

  private async processAndCleanup(session: SmtpSession) {
    try {
      await this.onDataRead(session);
    } catch (readErr) {
      this.logger.log("ERROR", "Error processing email data", readErr);
    } finally {
      if (!this.config.keepCache && session?.emailPath) {
        fs.unlink(session.emailPath, err => {
          err && this.logger.log("ERROR", `Unable to delete ${session.emailPath}`, err);
        });
      }
    }
  }

  /**
   *
   * @param session
   */
  async onDataRead(session: SmtpSession) {
    for (let name in session.flows) {
      let flow = this.flows[name];
      // A flow only delivers to the recipients it accepted
      const rcptTo = SmtpServer.getFlowRecipients(session, name);
      if (session.recipients && rcptTo.length === 0) {
        continue;
      }
      // Outputs get their own view so they cannot see nor alter the other flows recipients
      const flowSession: SmtpSession = {
        ...session,
        envelope: { ...session.envelope, rcptTo },
        email: session.email && { ...session.email }
      };
      this.counter?.inc({ status: "accepted", flow: name });
      this.logger.log(
        "INFO",
        `Accepting mail from ${
          session.envelope.mailFrom ? session.envelope.mailFrom.address : "unknown"
        } to ${rcptTo.map(a => a.address).join(",")} (${session.clientHostname}) in flow ${name}`
      );
      for (let output of flow.outputs) {
        this.logger.log("DEBUG", `Output[${output.name}] triggered`);
        try {
          await output.onMail(flowSession);
        } catch (err) {
          this.logger.log("ERROR", `Flow(${name}) Output(${output.name})`, err);
          this.counter?.inc({ status: "error", flow: name, output: output.name });
        }
      }
    }
  }

  /**
   * Call back with an error if no flow is still active
   *
   * @param session
   * @param callback
   * @param rejected the stage and address being evaluated, as SMTPServer only adds an address
   *  to the envelope once it has been accepted
   */
  manageCallback(
    session: SmtpSession,
    callback: SmtpCallback,
    rejected?: { stage: "MailFrom" | "RcptTo"; address: SMTPServerAddress }
  ) {
    if (Object.keys(session.flows).length === 0) {
      this.refuse(session, callback, rejected);
    } else {
      callback();
    }
  }

  /**
   * Call back with a refusal and log it
   *
   * @param session
   * @param callback
   * @param rejected the stage and address being evaluated
   */
  refuse(
    session: SmtpSession,
    callback: SmtpCallback,
    rejected?: { stage: "MailFrom" | "RcptTo"; address: SMTPServerAddress }
  ) {
    this.counter?.inc({ status: "rejected" });
    const from =
      rejected?.stage === "MailFrom"
        ? rejected.address.address
        : (session.envelope.mailFrom || { address: "unknown" }).address;
    const to = session.envelope.rcptTo.map(a => a.address);
    if (rejected?.stage === "RcptTo") {
      to.push(rejected.address.address);
    }
    this.logger.log(
      "INFO",
      `Rejecting mail from ${from} to ${to.join(",")} (${session.clientHostname})${
        rejected ? ` at ${rejected.stage}` : ""
      }`
    );
    callback(new Error("Message refused"));
  }

  /**
   * Close current server
   */
  close() {
    this.server.close();
    if (this.promServer) {
      this.promServer.close();
    }
  }
}

export function mapAddressObjects<T = any>(
  obj: AddressObject | AddressObject[] | undefined,
  transform: (obj: AddressObject) => T
): T[] | undefined {
  if (!obj) {
    return undefined;
  }
  if (Array.isArray(obj)) {
    return obj.map(transform);
  }
  return [transform(obj)];
}
