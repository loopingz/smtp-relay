import { suite, test } from "@testdeck/mocha";
import { MemoryLogger, WorkerOutput } from "@webda/workout";
import * as assert from "assert";
import axios from "axios";
import { Socket } from "net";
import { defaultModules } from "./index.js";
import { SmtpFilter } from "./filter.js";
import { SmtpFlow } from "./flow.js";
import { SmtpProcessor } from "./processor.js";
import { register } from "prom-client";
import { SmtpServer, SmtpSession, mapAddressObjects } from "./server.js";
import { readdirSync, unlinkSync } from "node:fs";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import selfsigned from "selfsigned";
import * as sinon from "sinon";
import { AWSProcessor } from "./processors/aws.js";
import { NodeMailerProcessor } from "./processors/nodemailer.js";

export class SmtpTest {
  sock!: Socket;
  output!: string;
  waitForPromise: (() => void) | null = null;
  waitCode!: string;
  smtpServer!: SmtpServer;

  async write(data: string, nextCode?: string) {
    return new Promise<void>(resolve => {
      console.log("Sending:", data);
      if (!data.endsWith("\n")) {
        data += "\n";
      }
      if (nextCode) {
        this.waitCode = nextCode;
        this.waitForPromise = resolve;
        this.sock.write(data, "utf8");
        return;
      }
      this.sock.write(data, "utf8", () => {
        resolve();
      });
    });
  }

  after() {
    this.smtpServer?.close();
  }

  async waitFor(code: string) {
    this.waitCode = code;
    return new Promise<void>(resolve => {
      this.waitForPromise = resolve;
    });
  }

  async connect(port: number = 10025) {
    this.sock ??= new Socket();
    return new Promise<void>(resolve => {
      this.sock.connect(port, "localhost", resolve);
    });
  }

  async sendEmail(from: string, to: string, msgData: string, port: number = 10025) {
    return new Promise<string>(async (resolve, reject) => {
      this.sock = new Socket();
      this.output = "";
      this.sock.on("data", data => {
        console.log("Received:", data.toString());
        this.output += data + "\n";
        if (data.toString().substr(0, 3) === this.waitCode) {
          let p = this.waitForPromise;
          this.waitForPromise = null;
          p?.();
        }
      });
      this.sock.on("end", () => resolve(this.output));
      let p = this.waitFor("220");
      await this.connect();
      await p;
      await this.write(`HELO test.com`, "250");
      await this.write(`MAIL FROM: <${from}>`, "250");
      await this.write(`RCPT TO: <${to}>`, "250");
      await this.write(`DATA`, "354");
      await this.write(`${msgData}\r\n\r\n.\r\n`, "250");
      await this.write(`QUIT`, "221");
      this.sock.end();
    });
  }

  async failEmail(
    step: "CONNECT" | "HELO" | "MAIL" | "RCPT" | "DATA",
    from: string,
    to: string | string[],
    msgData: string,
    port: number = 10025
  ) {
    return new Promise<string>(async (resolve, reject) => {
      this.sock = new Socket();
      this.output = "";
      this.sock.on("data", data => {
        console.log("Received:", data.toString());
        this.output += data + "\n";
        if (data.toString().substr(0, 3) === this.waitCode) {
          let p = this.waitForPromise;
          this.waitForPromise = null;
          p?.();
        }
      });
      this.sock.on("end", () => resolve(this.output));
      try {
        let p = this.waitFor(step === "CONNECT" ? "550" : "220");
        await this.connect();
        await p;
        await this.write(`HELO test.com`, step === "HELO" ? "550" : "250");
        if (step === "HELO") {
          return;
        }
        await this.write(`MAIL FROM: <${from}>`, step === "MAIL" ? "550" : "250");
        if (step === "MAIL") {
          return;
        }
        if (Array.isArray(to)) {
          for (let toEmail of to) {
            await this.write(`RCPT TO: <${toEmail}>`, step === "RCPT" ? "550" : "250");
          }
        } else {
          await this.write(`RCPT TO: <${to}>`, step === "RCPT" ? "550" : "250");
        }
        if (step === "RCPT") {
          return;
        }
        await this.write(`DATA`, "354");
        await this.write(`${msgData}\r\n\r\n.\r\n`, step === "DATA" ? "450" : "250");
        if (step === "DATA") {
          return;
        }
        await this.write(`QUIT`, "221");
      } finally {
        this.sock.end();
      }
    });
  }

