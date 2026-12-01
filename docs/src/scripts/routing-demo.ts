// Routing demo: toggling recipients re-routes the email through the three flows. The page is complete without it
// (the static markup shows support@ selected); the script enables the buttons and keeps the markup in step.
import { trackEvent } from "../lib/analytics";
import { DEMO_FLOWS, route } from "../lib/routing";

const FLOW_BADGES = { accepted: "takes the email", idle: "not for this email" } as const;

function el(tag: string, text: string, className?: string): HTMLElement {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function list(names: string[]): string {
  if (names.length < 2) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

// Called after a visitor changed the selection. Only the count is sent: no addresses in analytics.
function onSelectionChange(recipients: string[]): void {
  trackEvent("routing_demo", { recipients: String(recipients.length) });
}

export function initRoutingDemo(root: HTMLElement): void {
  const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-recipient]"));
  const summary = root.querySelector<HTMLElement>("[data-routing-summary]");
  if (!buttons.length) return;

  const selected = () => buttons.filter(b => b.getAttribute("aria-pressed") === "true").map(b => b.dataset.recipient!);

  const render = () => {
    const recipients = selected();
    const result = route(recipients, DEMO_FLOWS);
    const taken = new Set(result.flows.map(f => f.name));
    for (const button of buttons) {
      const accepted = recipients.includes(button.dataset.recipient!) && !result.refused.includes(button.dataset.recipient!);
      button.dataset.state = accepted ? "accepted" : "idle";
    }
    for (const row of root.querySelectorAll<HTMLElement>("[data-flow]")) {
      const state = taken.has(row.dataset.flow!) ? "accepted" : "idle";
      row.dataset.state = state;
      row.querySelector<HTMLElement>(".flow-badge")!.textContent = FLOW_BADGES[state];
      for (const output of row.querySelectorAll<HTMLElement>("[data-output]")) output.dataset.state = state;
    }
    if (!summary) return;
    summary.replaceChildren();
    if (!recipients.length) {
      summary.append("Pick a recipient to see where the email goes.");
      return;
    }
    if (result.flows.length) {
      summary.append(el("strong", "250", "is-accepted"), ` at RCPT TO, taken by `);
      result.flows.forEach((flow, i) => {
        if (i) summary.append(i === result.flows.length - 1 ? " and " : ", ");
        summary.append(el("strong", flow.name));
      });
      summary.append(".");
    }
    if (result.refused.length) {
      const line = el("span", "", "routing-refused");
      if (result.flows.length) summary.append(" ");
      for (const address of result.refused) line.append(el("code", address), " ");
      line.append(el("strong", "550", "is-refused"), ` refused at RCPT TO.`);
      summary.append(line);
    }
  };

  for (const button of buttons) {
    button.disabled = false;
    button.addEventListener("click", () => {
      button.setAttribute("aria-pressed", button.getAttribute("aria-pressed") === "true" ? "false" : "true");
      render();
      onSelectionChange(selected());
    });
  }
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) root.classList.add("js-motion");
  render();
}
