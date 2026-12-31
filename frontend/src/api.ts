import type { Status } from "./data";

export async function startTest(url: string, objective: string): Promise<string> {
  const res = await fetch("/api/tests", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url, objective }) })
    .catch(() => null);
  const body = await res?.json().catch(() => null);
  if (!res?.ok || !body?.id) throw new Error(body?.error ?? "Cannot reach the Qualix API. Run npm run start:api in the project folder.");
  return body.id;
}

export function watchTest(id: string, on: { reset(): void; log(line: string): void; end(status: Status, report: string): void }) {
  const source = new EventSource(`/api/tests/${id}/events`);
  source.onopen = on.reset; // the server replays the log after a reconnect
  source.onmessage = (e) => {
    const data = JSON.parse(e.data);
    if (data.type === "log") return on.log(data.line);
    source.close();
    on.end(data.status, data.report);
  };
  source.onerror = () => {
    if (source.readyState === EventSource.CLOSED) on.end("error", "Lost the connection to this run.");
  };
}