  /**
   * Run one SMTP transaction and return the reply code of every command
   *
   * Recipients are sent in the given order; DATA is only sent when at least one recipient was accepted
   */
  async transaction(from: string, to: string[], msgData: string, port: number = 10025) {
    const replies: string[] = [];
    let pending: ((line: string) => void) | null = null;
    const next = () => new Promise<string>(resolve => (pending = resolve));
    this.sock = new Socket();
    this.sock.on("data", data => {
      const line = data.toString();
      const resolve = pending;
      pending = null;
      resolve?.(line);
    });
    const send = async (line: string) => {
      const reply = next();
      this.sock.write(line + "\r\n", "utf8");
      return (await reply).substring(0, 3);
    };
    const banner = next();
    await this.connect(port);
    await banner;
    await send("HELO test.com");
    await send(`MAIL FROM: <${from}>`);
    const rcpt: string[] = [];
    for (const address of to) {
      rcpt.push(await send(`RCPT TO: <${address}>`));
    }
    let data: string | undefined;
    if (rcpt.includes("250")) {
      await send("DATA");
      data = await send(`${msgData}\r\n.`);
    }
    await send("QUIT");
    this.sock.end();
    return { rcpt, data };
  }
}

class CountFilter extends SmtpFilter {
  type: string = "count";
  stats: { [key: string]: number };
  constructor(flow: SmtpFlow, _: void, logger: WorkerOutput) {
    super(
      flow,
      {
        name: "",
        type: "count"
      },
      logger
    );
    this.stats = {};
    ["Connect", "Data", "RcptTo", "MailFrom", "Auth"].forEach(m => {
      m = `on${m}`;
      this.stats[m] = 0;
      (this as any)[m] = async (...args: any[]) => {
        this.stats[m]++;
        return undefined;
      };
    });
  }
}

class OpenFilter extends SmtpFilter {
  type: string = "allow";

  async onRcptTo(address: any, session: any): Promise<true> {
    return true;
  }
}

/**
 * Output recording which flow received which recipients
 */
class CaptureProcessor extends SmtpProcessor {
  static calls: { flow: string; to: string[] }[] = [];
  async onMail(session: SmtpSession): Promise<void> {
    CaptureProcessor.calls.push({ flow: this.flow.name, to: session.envelope.rcptTo.map(a => a.address) });
  }
}

@suite
class SmtpServerTest {
  static after() {
    readdirSync(".")
      .filter(f => f.startsWith(".email_") && f.endsWith(".eml"))
      .forEach(f => unlinkSync(f));
  }

  @test
  async middlewareChaining() {
    defaultModules();
    SmtpFilter.register("count", CountFilter);
    SmtpFilter.register("open", OpenFilter);
    let server = new SmtpServer("./tests/count.json");
    await server.init();
    await new SmtpTest().sendEmail("test@smtp-relay.com", "dest@smtp-relay.com", "Coucouc");
    assert.deepStrictEqual(
      server.flows.localhost.filters.filter(f => f.config.type === "count").map(f => (<CountFilter>f).stats),
      [
        { onAuth: 0, onConnect: 1, onMailFrom: 1, onRcptTo: 1, onData: 1 },
        { onAuth: 0, onConnect: 1, onMailFrom: 1, onRcptTo: 1, onData: 1 }
      ]
    );
    server.close();
    // cov
    assert.ok(
      Array.isArray(mapAddressObjects({ value: [], text: "", html: "" }, () => {})),
      "Should always return an array"
    );
    // @ts-ignore
    server.addFlow({ name: "Test" });
    // @ts-ignore
    server.removeFlow({ name: "Test" });
  }

  @test
  async multipleRecipientsAreRoutedIndependentlyOfTheirOrder() {
    defaultModules();
    SmtpProcessor.register("capture", CaptureProcessor);
    const server = new SmtpServer("./tests/multi-recipients.json");
    await server.init();
    try {
      const routes = async (to: string[]) => {
        CaptureProcessor.calls = [];
        const replies = await new SmtpTest().transaction("sender@example.com", to, "Subject: test\r\n\r\nHello");
        await new Promise(r => setTimeout(r, 50));
        return { replies, calls: [...CaptureProcessor.calls].sort((a, b) => a.flow.localeCompare(b.flow)) };
      };
      const expected = [
        { flow: "billing", to: ["billing@example.com"] },
        { flow: "support", to: ["support@example.com"] }
      ];
      // Each flow only gets the recipient it accepted, whatever the order
      assert.deepStrictEqual(await routes(["support@example.com", "billing@example.com"]), {
        replies: { rcpt: ["250", "250"], data: "250" },
        calls: expected
      });
      assert.deepStrictEqual(await routes(["billing@example.com", "support@example.com"]), {
        replies: { rcpt: ["250", "250"], data: "250" },
        calls: expected
      });
      // A recipient no flow accepts is refused at RCPT TO, the others are still delivered
      assert.deepStrictEqual(await routes(["support@example.com", "unknown@example.com"]), {
        replies: { rcpt: ["250", "550"], data: "250" },
        calls: [{ flow: "support", to: ["support@example.com"] }]
      });
      assert.deepStrictEqual(await routes(["unknown@example.com", "billing@example.com"]), {
        replies: { rcpt: ["550", "250"], data: "250" },
        calls: [{ flow: "billing", to: ["billing@example.com"] }]
      });
      // No accepted recipient, no DATA
      assert.deepStrictEqual(await routes(["unknown@example.com"]), {
        replies: { rcpt: ["550"], data: undefined },
        calls: []
      });
    } finally {
      server.close();
    }
  }

