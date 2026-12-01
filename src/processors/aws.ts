import { PutObjectCommandInput, S3, S3ClientConfig } from "@aws-sdk/client-s3";
import { SendRawEmailCommandInput, SES, SESClientConfig } from "@aws-sdk/client-ses";
import { SendMessageCommandInput, SQS, SQSClientConfig } from "@aws-sdk/client-sqs";
import * as fs from "fs";
import { SmtpSession } from "../server.js";
import { CloudProcessor, CloudProcessorConfig, CloudPubSubConfig, CloudStorageConfig } from "./cloud.js";

/**
 * Options given to the constructor of an AWS SDK v3 client
 *
 * Any option of the client configuration is accepted, the most common ones are listed.
 * Credentials and region are resolved by the SDK default chain (environment variables,
 * shared config files, container or instance role) when not set
 */
export interface AWSClientOptions {
  /**
   * AWS region of the service, e.g. `us-east-1`
   */
  region?: string;
  /**
   * URL of the service endpoint, to use instead of the default one of the region
   * (e.g. a local emulator or a VPC endpoint)
   */
  endpoint?: string;
  /**
   * Static credentials, the SDK default credential chain is used when not set
   */
  credentials?: {
    /**
     * AWS access key id
     */
    accessKeyId: string;
    /**
     * AWS secret access key
     */
    secretAccessKey: string;
    /**
     * Session token of temporary credentials
     */
    sessionToken?: string;
  };
  /**
   * Maximum number of attempts for a request, retries included
   */
  maxAttempts?: number;
  [key: string]: unknown;
}

/**
 * Extra parameters of the S3 PutObject call
 *
 * Any PutObject parameter is accepted, the most common ones are listed.
 * `Bucket`, `Key` and `Body` are always set by the processor
 *
 * See the AWS SDK documentation: https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/client/s3/command/PutObjectCommand/
 */
export interface S3PutObjectOptions {
  /**
   * Canned ACL of the object, e.g. `private` or `bucket-owner-full-control`
   */
  ACL?: string;
  /**
   * MIME type of the object
   */
  ContentType?: string;
  /**
   * Storage class of the object, e.g. `STANDARD_IA`
   */
  StorageClass?: string;
  /**
   * Server side encryption algorithm, e.g. `AES256` or `aws:kms`
   */
  ServerSideEncryption?: string;
  /**
   * KMS key to encrypt the object with when `ServerSideEncryption` is `aws:kms`
   */
  SSEKMSKeyId?: string;
  /**
   * User-defined metadata stored with the object
   */
  Metadata?: { [key: string]: string };
  /**
   * Tags of the object, URL query encoded, e.g. `key1=value1&key2=value2`
   */
  Tagging?: string;
  [key: string]: unknown;
}

/**
 * Extra parameters of the SQS SendMessage call
 *
 * Any SendMessage parameter is accepted, the most common ones are listed.
 * `QueueUrl` and `MessageBody` are always set by the processor
 *
 * See the AWS SDK documentation: https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/client/sqs/command/SendMessageCommand/
 */
export interface SQSSendMessageOptions {
  /**
   * Delay in seconds before the message becomes available, from 0 to 900
   */
  DelaySeconds?: number;
  /**
   * Message group of the message, required by FIFO queues
   */
  MessageGroupId?: string;
  /**
   * Deduplication id of the message, for FIFO queues without content-based deduplication
   */
  MessageDeduplicationId?: string;
  [key: string]: unknown;
}

/**
 * Extra parameters of the SES SendRawEmail call
 *
 * Any SendRawEmail parameter is accepted, the most common ones are listed.
 * `RawMessage` and `Destinations` are always set by the processor (the received email and
 * the recipients the flow accepted): they are ignored if defined here
 *
 * See the AWS SDK documentation: https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/client/ses/command/SendRawEmailCommand/
 */
export interface SESSendRawEmailOptions {
  /**
   * Sender address of the email, taken from the message when not set
   */
  Source?: string;
  /**
   * ARN of the identity allowed to send for the `Source` address, for sending authorization
   * (e.g. an identity owned by another account)
   */
  SourceArn?: string;
  /**
   * ARN of the identity allowed to send for the `From` header address, for sending authorization
   */
  FromArn?: string;
  /**
   * ARN of the identity allowed to send for the `Return-Path` address, for sending authorization
   */
  ReturnPathArn?: string;
  /**
   * Configuration set to use when sending the email
   */
  ConfigurationSetName?: string;
  /**
   * Tags applied to the email, for event publishing
   */
  Tags?: {
    /**
     * Name of the tag
     */
    Name: string;
    /**
     * Value of the tag
     */
    Value: string;
  }[];
  [key: string]: unknown;
}

