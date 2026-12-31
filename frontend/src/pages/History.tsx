import { useState } from "react";
import { Panel, RunList } from "../components/ui";
import type { Run } from "../data";

export default function History({ runs, onOpen }: { runs: Run[]; onOpen: (id: string) => void }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const shown = runs.filter((r) => (status === "all" || r.status === status) && (r.url + r.objective).toLowerCase().includes(query.toLowerCase()));
  return (
    <Panel>
      <div className="mb-3 flex flex-col gap-3 sm:flex-row">
        <input className="field" aria-label="Search tests" placeholder="Search by URL or objective" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select className="field sm:w-40" aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}>
          {["all", "passed", "failed", "error", "running"].map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      <RunList runs={shown} onOpen={onOpen} />
    </Panel>
  );
}
