const STORAGE_KEY = "@OS-TI:client-logs";
const MAX_LOGS = 100;
const FLUSH_INTERVAL = 30000;

export interface ClientLogEntry {
  timestamp: string;
  level: "error" | "warn" | "info";
  message: string;
  source?: string;
  stack?: string;
  url?: string;
  userId?: string;
}

let capturedError: { error: unknown; timestamp: number } | null = null;
const ERROR_TTL = 5000;

if (typeof addEventListener !== "undefined") {
  addEventListener("error", (event) => {
    capturedError = { error: event.error || event.message, timestamp: Date.now() };
    addLog({
      level: "error",
      message: event.message || "Runtime error",
      source: "window.onerror",
      stack: event.error?.stack,
    });
  });

  addEventListener("unhandledrejection", (event) => {
    const reason = event.reason;
    capturedError = { error: reason, timestamp: Date.now() };
    addLog({
      level: "error",
      message: reason?.message || "Unhandled rejection",
      source: "unhandledrejection",
      stack: reason?.stack,
    });
  });
}

export function consumeLastCapturedError(): unknown | null {
  if (capturedError && Date.now() - capturedError.timestamp < ERROR_TTL) {
    const err = capturedError.error;
    capturedError = null;
    return err;
  }
  capturedError = null;
  return null;
}

function getLogs(): ClientLogEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLogs(logs: ClientLogEntry[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(logs));
  } catch {
    // localStorage full — drop oldest half
    const half = Math.floor(logs.length / 2);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(logs.slice(half)));
  }
}

export function addLog(entry: Omit<ClientLogEntry, "timestamp">) {
  const logs = getLogs();
  logs.push({ ...entry, timestamp: new Date().toISOString() });
  if (logs.length > MAX_LOGS) logs.splice(0, logs.length - MAX_LOGS);
  saveLogs(logs);
}

export function getClientLogs(): ClientLogEntry[] {
  return getLogs();
}

export function clearClientLogs() {
  localStorage.removeItem(STORAGE_KEY);
}

// Periodically flush to backend
let flushTimer: ReturnType<typeof setInterval> | null = null;
export function startFlush(endpoint: string) {
  if (flushTimer) return;
  flushTimer = setInterval(async () => {
    const logs = getLogs();
    if (logs.length === 0) return;
    try {
      await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ logs }),
        keepalive: true,
      });
      clearClientLogs();
    } catch {
      // Silently fail — will retry next interval
    }
  }, FLUSH_INTERVAL);
}

export function stopFlush() {
  if (flushTimer) {
    clearInterval(flushTimer);
    flushTimer = null;
  }
}
