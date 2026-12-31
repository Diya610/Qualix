import { Panel } from "../components/ui";

export default function Settings() {
  return (
    <Panel className="max-w-2xl">
      <p>The agent reads its settings from <code>.env.local</code> in the project folder:</p>
      <p className="mt-2 font-mono text-sm text-mute">LLM, LLM_MODEL, HEADLESS, QUALIX_READONLY</p>
      <p className="mt-2 text-mute">Restart the API after changing them. API keys are never sent to this page.</p>
    </Panel>
  );
}
