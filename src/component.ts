import { WorkerOutput } from "@webda/workout";
import { SmtpFlow } from "./flow.js";

/**
 * Define a component and its type
 */
export interface SmtpComponentConfig {
  /**
   * Name of the component, used in the logs and the output metrics,
   * defaults to `<type>_<position in the list>`
   */
  name?: string;
  /**
   * Type of the component
   */
  type: string;
}

export class SmtpComponent<T extends SmtpComponentConfig = SmtpComponentConfig> {
  name: string;

  constructor(
    public flow: SmtpFlow,
    public config: T,
    public logger: WorkerOutput
  ) {
    this.name = config.name ?? config.type;
    this.init();
  }

  init() {
    this.name ??= this.config.type;
  }
}
