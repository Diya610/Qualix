export type Status = "running" | "passed" | "failed" | "error";
export type Run = { id: string; url: string; objective: string; status: Status; started: string; logs: string[]; report: string };