  @test
  async listensOnTheBindAddress() {
    const listening = async (server: SmtpServer): Promise<string> => {
      const net = (server.server as any).server;
      if (!net.listening) {
        await new Promise(resolve => net.once("listening", resolve));
      }
      return net.address().address;
    };
    // An explicit bind address is used
    let server = new SmtpServer("./tests/bind.json");
    await server.init();
    try {
      assert.strictEqual(await listening(server), "127.0.0.1");
    } finally {
      server.close();
    }
    // The default `localhost` bind keeps the listener on the loopback interface
    server = new SmtpServer("./tests/no-loggers.json");
    await server.init();
    try {
      assert.ok(["127.0.0.1", "::1"].includes(await listening(server)), "default bind must be loopback only");
    } finally {
      server.close();
    }
  }

  @test
  replaceVars() {
    let session = getFakeSession();
    assert.ok(SmtpServer.replaceVariables("${timestamp}", session).match(/\d+/) !== undefined);
    console.log(SmtpServer.replaceVariables("${iso8601}", session, {}));
  }

  @test
  defaultConf() {
    assert.throws(() => new SmtpServer(), /Configuration '.\/smtp-relay.json' not found/);
  }

  @test
  async filtersOperatorOR() {
    defaultModules();
    let server = new SmtpServer("./tests/whitelist-or.json");
    await server.init();
    await new SmtpTest().sendEmail("test@smtp-relay.com", "recipient@domain1.com", "Coucouc");
    await new SmtpTest().sendEmail("test@smtp-relay.com", "recipient@domain2.com", "Coucouc");
    await new SmtpTest().failEmail("DATA", "test@smtp-relay.com", "recipient@domain3.com", "Coucouc");
    server.close();
  }

  @test
  async filtersOperatorAND() {
    defaultModules();
    let server = new SmtpServer("./tests/whitelist-and.json");
    await server.init();
    await new SmtpTest().failEmail("RCPT", "test@smtp-relay.com", "recipient@domain1.com", "Coucouc");
    await new SmtpTest().failEmail("RCPT", "test@smtp-relay.com", "recipient@domain2.com", "Coucouc");
    await new SmtpTest().failEmail("RCPT", "test@smtp-relay.com", "recipient@domain3.com", "Coucouc");
    server.close();
  }

  @test
  async cov() {
    let server = new SmtpServer("./tests/whitelist-and.json");
    let logger = new MemoryLogger(server.logger, "ERROR");
    // onDataRead now throws on invalid session; processAndCleanup catches and logs
    // @ts-ignore
    await server["processAndCleanup"](null);
    assert.strictEqual(logger.getLogs().length, 1);
    await server.onConnect(null as any, () => {});
    await server.onEvent("RcptTo", null as any, null as any, () => {});

    assert.throws(() => SmtpProcessor.get(null as any, { type: "unknown-processor" }), /unknown-processor/);
    assert.throws(() => new SmtpServer("./tests/whitelist-and.ini"), /Configuration format not handled/);
    new SmtpServer("./tests/whitelist.yaml");
    // Verify counter analyzing
    server.flows["fake"] = <any>{
      outputs: [
        {
          name: "fakeOutput",
          onMail: async () => {
            throw new Error();
          }
        } as any
      ]
    };
    // @ts-ignore
    await server.onDataRead({
      flows: { fake: "PENDING" },
      envelope: { mailFrom: { address: "test@test.com", args: {} }, rcptTo: [{ address: "ok.com", args: {} }] }
    });
  }

  @test
  async onDataWriteStreamError() {
    // Configure server with cachePath pointing to a directory so fs.createWriteStream fails (EISDIR)
    let server = new SmtpServer("./tests/whitelist-and.json");
    server.config.cachePath = "."; // writing to a directory triggers write stream 'error'
    const session = getFakeSession();
    await new Promise<void>(resolve => {
      server.onData(
        <any>{
          // minimal stream to allow pipe chaining
          pipe() {
            return this;
          },
          on() {
            return this;
          }
        },
        <any>session,
        (err?: any) => {
          assert.ok(err, "Expected write stream error to be propagated");
          resolve();
        }
      );
    });
  }

