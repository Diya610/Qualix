// Runs one agent test in its own process, so no browser or capture state leaks between runs.
import { runAgent } from "./index.js";

const send = (message: object) => process.send?.(message, undefined, undefined, () => process.exit(0));

runAgent(process.env.OBJECTIVE ?? "")
    .then(outcome => send(outcome))
    .catch(error => send({ error: String(error?.message ?? error) }));
