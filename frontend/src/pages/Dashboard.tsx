import { Panel, RunList } from "../components/ui";
import type { Run } from "../data";

export default function Dashboard({ runs, onOpen, onNew }: { runs: Run[]; onOpen: (id: string) => void; onNew: () => void }) {
  const count = (s: string) => runs.filter((r) => r.status === s).length;
  const cards = [["Total tests", runs.length, "text-white"], ["Passed", count("passed"), "text-pass"], ["Failed", count("failed"), "text-fail"], ["Running", count("running"), "text-blue"]] as const;
  return (
    <>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map(([label, n, color]) => (
          <Panel key={label}><p className="text-mute">{label}</p><p className={`text-3xl font-semibold ${color}`}>{n}</p></Panel>
        ))}
      </div>
      <Panel title="Recent tests"><RunList runs={runs.slice(0, 5)} onOpen={onOpen} /></Panel>
      <button className="btn" onClick={onNew}>New test</button>
    </>
  );
}
