import { suite, test } from "@testdeck/mocha";
import { WorkerOutput } from "@webda/workout";
import * as assert from "assert";
import { HeaderValue } from "mailparser";
import * as sinon from "sinon";
import { SmtpSession } from "../server.js";
import { getFakeSession } from "../server.spec.js";
import { NodeMailerProcessor } from "./nodemailer.js";

@suite
class NodeMailerProcessorTest {
  @test
  async dkim() {
    const dkimConfig = {
      "example.com": {
        keySelector: "testselector",
        privateKey:
          "-----BEGIN PRIVATE KEY-----\nMIIBVwIBADANBgkqhkiG9w0BAQEFAASCAT8wggE7AgEAAkEAuQ==\n-----END PRIVATE KEY-----"
      }
    };
    const processor = new NodeMailerProcessor(
      undefined as any,
      {
        type: "nodemailer",
        nodemailer: {
          host: "smtp.example.com",
          port: 587,
          secure: false,
          auth: { user: "username", pass: "password" }
        },
        dkims: dkimConfig
      },
      new WorkerOutput()
    );
    const session: SmtpSession = getFakeSession();
    session.envelope.mailFrom = { address: "sender@example.com", args: false };
    let sendMailArg: any;
    sinon.stub(processor.transporter, "sendMail").callsFake((arg: any) => {
      sendMailArg = arg;
      return Promise.resolve();
    });
    await processor.onMail(session);
    assert.ok(sendMailArg.dkim, "DKIM option should be set");
    assert.strictEqual(sendMailArg.dkim.domainName, "example.com");
    assert.strictEqual(sendMailArg.dkim.keySelector, "testselector");
    assert.strictEqual(sendMailArg.dkim.privateKey, dkimConfig["example.com"].privateKey);
    session.envelope.mailFrom = { address: "sender@toto.com", args: false };
    await processor.onMail(session);
    assert.ok(!sendMailArg.dkim, "DKIM option should not be set");
  }

  @test
  async mailer() {
    let nodemailer = new NodeMailerProcessor(
      undefined as any,
      {
        type: "nodemailer",
        nodemailer: {
          host: "smtp.example.com",
          port: 587,
          secure: false, // upgrade later with STARTTLS
          auth: {
            user: "username",
            pass: "password"
          }
        }
      },
      new WorkerOutput()
    );

    let session: SmtpSession = getFakeSession();
    let msg;
    (sinon.stub(nodemailer.transporter, "sendMail") as any).callsFake((arg: any) => {
      msg = arg;
    });

    session.email!.to = [
      {
        html: "",
        text: "",
        value: [{ name: "", address: "" }]
      }
    ];
    const headers = new Map<string, HeaderValue>();
    headers.set("plop", "test");
    // @ts-ignore
    session.email!.attachments.push({
      contentDisposition: "plop",
      headers
    });
    await nodemailer.onMail(session);
    assert.notStrictEqual(msg, undefined);
  }

  @test
  async bccResolution() {
    const session = getFakeSession();
    let nodemailer = new NodeMailerProcessor(
      undefined as any,
      {
        type: "nodemailer",
        nodemailer: {
          host: "smtp.example.com",
          port: 587,
          secure: false, // upgrade later with STARTTLS
          auth: {
            user: "username",
            pass: "password"
          }
        }
      },
      new WorkerOutput()
    );
    session.envelope.rcptTo = [
      { address: "bcc@test.com", args: false },
      { address: "to@test.com", args: false },
      { address: "cc@test.com", args: false }
    ];
    session.email!.cc = [
      {
        html: "",
        text: "",
        value: [{ name: "", address: "cc@test.com" }]
      }
    ];
    session.email!.to = [
      {
        html: "",
        text: "",
        value: [{ name: "", address: "to@test.com" }]
      }
    ];
    session.email!.headerLines = [{ key: "plop", line: "test" }];
    NodeMailerProcessor.transformEmail(session);
    assert.deepStrictEqual(session.email!.bcc, {
      html: "bcc@test.com",
      text: "bcc@test.com",
      value: [
        {
          address: "bcc@test.com",
          name: ""
        }
      ]
    });
  }

  @test
  async bccResolutionWithSeveralRecipients() {
    const session = getFakeSession();
    session.envelope.rcptTo = [
      { address: "bcc1@test.com", args: false },
      { address: "bcc2@test.com", args: false },
      { address: "to@test.com", args: false }
    ];
    session.email!.to = [{ html: "", text: "", value: [{ name: "", address: "to@test.com" }] }];
    session.email!.headerLines = [{ key: "plop", line: "test" }];
    NodeMailerProcessor.transformEmail(session);
    // More than one bcc: the whole array is kept instead of a single address object
    assert.ok(Array.isArray(session.email!.bcc), "bcc should stay an array");
    assert.deepStrictEqual(
      (session.email!.bcc as any[]).map(b => b.text),
      ["bcc1@test.com", "bcc2@test.com"]
    );
  }

  @test
  async deliversToTheEnvelopeRecipientsOnly() {
    const nodemailer: NodeMailerProcessor = new NodeMailerProcessor(
      undefined as any,
      { type: "nodemailer", nodemailer: { host: "smtp.example.com" } },
      new WorkerOutput()
    );
    let msg: any;
    sinon.stub(nodemailer.transporter, "sendMail").callsFake((arg: any) => {
      msg = arg;
      return Promise.resolve();
    });
    const session = getFakeSession();
    session.envelope.rcptTo = [{ address: "allowed@test.com", args: false }];
    // An address only present in the headers must not receive the email
    session.email!.to = [{ html: "", text: "", value: [{ name: "", address: "other@test.com" }] }];
    session.email!.headerLines = [{ key: "to", line: "To: other@test.com" }];
    await nodemailer.onMail(session);
    assert.deepStrictEqual(msg.envelope, { from: "", to: ["allowed@test.com"] });
    assert.deepStrictEqual(msg.to, ["other@test.com"], "headers are kept as is");

    // An override redefining the recipients or the envelope keeps control of the delivery
    for (const override of [
      { to: "redirect@test.com" },
      { bcc: "audit@test.com" },
      { envelope: { to: "x@test.com" } }
    ]) {
      nodemailer.config.override = override;
      await nodemailer.onMail(session);
      assert.deepStrictEqual(msg.envelope, (override as any).envelope);
    }
  }

  @test
  async transformEmailHandlesFalseHtmlAndInlineAttachment() {
    const session = getFakeSession();
    session.email!.headerLines = [{ key: "plop", line: "test" }];
    // mailparser reports `html: false` when the email has no HTML part
    session.email!.html = false;
    const headers = new Map<string, HeaderValue>();
    headers.set("plop", "test");
    session.email!.attachments.push(<any>{ contentDisposition: "inline", headers });
    session.email!.attachments.push(<any>{ contentDisposition: "plop", headers });

    const result = NodeMailerProcessor.transformEmail(session);
    assert.strictEqual(result.html, undefined, "html:false must become undefined");
    assert.deepStrictEqual(
      result.attachments!.map((a: any) => a.contentDisposition),
      ["inline", "attachment"],
      "only `inline` is preserved, anything else becomes an attachment"
    );
  }
}
