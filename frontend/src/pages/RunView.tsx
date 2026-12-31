import { Badge, Panel, Placeholder } from "../components/ui";
import type { Run } from "../data";

const STAGES = ["Observe", "Decide", "Execute"];

export default function RunView({ run }: { run: Run }) {
  const live = run.status === "running";
  const stage = [...run.logs].reverse().map((l) => STAGES.find((s) => l.includes(`[${s}]`))).find(Boolean);
  return (
    <>
      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0"><p className="font-medium">{run.objective}</p><p className="truncate text-sm text-mute">{run.url}</p></div>
          <Badge status={run.status} />
        </div>
        <ol className="mt-4 grid grid-cols-3 gap-2 text-center text-sm">
          {STAGES.map((s) => <li key={s} className={`border-t-2 pt-2 ${live && stage === s ? "border-violet text-white" : "border-line text-mute"}`}>{s}</li>)}
        </ol>
      </Panel>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Log">
          <div role="log" className="h-72 overflow-auto break-words rounded-md bg-base p-3 font-mono text-sm leading-6 text-mute">
            {run.logs.map((line, i) => <p key={i}>{line}</p>)}
          </div>
        </Panel>
        <Panel title="Browser preview"><Placeholder label="Preview and screenshots are not available yet" /></Panel>
      </div>
      {!live && (
        <Panel title="Report">
          <pre className="mb-3 whitespace-pre-wrap break-words font-sans">{run.report}</pre>
          <a className="btn inline-block" download={`qualix-${run.id}.txt`} href={`data:text/plain;charset=utf-8,${encodeURIComponent(run.report)}`}>Download report</a>
        </Panel>
      )}
    </>
  );
}