  @test
  async onDataTransformError() {
    // Trigger transform.on('error') path by using a stream that pipes through the HeadersTransform
    let server = new SmtpServer("./tests/whitelist-and.json");
    const { PassThrough } = await import("node:stream");
    const pt = new PassThrough();
    const session = getFakeSession();
    await new Promise<void>(resolve => {
      server.onData(<any>pt, <any>session, (err?: any) => {
        assert.ok(err, "Expected transform error to be propagated");
        resolve();
      });
      // The pipe chain is: pt -> HeadersTransform -> writestream
      // Access the transform via pt's pipe destination
      const pipes = (pt as any)._readableState.pipes;
      const transform = Array.isArray(pipes) ? pipes[0] : pipes;
      setImmediate(() => transform.emit("error", new Error("transform error")));
    });
  }

  @test
  async onDataStreamError() {
    // Use a real PassThrough stream and emit an error to hit stream.on('error') path
    let server = new SmtpServer("./tests/whitelist-and.json");
    const { PassThrough } = await import("node:stream");
    const pt = new PassThrough();
    const session = getFakeSession();
    await new Promise<void>(resolve => {
      server.onData(<any>pt, <any>session, (err?: any) => {
        assert.ok(err, "Expected stream error to be propagated");
        resolve();
      });
      // Emit error after onData sets handlers
      setImmediate(() => {
        pt.emit("error", new Error("boom"));
      });
    });
  }

  @test
  async onDataStreamDestroyThrows() {
    // Monkey-patch WriteStream.prototype.destroy to throw, without redefining exports
    const fs = await import("node:fs");
    const WriteStream = (fs as any).WriteStream;
    const originalDestroy = WriteStream?.prototype?.destroy;
    try {
      if (!WriteStream || !originalDestroy) {
        // Fallback to simple error coverage if WriteStream not available
        return await this.onDataStreamError();
      }
      WriteStream.prototype.destroy = function () {
        throw new Error("destroy failed");
      };
      let server = new SmtpServer("./tests/whitelist-and.json");
      const { PassThrough } = await import("node:stream");
      const pt = new PassThrough();
      const session = getFakeSession();
      await new Promise<void>(resolve => {
        server.onData(<any>pt, <any>session, (err?: any) => {
          assert.ok(err, "Expected error to be propagated even if destroy throws");
          resolve();
        });
        setImmediate(() => {
          pt.emit("error", new Error("boom"));
        });
      });
    } finally {
      if (WriteStream && originalDestroy) {
        WriteStream.prototype.destroy = originalDestroy;
      }
    }
  }

  @test
  async prometheus() {
    let server = new SmtpServer("./tests/whitelist-prometheus.json");
    try {
      await axios.get("http://localhost:8080/metrics");
      await assert.rejects(() => axios.get("http://localhost:8080/plop"), /404/);
    } finally {
      server.promServer!.close();
    }
  }

  @test
  async gracefulShutdownWithPrometheus() {
    register.clear();
    defaultModules();
    let server = new SmtpServer("./tests/whitelist-prometheus.json");
    await server.init();
    // Verify prometheus is running
    await axios.get("http://localhost:8080/metrics");
    // close() should shut down both SMTP and prometheus servers
    server.close();
    // Verify prometheus is no longer reachable
    await assert.rejects(() => axios.get("http://localhost:8080/metrics"));
  }

  @test
  async testAuth() {
    defaultModules();
    let server = new SmtpServer("./tests/auth.json");
    await server.init();
    let test = new SmtpTest();
    let p1 = test.waitFor("220");
    await test.connect();
    test.output = "";
    test.sock.on("data", data => {
      console.log("Received:", data.toString());
      test.output += data + "\n";
      if (data.toString().substr(0, 3) === test.waitCode) {
        let p = test.waitForPromise;
        test.waitForPromise = null;
        p?.();
      }
    });
    await p1;
    await test.write(`HELO test.com`, "250");
    await test.write(`AUTH LOGIN`, "334");
    await test.write(`dGVzdA==`, "334");
    await test.write(`dGVzdDI=`, "535");
    await test.write(`AUTH LOGIN`, "334");
    await test.write(`dGVzdA==`, "334");
    await test.write(`dGVzdA==`, "235");
    server.close();
  }

