// The routing of the home page demo. The matching mirrors the whitelist filter (src/filters/whitelist.ts):
// a plain entry is compared with the whole address ignoring case (check(), line 99), a `regexp:` entry is
// anchored with ^ and $ and is case-sensitive (getRegExp(), lines 66-86).

export type DemoFlow = { name: string; to: string[]; outputs: string[] };
export type RouteResult = { refused: string[]; flows: { name: string; recipients: string[]; outputs: string[] }[] };

export const DEMO_FLOWS: DemoFlow[] = [
  { name: "support", to: ["support@mydomain.com"], outputs: ["SQS support"] },
  { name: "billing", to: ["billing@mydomain.com"], outputs: ["SQS billing"] },
  { name: "archive", to: ["regexp:.*@mydomain.com"], outputs: ["S3 archive"] }
];

export const DEMO_RECIPIENTS = ["support@mydomain.com", "billing@mydomain.com", "alice@mydomain.com", "someone@elsewhere.org"];

function matches(entry: string, address: string): boolean {
  if (!entry.startsWith("regexp:")) return entry.toLowerCase() === address.toLowerCase();
  let pattern = entry.substring(7);
  if (!pattern.startsWith("^")) pattern = "^" + pattern;
  if (!pattern.endsWith("$")) pattern += "$";
  return new RegExp(pattern).test(address);
}

export function route(recipients: string[], flows: DemoFlow[]): RouteResult {
  const refused: string[] = [];
  const accepted = new Map<string, string[]>();
  for (const recipient of recipients) {
    let taken = false;
    for (const flow of flows) {
      if (flow.to.some(entry => matches(entry, recipient))) {
        taken = true;
        accepted.set(flow.name, [...(accepted.get(flow.name) ?? []), recipient]);
      }
    }
    if (!taken) refused.push(recipient);
  }
  return {
    refused,
    flows: flows
      .filter(flow => accepted.has(flow.name))
      .map(flow => ({ name: flow.name, recipients: accepted.get(flow.name)!, outputs: flow.outputs }))
  };
}
