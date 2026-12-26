type ExtraContext = {
  kind?: string;
  componentStack?: string;
  filename?: string;
  lineno?: number;
  colno?: number;
  level?: string;
  message?: string;
  metadata?: Record<string, string | number | boolean | null>;
};

const SOURCE = "nushopa-market-rep";
const APP_VERSION = import.meta.env.VITE_APP_VERSION || "1.0.0";
const MAX_PER_MINUTE = 15;
const DEDUPE_WINDOW_MS = 60 * 1000;

let installed = false;
const lastSeen = new Map<string, number>();
const sentTimes: number[] = [];

function getBaseUrl(): string | null {
  const base = import.meta.env.VITE_BASE_URL;
  if (!base) return null;
  return base.endsWith("/") ? base : `${base}/`;
}

function getDeviceId(): string | null {
  try {
    const key = "nushopa_device_id";
    let id = window.localStorage.getItem(key);
    if (!id) {
      id =
        (window.crypto &&
          window.crypto.randomUUID &&
          window.crypto.randomUUID()) ||
        `web-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      window.localStorage.setItem(key, id);
    }
    return id;
  } catch {
    return null;
  }
}

function shouldSend(fingerprint: string): boolean {
  const now = Date.now();
  while (sentTimes.length && now - sentTimes[0] > 60 * 1000) sentTimes.shift();
  if (sentTimes.length >= MAX_PER_MINUTE) return false;
  const last = lastSeen.get(fingerprint);
  if (last && now - last < DEDUPE_WINDOW_MS) return false;
  lastSeen.set(fingerprint, now);
  if (lastSeen.size > 100) {
    for (const [key, time] of lastSeen) {
      if (now - time > DEDUPE_WINDOW_MS) lastSeen.delete(key);
    }
  }
  sentTimes.push(now);
  return true;
}

function buildPayload(error: unknown, extra: ExtraContext = {}) {
  const err = error instanceof Error ? error : null;
  const message =
    err?.message ||
    (typeof error === "string" && error.trim() ? error : extra.message) ||
    "Unknown error";
  const stack = err?.stack || extra.componentStack || null;
  return {
    source: SOURCE,
    platform: "web",
    level: extra.level || "error",
    message: String(message).slice(0, 2000),
    stack: stack ? String(stack).slice(0, 8000) : null,
    route:
      typeof window !== "undefined"
        ? `${window.location.pathname}${window.location.hash}`.slice(0, 300)
        : null,
    appVersion: APP_VERSION,
    deviceId: getDeviceId(),
    occurredAt: new Date().toISOString(),
    metadata: {
      kind: extra.kind || "error",
      filename: extra.filename || null,
      lineno: extra.lineno ?? null,
      colno: extra.colno ?? null,
      online: typeof navigator !== "undefined" ? navigator.onLine : null,
      ...(extra.metadata || {}),
    },
  };
}

export function reportError(error: unknown, extra: ExtraContext = {}): void {
  try {
    if (import.meta.env.MODE === "test") return;
    const base = getBaseUrl();
    if (!base) return;
    const payload = buildPayload(error, extra);
    const fingerprint = `${payload.message}|${(payload.stack || "").split("\n")[0]}`;
    if (!shouldSend(fingerprint)) return;
    void fetch(`${base}support/errors`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      keepalive: true,
      body: JSON.stringify({ errors: [payload] }),
    }).catch(() => {});
  } catch {
    // Error reporting must never break the app.
  }
}

export function reportErrorBoundary(
  error: unknown,
  info?: { componentStack?: string | null },
): void {
  reportError(error, {
    kind: "react_error_boundary",
    level: "fatal",
    componentStack: info?.componentStack ?? undefined,
  });
}

export function installErrorReporter(): void {
  if (installed || typeof window === "undefined") return;
  if (import.meta.env.MODE === "test") return;
  installed = true;

  window.addEventListener("error", (event: ErrorEvent) => {
    if (!event.error && !event.message) return;
    reportError(event.error || event.message, {
      kind: "window_error",
      filename: event.filename,
      lineno: event.lineno,
      colno: event.colno,
    });
  });

  window.addEventListener(
    "unhandledrejection",
    (event: PromiseRejectionEvent) => {
      reportError(event.reason, { kind: "unhandled_rejection" });
    },
  );
}