  @test
  async rejectionLogsTheRejectedAddress() {
    const server = new SmtpServer("./tests/whitelist-and.json");
    const memory = new MemoryLogger(server.logger, "INFO");
    const logs = () => memory.getLogs().map(l => (<any>l).log?.args?.[0]?.toString());
    const reject = (rejected?: Parameters<SmtpServer["manageCallback"]>[2], sender = true) => {
      const session = getFakeSession();
      session.flows = <any>{};
      session.envelope.rcptTo = [{ address: "first@example.com", args: {} }];
      session.envelope.mailFrom = sender ? session.envelope.mailFrom : false;
      return new Promise<any>(resolve => server.manageCallback(session, resolve, rejected));
    };
    // MAIL FROM is not in the envelope yet so the rejected address is used
    await reject({ stage: "MailFrom", address: { address: "bad@example.com", args: {} } });
    // RCPT TO keeps the sender and the recipients already accepted
    await reject({ stage: "RcptTo", address: { address: "rcpt@example.com", args: {} } });
    // Other stages keep using the envelope
    await reject(undefined, false);
    assert.deepStrictEqual(
      logs().filter(l => l?.startsWith("Rejecting")),
      [
        "Rejecting mail from bad@example.com to first@example.com (localhost) at MailFrom",
        "Rejecting mail from test@test.com to first@example.com,rcpt@example.com (localhost) at RcptTo",
        "Rejecting mail from unknown to first@example.com (localhost)"
      ]
    );
  }

  @test
  async prometheusCountersAreIncremented() {
    register.clear();
    defaultModules();
    // This configuration enables prometheus, so `counter` is defined
    const server = new SmtpServer("./tests/whitelist-prometheus.json");
    try {
      const failingOutput = { name: "boom", onMail: async () => throwBoom() };
      const okOutput = { name: "ok", onMail: async () => {} };
      server.flows = <any>{ localhost: { outputs: [okOutput, failingOutput] } };

      const session = getFakeSession();
      // An unknown sender is reported as "unknown"
      session.envelope.mailFrom = false;
      session.flows = <any>{ localhost: "ACCEPTED" };
      await server.onDataRead(session);

      // A session without any accepted flow is rejected
      const rejected = getFakeSession();
      rejected.envelope.mailFrom = false;
      rejected.flows = <any>{};
      const err = await new Promise<any>(resolve => server.manageCallback(rejected, resolve));
      assert.strictEqual(err.message, "Message refused");

      const metrics = await register.metrics();
      assert.match(metrics, /status="accepted",flow="localhost"/);
      assert.match(metrics, /status="error",flow="localhost",output="boom"/);
      assert.match(metrics, /status="rejected"/);
    } finally {
      server.promServer!.close();
      register.clear();
    }
  }
}

function throwBoom(): never {
  throw new Error("boom");
}

@suite
class SmtpServerEdgeCasesTest {
  @test
  emptyConfigurationsFallBackToAnEmptyObject() {
    // JSON parsing to a falsy value
    const json = new SmtpServer("./tests/empty-config.json");
    assert.deepStrictEqual(json.config.flows, undefined);
    assert.strictEqual(json.config.port, 10025, "defaults are still applied");
    // YAML parsing to a falsy value
    const yaml = new SmtpServer("./tests/empty-config.yaml");
    assert.deepStrictEqual(yaml.config.flows, undefined);
    assert.strictEqual(yaml.config.port, 10025, "defaults are still applied");
  }

  @test
  async disablesSmtpServerLoggingWhenNoLoggerConfigured() {
    // An explicitly empty `loggers` list must disable smtp-server's own logger
    const server = new SmtpServer("./tests/no-loggers.json");
    assert.deepStrictEqual(server.config.options.loggers, []);
    await server.init();
    try {
      assert.strictEqual((server.server as any).options.logger, false);
    } finally {
      server.close();
    }
  }

  @test
  async downgradesSmtpServerInfoLogsToDebug() {
    defaultModules();
    const server = new SmtpServer("./tests/whitelist-and.json");
    await server.init();
    try {
      const logger = (server.server as any).options.logger;
      assert.notStrictEqual(logger, false, "a configured logger is forwarded to smtp-server");
      // smtp-server is very verbose on INFO, so INFO is remapped onto DEBUG
      assert.strictEqual(logger.info, logger.debug);
    } finally {
      server.close();
    }
  }

  @test
  replaceVariablesWithoutSender() {
    const session = getFakeSession();
    session.envelope.mailFrom = false;
    assert.strictEqual(SmtpServer.replaceVariables("${from}", session), "");
  }

  @test
  async onDataCallsBackOnlyOnceWhenSeveralErrorsOccur() {
    const server = new SmtpServer("./tests/whitelist-and.json");
    const { PassThrough } = await import("node:stream");
    const pt = new PassThrough();
    const session = getFakeSession();
    let calls = 0;
    await new Promise<void>(resolve => {
      server.onData(<any>pt, <any>session, (err?: any) => {
        calls++;
        assert.ok(err, "Expected the first error to be propagated");
        resolve();
      });
      const pipes = (pt as any)._readableState.pipes;
      const transform = Array.isArray(pipes) ? pipes[0] : pipes;
      setImmediate(() => {
        // Two independent failures must collapse into a single callback
        transform.emit("error", new Error("transform error"));
        pt.emit("error", new Error("stream error"));
      });
    });
    await new Promise(r => setTimeout(r, 50));
    assert.strictEqual(calls, 1, "callback must only fire once");
  }

