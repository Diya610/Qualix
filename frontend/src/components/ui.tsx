import type { ReactNode } from "react";
import type { Run, Status } from "../data";

export const Panel = ({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) => (
  <section className={`min-w-0 rounded-lg border border-line bg-panel p-5 ${className}`}>
    {title && <h2 className="mb-4 font-semibold">{title}</h2>}
    {children}
  </section>
);

const tone: Record<Status, string> = { passed: "text-pass bg-pass/10", failed: "text-fail bg-fail/10", running: "text-blue bg-blue/10", error: "text-amber-300 bg-amber-300/10" };
export const Badge = ({ status }: { status: Status }) => (
  <span className={`rounded px-2 py-0.5 text-sm capitalize ${tone[status]}`}>{status}</span>
);

export const RunList = ({ runs, onOpen }: { runs: Run[]; onOpen: (id: string) => void }) =>
  runs.length === 0 ? <p className="text-mute">No tests match. Try another filter or start a new test.</p> : (
    <ul className="divide-y divide-line">
      {runs.map((r) => (
        <li key={r.id}>
          <button onClick={() => onOpen(r.id)} className="flex w-full items-center gap-4 py-3 text-left hover:text-blue">
            <span className="min-w-0 flex-1"><span className="block truncate font-medium">{r.objective}</span><span className="block truncate text-sm text-mute">{r.url}, {r.started}</span></span>
            <Badge status={r.status} />
          </button>
        </li>
      ))}
    </ul>
  );

export const Placeholder = ({ label }: { label: string }) => (
  <div className="grid aspect-video place-items-center rounded-md border border-dashed border-line bg-base p-4 text-center text-sm text-mute">{label}</div>
);