/**
 * Amazon SQS destination
 */
export interface SQSPubSubConfig extends CloudPubSubConfig {
  /**
   * URL of the Amazon SQS queue to send the message to, e.g. `https://sqs.us-east-1.amazonaws.com/123456789012/my-queue`
   */
  topic: string;
}

/**
 * Configuration of the `aws` output: send the email with Amazon SES, store it in
 * Amazon S3 and/or send a CloudEvent to an Amazon SQS queue
 */
export interface AWSProcessorConfig extends CloudProcessorConfig {
  type: "aws";
  /**
   * Store the email, or a part of it, in an Amazon S3 bucket
   */
  storage?: CloudStorageConfig;
  /**
   * Send a CloudEvent describing the email to an Amazon SQS queue, after `storage` when both are set
   */
  pubsub?: SQSPubSubConfig;
  /**
   * Send the raw email with Amazon SES SendRawEmail to the envelope recipients (RCPT TO),
   * after `storage` and `pubsub`
   *
   * @default false
   */
  ses?: boolean;
  /**
   * Options of the S3 client used by `storage`
   *
   * See the AWS SDK documentation: https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/Package/-aws-sdk-client-s3/Interface/S3ClientConfig/
   */
  s3client?: AWSClientOptions;
  /**
   * Extra parameters of the S3 PutObject calls of `storage`, for every `storage.type`
   */
  putOptions?: S3PutObjectOptions;
  /**
   * Options of the SQS client used by `pubsub`
   *
   * See the AWS SDK documentation: https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/Package/-aws-sdk-client-sqs/Interface/SQSClientConfig/
   */
  sqsclient?: AWSClientOptions;
  /**
   * Extra parameters of the SQS SendMessage call of `pubsub`
   */
  sendMessageOptions?: SQSSendMessageOptions;
  /**
   * Options of the SES client used by `ses`, e.g. the `region` of the SES identity
   *
   * See the AWS SDK documentation: https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/Package/-aws-sdk-client-ses/Interface/SESClientConfig/
   */
  sesClient?: AWSClientOptions;
  /**
   * Extra parameters of the SES SendRawEmail call of `ses`
   */
  sendRawEmailOptions?: SESSendRawEmailOptions;
}

export class AWSProcessor<T extends AWSProcessorConfig = AWSProcessorConfig> extends CloudProcessor<T> {
  s3!: S3;
  sqs!: SQS;
  ses!: SES;

  /**
   * @override
   */
  async storeData(destination: string, content: string | Buffer): Promise<void> {
    await this.s3.putObject({
      ...(this.config.putOptions as Partial<PutObjectCommandInput>),
      Bucket: this.config.storage!.bucket,
      Key: destination,
      Body: content
    });
  }

  /**
   * @override
   */
  async storeFile(destination: string, sourceFile: string): Promise<void> {
    await this.s3.putObject({
      ...(this.config.putOptions as Partial<PutObjectCommandInput>),
      Bucket: this.config.storage!.bucket,
      Key: destination,
      Body: fs.createReadStream(sourceFile)
    });
  }

  /**
   * @override
   */
  async publishMessage(message: string): Promise<void> {
    await this.sqs.sendMessage({
      ...(this.config.sendMessageOptions as Partial<SendMessageCommandInput>),
      MessageBody: message,
      QueueUrl: this.config.pubsub!.topic
    });
  }

  type: string = "aws";

  /**
   * @override
   */
  init() {
    super.init();
    this.s3 = new S3((this.config.s3client || {}) as S3ClientConfig);
    this.sqs = new SQS((this.config.sqsclient || {}) as SQSClientConfig);
    this.ses = new SES((this.config.sesClient || {}) as SESClientConfig);
  }

  /**
   * Add SES management on top of normal storage and pubsub
   * @param session
   */
  async onMail(session: SmtpSession) {
    await super.onMail(session);
    if (this.config.ses) {
      const Destinations = session.envelope.rcptTo.map(a => a.address);
      // Options first: they cannot replace the email nor the recipients the flow accepted
      await this.ses.sendRawEmail({
        ...(this.config.sendRawEmailOptions as Partial<SendRawEmailCommandInput>),
        RawMessage: { Data: fs.readFileSync(session.emailPath!) },
        Destinations
      });
    }
  }
}