  @test
  async logsWhenTheCachedEmailCannotBeDeleted() {
    const server = new SmtpServer("./tests/whitelist-and.json");
    const memory = new MemoryLogger(server.logger, "ERROR");
    server.flows = <any>{};
    const session = getFakeSession();
    session.flows = <any>{};
    // The cached file does not exist, so the unlink reports an error
    session.emailPath = "./tests/does-not-exist.eml";
    await (server as any).processAndCleanup(session);
    await new Promise(r => setTimeout(r, 50));
    assert.ok(
      memory.getLogs().some(l => (<any>l).log?.args?.[0]?.toString().includes("Unable to delete")),
      `expected an "Unable to delete" error, got ${JSON.stringify(memory.getLogs())}`
    );
  }
}

export function getFakeSession(): SmtpSession {
  // @ts-ignore
  return {
    // @ts-ignore
    email: {
      attachments: [],
      from: {
        value: [{ address: "test@test.com", name: "Test" }],
        html: "",
        text: ""
      }
    },
    localAddress: "localhost",
    localPort: 10025,
    clientHostname: "localhost",
    remoteAddress: "127.0.0.1",
    remotePort: 235,
    hostNameAppearsAs: "localhost",
    id: "1234",
    secure: false,
    transmissionType: "TEST",
    time: new Date(),
    emailPath: import.meta.dirname + "/../tests/data-headers.txt",
    envelope: {
      mailFrom: {
        address: "test@test.com",
        args: false
      },
      rcptTo: []
    },
    context: {}
  };
}

@suite
class SmtpServerTlsTest {
  static async before() {
    // Generate self-signed cert for localhost if not exists
    const __dirname = dirname(new URL(import.meta.url).pathname);

    const certDir = join(__dirname, "../certs");
    const keyPath = join(certDir, "tls.key");
    const certPath = join(certDir, "tls.crt");

    if (!existsSync(keyPath) || !existsSync(certPath)) {
      try {
        const attrs = [{ name: "commonName", value: "localhost" }];
        const pems = await selfsigned.generate(attrs, {
          keySize: 2048,
          algorithm: "sha256",
          extensions: [
            { name: "basicConstraints", cA: true },
            {
              name: "subjectAltName",
              altNames: [
                { type: 2, value: "localhost" },
                { type: 7, ip: "127.0.0.1" }
              ]
            }
          ]
        });
        mkdirSync(certDir, { recursive: true });
        writeFileSync(keyPath, pems.private, { mode: 0o600 });
        writeFileSync(certPath, pems.cert, { mode: 0o644 });
      } catch {
        // Fallback hard-coded self-signed (only if selfsigned not installed)
        const fallbackKey = `-----BEGIN PRIVATE KEY-----
    MIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQDVa9yXh8v0k9q0
    mX6oFJ1t3R0kzFJzqgUyTg9xu3G9TqeK7wYwq9P7zZqQxYz4cP5v4T1iQf7Fq3I7
    Qd2pV5i3x4H3YxN9J2rFf4d1vT4lGgkG0G2Jg8e2b9uXb6V7A2bYItQZy1TQ1c1k
    VwIDAQABAoIBAQC2Yg2GvQ2S6zI2JwNnJ5eY4x6YcEJ5X1Lsl1Zp6UO4cYxU7uXJ
    p4kM3Yg3O9G0m1m2D7xKkQIDAQAB
    -----END PRIVATE KEY-----`;
        const fallbackCert = `-----BEGIN CERTIFICATE-----
    MIIBwjCCAWegAwIBAgIUHnZkFakeFakeFakeFakeFakeFakewCgYIKoZIzj0EAwIw
    EzERMA8GA1UEAwwIbG9jYWxob3N0MB4XDTI0MDEwMTAwMDAwMFoXDTI1MDEwMTAw
    MDAwMFowEzERMA8GA1UEAwwIbG9jYWxob3N0MFkwEwYHKoZIzj0CAQYIKoZIzj0D
    AQcDQgAEFakeFakeFakeFakeFakeFakeFakeFakeFakeFakeFakeFakeFakeFake
    FakeFakeFakeFakeFakeFakeFakeFakeFakeFakeFakeFakeFakeMBEwDwYDVR0RBAgw
    BocEfwAAATAMBggqhkjOPQQDAgNHADBEAiBxFakeFakeFakeFakeFakeFakeFake
    FakeFakeFakeFakeFakeFakeIgYFakeFakeFakeFakeFakeFakeFakeFakeFake
    -----END CERTIFICATE-----`;
        writeFileSync(keyPath, fallbackKey, { mode: 0o600 });
        writeFileSync(certPath, fallbackCert, { mode: 0o644 });
      }
    }
  }

