import { suite, test } from "@testdeck/mocha";
import { WorkerOutput } from "@webda/workout";
import * as assert from "assert";
import * as fs from "fs";
import * as sinon from "sinon";
import { SmtpSession } from "../server.js";
import { getFakeSession } from "../server.spec.js";
import { AWSProcessor } from "./aws.js";

@suite
class AWSProcessorTest {
  @test
  async cov() {
    // @ts-ignore
    assert.throws(() => new AWSProcessor(undefined, { storage: {} }), /Need to specify a bucket for CloudStorage/);
    // @ts-ignore
    assert.throws(() => new AWSProcessor(undefined, { pubsub: {} }), /Need to specify a topic for PubSub/);
    assert.throws(
      // @ts-ignore
      () => new AWSProcessor(undefined, { storage: { bucket: "Test" } }),
      /Need to specify a path for CloudStorage/
    );
  }

  @test
  async pubsub() {
    let aws = new AWSProcessor(undefined as any, { type: "aws", pubsub: { topic: "test" } }, new WorkerOutput());
    let session: SmtpSession = getFakeSession();
    let evt;
    sinon.stub(aws.sqs, "sendMessage").callsFake((data: any) => {
      evt = data;
    });
    await aws.onMail(session);
    assert.notStrictEqual(evt, undefined);
  }

  @test
  async storage() {
    let aws: AWSProcessor = new AWSProcessor(
      undefined as any,
      {
        type: "aws",
        storage: { bucket: "test", path: "${id}.eml" }
      },
      new WorkerOutput()
    );
    let session: SmtpSession = getFakeSession();
    let cmd: any;
    // Test raw
    sinon.stub(aws.s3, "putObject").callsFake((arg: any) => {
      cmd = arg;
    });
    session.emailPath = "./src/index.ts";
    await aws.onMail(session);
    assert.deepStrictEqual(cmd.Bucket, "test");
    assert.deepStrictEqual(cmd.Key, "1234.eml");

    cmd = undefined;
    session.email!.html = "Coucou";
    aws.config.storage!.type = "html";
    // No text to save
    await aws.onMail(session);
    assert.deepStrictEqual(cmd.Bucket, "test");
    assert.deepStrictEqual(cmd.Key, "1234.eml");
    assert.deepStrictEqual(cmd.Body, "Coucou");
  }

  @test
  async ses() {
    let aws: AWSProcessor = new AWSProcessor(
      undefined as any,
      {
        type: "aws",
        ses: true
      },
      new WorkerOutput()
    );
    let session: SmtpSession = getFakeSession();
    let cmd: any;
    // Test raw
    sinon.stub(aws.ses, "sendRawEmail").callsFake((arg: any) => {
      cmd = arg;
    });
    session.emailPath = "./src/index.ts";
    await aws.onMail(session);
    assert.deepStrictEqual(cmd.RawMessage.Data.toString(), fs.readFileSync("./src/index.ts").toString());
  }

  @test
  async sesKeepsTheFlowRecipients() {
    const aws: AWSProcessor = new AWSProcessor(
      undefined as any,
      {
        type: "aws",
        ses: true,
        sendRawEmailOptions: {
          SourceArn: "arn:aws:ses:us-east-1:111111111111:identity/example.com",
          // Options cannot redirect the email nor replace its content
          Destinations: ["attacker@test.com"],
          RawMessage: { Data: Buffer.from("forged") }
        }
      },
      new WorkerOutput()
    );
    let cmd: any;
    sinon.stub(aws.ses, "sendRawEmail").callsFake((arg: any) => {
      cmd = arg;
    });
    const session: SmtpSession = getFakeSession();
    session.envelope.rcptTo = [{ address: "allowed@test.com", args: false }];
    session.emailPath = "./src/index.ts";
    await aws.onMail(session);
    assert.deepStrictEqual(cmd.Destinations, ["allowed@test.com"]);
    assert.strictEqual(cmd.RawMessage.Data.toString(), fs.readFileSync("./src/index.ts").toString());
    assert.strictEqual(cmd.SourceArn, "arn:aws:ses:us-east-1:111111111111:identity/example.com");
  }

  @test
  async putOptionsApplyToEveryUpload() {
    const aws: AWSProcessor = new AWSProcessor(
      undefined as any,
      {
        type: "aws",
        storage: { bucket: "test", path: "${id}.eml" },
        putOptions: { StorageClass: "STANDARD_IA", Bucket: "other", Key: "other.eml" }
      },
      new WorkerOutput()
    );
    const cmds: any[] = [];
    sinon.stub(aws.s3, "putObject").callsFake((arg: any) => {
      cmds.push(arg);
    });
    const session: SmtpSession = getFakeSession();
    session.emailPath = "./src/index.ts";
    session.email!.text = "Coucou";
    for (const type of ["raw", "text"] as const) {
      aws.config.storage!.type = type;
      await aws.onMail(session);
    }
    assert.strictEqual(cmds.length, 2);
    for (const cmd of cmds) {
      assert.strictEqual(cmd.StorageClass, "STANDARD_IA");
      // The processor keeps the destination
      assert.strictEqual(cmd.Bucket, "test");
      assert.strictEqual(cmd.Key, "1234.eml");
    }
  }
}
