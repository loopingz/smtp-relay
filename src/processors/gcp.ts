import { PubSub } from "@google-cloud/pubsub";
import { Storage } from "@google-cloud/storage";
import { CloudProcessor, CloudProcessorConfig, CloudPubSubConfig, CloudStorageConfig } from "./cloud.js";

/**
 * Google Cloud Pub/Sub destination
 */
export interface GCPPubSubConfig extends CloudPubSubConfig {
  /**
   * Name of the Google Cloud Pub/Sub topic to publish to
   */
  topic: string;
}

/**
 * Configuration of the `gcp` output: store the email in Google Cloud Storage and/or
 * publish a CloudEvent to Google Cloud Pub/Sub
 *
 * The clients use the Google Application Default Credentials and project
 */
export interface GCPProcessorConfig extends CloudProcessorConfig {
  type: "gcp";
  /**
   * Store the email, or a part of it, in a Google Cloud Storage bucket
   */
  storage?: CloudStorageConfig;
  /**
   * Publish a CloudEvent describing the email to a Google Cloud Pub/Sub topic, after `storage` when both are set
   */
  pubsub?: GCPPubSubConfig;
}

/**
 * This processor can store email within Google Storage or send a cloudevent to a topic
 */
export class GCPProcessor<T extends GCPProcessorConfig = GCPProcessorConfig> extends CloudProcessor<T> {
  async storeFile(destination: string, sourceFile: string): Promise<void> {
    await this.storage.bucket(this.config.storage!.bucket).upload(sourceFile, {
      destination
    });
  }

  async storeData(destination: string, data: string | Buffer): Promise<void> {
    return this.storage.bucket(this.config.storage!.bucket).file(destination).save(data);
  }

  async publishMessage(message: string): Promise<void> {
    await this.pubsub.topic(this.config.pubsub!.topic).publishMessage({ data: Buffer.from(message) });
  }

  type: string = "gcp";
  storage!: Storage;
  pubsub!: PubSub;

  /**
   * @override
   */
  init() {
    super.init();
    this.storage = new Storage();
    this.pubsub = new PubSub();
  }
}