  @test
  async startTls() {
    defaultModules();
    let server = new SmtpServer("./tests/tls.json");
    await server.init();
    let test = new SmtpTest();
    let p1 = test.waitFor("220");
    await test.connect(10026);
    test.sock.on("data", data => {
      console.log("Received:", data.toString());
      test.output += data + "\n";
      if (data.toString().substr(0, 3) === test.waitCode) {
        let p = test.waitForPromise;
        test.waitForPromise = null;
        p?.();
      }
    });
    await p1;
    //p1 = test.waitFor("220");
    await test.write("EHLO test.com", "250");
    await test.write("QUIT", "221");
    //await p1;
    test.output = "";
  }
}

/**
 * Filter answering from its configuration, undefined when nothing is configured
 */
class StubFilter extends SmtpFilter<{
  type: string;
  connect?: boolean;
  rcpt?: { [address: string]: boolean };
  data?: boolean;
}> {
  async onConnect() {
    return this.config.connect;
  }
  async onRcptTo(address: { address: string }) {
    return this.config.rcpt?.[address.address];
  }
  async onData() {
    return this.config.data;
  }
}

@suite
class SmtpServerRoutingTest {
  server!: SmtpServer;

  before() {
    defaultModules();
    SmtpFilter.register("stub", StubFilter);
    SmtpProcessor.register("capture", CaptureProcessor);
    CaptureProcessor.calls = [];
    this.server = new SmtpServer("./tests/multi-recipients.json");
  }

  /**
   * Replace the flows of the server
   */
  setFlows(flows: { [name: string]: { operator?: "AND" | "OR"; filters: any[] } }) {
    this.server.flows = {};
    for (const name in flows) {
      this.server.flows[name] = new SmtpFlow(
        name,
        {
          filtersOperator: flows[name].operator,
          filters: flows[name].filters.map(f => ({ type: "stub", ...f })),
          outputs: [{ type: "capture" } as any]
        },
        this.server.logger
      );
    }
  }

  /**
   * Play a transaction up to the routing decision, as smtp-server would
   *
   * @returns the recipients accepted at RCPT TO and if the email is delivered
   */
  async play(to: string[], session: SmtpSession = getFakeSession()) {
    const call = (fn: (cb: (err?: any) => void) => void) => new Promise<any>(resolve => fn(err => resolve(err)));
    assert.strictEqual(await call(cb => this.server.onConnect(session, cb)), undefined, "connection accepted");
    await call(cb => this.server.onEvent("MailFrom", session.envelope.mailFrom as any, session, cb));
    const accepted: string[] = [];
    for (const address of to) {
      const param = { address, args: {} as any };
      if ((await call(cb => this.server.onEvent("RcptTo", param, session, cb))) === undefined) {
        // smtp-server only adds the accepted recipients to the envelope
        session.envelope.rcptTo.push(param);
        accepted.push(address);
      }
    }
    await this.server.filter("Data", session, [session]);
    const delivered = this.server.resolveRecipients(session);
    if (delivered) {
      await this.server.onDataRead(session);
    }
    return { accepted, delivered, session };
  }

  @test
  async refusedFlowDoesNotGetRecipients() {
    // `ip` refuses the connection, a matching recipient does not bring it back
    this.setFlows({
      ip: { filters: [{ connect: false }, { rcpt: { "a@x.com": true } }] },
      open: { filters: [{ rcpt: { "a@x.com": false, "b@x.com": true } }] }
    });
    const { accepted, session } = await this.play(["a@x.com", "b@x.com"]);
    assert.deepStrictEqual(accepted, ["b@x.com"]);
    assert.deepStrictEqual(session.recipients, { open: { "b@x.com": "ACCEPTED" } });
    assert.deepStrictEqual(CaptureProcessor.calls, [{ flow: "open", to: ["b@x.com"] }]);
  }

  @test
  async sessionFiltersApplyToEveryRecipient() {
    this.setFlows({
      // OR: accepted at connection, every recipient is accepted without running the RcptTo filters
      or: { operator: "OR", filters: [{ connect: true }, { rcpt: { "a@x.com": false } }] },
      // AND: accepted at connection, the RcptTo filters still refuse
      and: { filters: [{ connect: true }, { rcpt: { "a@x.com": false } }] }
    });
    const { accepted } = await this.play(["a@x.com", "b@x.com"]);
    assert.deepStrictEqual(accepted, ["a@x.com", "b@x.com"]);
    assert.deepStrictEqual(CaptureProcessor.calls, [
      { flow: "or", to: ["a@x.com", "b@x.com"] },
      { flow: "and", to: ["b@x.com"] }
    ]);
  }

