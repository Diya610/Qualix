
import type { Status } from "./data";

const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

export async function startTest(url: string, objective: string): Promise<string> {
  const token =
    sessionStorage.getItem("qualix-token") ||
    window.prompt("Enter Qualix demo access code") ||
    "";

  if (!token) throw new Error("Access code is required.");

  const res = await fetch(`${API_URL}/api/tests`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Access-Token": token,
    },
    body: JSON.stringify({ url, objective }),
  }).catch(() => null);

  if (res?.ok) sessionStorage.setItem("qualix-token", token);

  if (res?.status === 401) {
    sessionStorage.removeItem("qualix-token");
    throw new Error("Incorrect access code. Please try again.");
  }

  const body = await res?.json().catch(() => null);

  if (!res?.ok || !body?.id) {
    throw new Error(body?.error ?? "Cannot reach the Qualix API.");
  }

  return body.id;
}

export function watchTest(
  id: string,
  on: {
    reset(): void;
    log(line: string): void;
    end(status: Status, report: string): void;
  }
) {
  const source = new EventSource(`${API_URL}/api/tests/${id}/events`);

  source.onopen = on.reset;

  source.onmessage = (e) => {
    const data = JSON.parse(e.data);

    if (data.type === "log") return on.log(data.line);

    source.close();
    on.end(data.status, data.report);
  };

  source.onerror = () => {
    if (source.readyState === EventSource.CLOSED) {
      on.end("error", "Lost the connection to this run.");
    }
  };
}
