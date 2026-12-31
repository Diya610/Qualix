import { useState } from "react";
import Sidebar, { type Page } from "./components/Sidebar";
import Dashboard from "./pages/Dashboard";
import NewTest from "./pages/NewTest";
import RunView from "./pages/RunView";
import History from "./pages/History";
import Settings from "./pages/Settings";
import { startTest, watchTest } from "./api";
import type { Run } from "./data";

export default function App() {
  const [view, setView] = useState<Page | "Test run">("Dashboard");
  const [runs, setRuns] = useState<Run[]>([]);
  const [openId, setOpenId] = useState("");

  const patch = (id: string, change: (r: Run) => Partial<Run>) =>
    setRuns((all) => all.map((r) => (r.id === id ? { ...r, ...change(r) } : r)));
  const open = (id: string) => { setOpenId(id); setView("Test run"); };

  const start = async (url: string, objective: string) => {
    const id = await startTest(url, objective);
    setRuns((all) => [{ id, url, objective, status: "running", started: new Date().toLocaleString(), logs: [], report: "" }, ...all]);
    open(id);
    watchTest(id, {
      reset: () => patch(id, () => ({ logs: [] })),
      log: (line) => patch(id, (r) => ({ logs: [...r.logs, line].slice(-500) })),
      end: (status, report) => patch(id, () => ({ status, report })),
    });
  };
  const run = runs.find((r) => r.id === openId);

  return (
    <div className="md:flex">
      <Sidebar current={view} onSelect={setView} />
      <main className="min-w-0 flex-1 space-y-4 p-4 md:p-8">
        <header><h1 className="text-2xl font-semibold">{view}</h1><p className="text-sm text-mute">History is kept until you reload the page.</p></header>
        {view === "Dashboard" && <Dashboard runs={runs} onOpen={open} onNew={() => setView("New Test")} />}
        {view === "New Test" && <NewTest onRun={start} busy={runs.some((r) => r.status === "running")} />}
        {view === "Test run" && run && <RunView run={run} />}
        {view === "Test History" && <History runs={runs} onOpen={open} />}
        {view === "Settings" && <Settings />}
      </main>
    </div>
  );
}