  @test
  async dataFiltersDecidePendingRecipients() {
    this.setFlows({
      // Recipients pending at RCPT TO, accepted by the data filter
      accepted: { filters: [{ data: true }] },
      // A recipient refused at RCPT TO is not brought back by the data filter
      partial: { filters: [{ rcpt: { "b@x.com": false } }, { data: true }] },
      // Refused at DATA, the recipients it accepted are dropped
      refused: { filters: [{ rcpt: { "a@x.com": true } }, { data: false }] }
    });
    const { accepted } = await this.play(["a@x.com", "b@x.com"]);
    assert.deepStrictEqual(accepted, ["a@x.com", "b@x.com"]);
    assert.deepStrictEqual(CaptureProcessor.calls, [
      { flow: "accepted", to: ["a@x.com", "b@x.com"] },
      { flow: "partial", to: ["a@x.com"] }
    ]);
  }

  @test
  async undecidedRecipientsAreNotDelivered() {
    const memory = new MemoryLogger(this.server.logger, "INFO");
    // OR never refuses at RCPT TO, an undecided recipient is only dropped after DATA
    this.setFlows({ or: { operator: "OR", filters: [{ rcpt: { "a@x.com": true, "b@x.com": false } }] } });
    const { accepted, delivered } = await this.play(["a@x.com", "b@x.com"]);
    assert.deepStrictEqual(accepted, ["a@x.com", "b@x.com"]);
    assert.ok(delivered);
    assert.deepStrictEqual(CaptureProcessor.calls, [{ flow: "or", to: ["a@x.com"] }]);
    assert.ok(
      memory
        .getLogs()
        .some(
          l => (<any>l).log?.args?.[0]?.toString() === "No flow accepted the recipient b@x.com, it is not delivered"
        )
    );
    // Nothing accepted at all: the email is refused
    CaptureProcessor.calls = [];
    const refused = await this.play(["b@x.com"]);
    assert.strictEqual(refused.delivered, false);
    assert.deepStrictEqual(CaptureProcessor.calls, []);
  }

  @test
  async newTransactionResetsRecipients() {
    this.setFlows({ a: { filters: [{ rcpt: { "a@x.com": true } }] } });
    const { session } = await this.play(["a@x.com"]);
    // Second transaction on the same connection
    await new Promise(resolve => this.server.onEvent("MailFrom", session.envelope.mailFrom as any, session, resolve));
    assert.deepStrictEqual(session.recipients, {});
    // A recipient evaluated twice keeps the last decision only
    this.setFlows({ a: { filters: [{ rcpt: { "a@x.com": false } }] }, b: { filters: [] } });
    session.flows = { a: "PENDING", b: "PENDING" };
    session.recipients = { a: { "a@x.com": "ACCEPTED" } };
    assert.strictEqual(await this.server.filterRecipient({ address: "a@x.com", args: {} as any }, session), true);
    assert.deepStrictEqual(session.recipients, { a: {}, b: { "a@x.com": "PENDING" } });
  }

  @test
  async outputsOnlySeeTheirFlowRecipients() {
    this.setFlows({
      support: { filters: [{ rcpt: { "support@x.com": true, "billing@x.com": false } }] },
      billing: { filters: [{ rcpt: { "billing@x.com": true, "support@x.com": false } }] }
    });
    // Sending outputs get the flow recipients only
    const ses = new AWSProcessor(this.server.flows.support, { type: "aws", ses: true }, this.server.logger);
    let destinations: string[] | undefined;
    sinon.stub(ses.ses, "sendRawEmail").callsFake((arg: any) => {
      destinations = arg.Destinations;
    });
    const mailer = new NodeMailerProcessor(
      this.server.flows.billing,
      { type: "nodemailer", nodemailer: { host: "smtp.example.com" } },
      this.server.logger
    );
    let envelope: any;
    sinon.stub(mailer.transporter, "sendMail").callsFake((arg: any) => {
      envelope = arg.envelope;
    });
    this.server.flows.support.outputs.push(ses);
    this.server.flows.billing.outputs.push(mailer);
    const session = getFakeSession();
    session.email!.to = { value: [{ address: "support@x.com", name: "" }], html: "", text: "" };
    session.email!.headerLines = [{ key: "to", line: "To: support@x.com" }];
    await this.play(["support@x.com", "billing@x.com"], session);
    assert.deepStrictEqual(destinations, ["support@x.com"]);
    assert.deepStrictEqual(envelope.to, ["billing@x.com"]);
    // The original session is left untouched
    assert.deepStrictEqual(
      session.envelope.rcptTo.map(a => a.address),
      ["support@x.com", "billing@x.com"]
    );
    assert.strictEqual(session.email!.bcc, undefined);
    // Without per recipient routing, the whole envelope is used
    delete session.recipients;
    assert.deepStrictEqual(
      SmtpServer.getFlowRecipients(session, "support").map(a => a.address),
      ["support@x.com", "billing@x.com"]
    );
  }
}
