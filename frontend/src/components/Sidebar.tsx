export const PAGES = ["Dashboard", "New Test", "Test History", "Settings"] as const;
export type Page = (typeof PAGES)[number];

export default function Sidebar({ current, onSelect }: { current: string; onSelect: (p: Page) => void }) {
  return (
    <aside className="border-b border-line bg-panel p-4 md:min-h-screen md:w-56 md:shrink-0 md:border-b-0 md:border-r">
      <p className="mb-4 text-xl font-semibold">Qualix</p>
      <nav className="flex gap-1 overflow-x-auto md:flex-col">
        {PAGES.map((p) => (
          <button key={p} onClick={() => onSelect(p)} aria-current={current === p ? "page" : undefined}
            className={`whitespace-nowrap rounded-md px-3 py-2 text-left ${current === p ? "bg-violet/20 text-white" : "text-mute hover:text-white"}`}>{p}</button>
        ))}
      </nav>
    </aside>
  );
}
