import { useState, type FormEvent } from "react";
import { Panel } from "../components/ui";

export default function NewTest({ onRun, busy }: { onRun: (url: string, objective: string) => Promise<void>; busy: boolean }) {
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [url, setUrl] = useState("https://example.com");
  const [objective, setObjective] = useState("");
  const submit = (e: FormEvent) => { e.preventDefault(); if (!objective.trim()) return;
    setError(""); setSending(true);
    onRun(url, objective.trim()).catch((err: Error) => { setError(err.message); setSending(false); });
  };
  return (
    <Panel className="max-w-2xl">
      <form onSubmit={submit} className="space-y-4">
        <label className="block">Website URL
          <input className="field mt-1" type="url" required value={url} onChange={(e) => setUrl(e.target.value)} />
        </label>
        <label className="block">Testing objective
          <textarea className="field mt-1" rows={5} required maxLength={1000} value={objective} onChange={(e) => setObjective(e.target.value)} placeholder="Check that the checkout form rejects an empty email" />
        </label>
        <button className="btn disabled:opacity-50" disabled={!objective.trim() || busy || sending}>Run test</button>
        {busy && <p className="text-mute">A test is running. Wait for it to finish.</p>}
        {error && <p role="alert" className="text-fail">{error}</p>}
      </form>
    </Panel>
  );
}
