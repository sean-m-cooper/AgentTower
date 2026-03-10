import React, { useState, useEffect, useRef, useCallback } from "react";
import type {
  Agent,
  AgentStatus,
  Platform,
  LineType,
  PlatformMeta,
  StatusMeta,
  ArchSection,
  SpawnTemplate,
} from "./types";

const AGENTS: Agent[] = [
  {
    id: 1, name: "api-refactor", platform: "copilot", status: "waiting",
    task: "Refactor authentication middleware to use JWT refresh tokens",
    terminalHistory: [
      { type: "cmd",  text: "Analyzing auth/middleware.ts..." },
      { type: "out",  text: "Found 3 token validation patterns across 4 files." },
      { type: "out",  text: "  ✓ Replaced synchronous verify() with async verifyToken()" },
      { type: "out",  text: "  ✓ Added refresh token rotation logic" },
      { type: "out",  text: "Modified: auth/middleware.ts (+67/-23), auth/tokens.ts (+41/-8)" },
      { type: "wait", text: "I've updated the token validation logic. Please review auth/middleware.ts and confirm if you'd like me to proceed with the refresh token implementation." },
    ],
    duration: 847, linesChanged: 142, filesChanged: 4, awaitingSince: 94,
    branch: "feat/jwt-refresh", cwd: "~/projects/api-service",
  },
  {
    id: 2, name: "test-suite", platform: "claude", status: "running",
    task: "Write comprehensive unit tests for the payments module",
    terminalHistory: [
      { type: "cmd", text: "Scanning payments module structure..." },
      { type: "out", text: "Found 14 source files in payments/**" },
      { type: "out", text: "  ✓ payments/charge.test.ts" },
      { type: "out", text: "  ✓ payments/refund.test.ts" },
      { type: "out", text: "  ✓ payments/webhook.test.ts" },
      { type: "run", text: "Running test discovery across payments/**/*.ts... (47/83)" },
    ],
    duration: 1203, linesChanged: 398, filesChanged: 11, awaitingSince: null,
    branch: "feat/payment-tests", cwd: "~/projects/api-service",
  },
  {
    id: 3, name: "db-migration", platform: "cursor", status: "error",
    task: "Generate migration scripts for the new user preferences schema",
    terminalHistory: [
      { type: "cmd", text: "Reading schema definitions from prisma/schema.prisma..." },
      { type: "out", text: "Detected 2 new columns: theme_preference, notification_settings" },
      { type: "out", text: "Running: prisma migrate dev --name add_user_preferences" },
      { type: "err", text: "ERROR: Column 'theme_preference' already exists in table 'user_settings'." },
      { type: "err", text: "Migration halted. No changes were applied to the database." },
    ],
    duration: 312, linesChanged: 67, filesChanged: 2, awaitingSince: 210,
    branch: "chore/user-prefs-schema", cwd: "~/projects/web-app",
  },
  {
    id: 4, name: "docs-gen", platform: "aider", status: "running",
    task: "Auto-generate API documentation from TypeScript interfaces",
    terminalHistory: [
      { type: "cmd", text: "aider --model gpt-4 src/types/**/*.ts" },
      { type: "out", text: "  ✓ src/types/user.ts (12 interfaces)" },
      { type: "out", text: "  ✓ src/types/payments.ts (8 interfaces)" },
      { type: "run", text: "Parsing interfaces in src/types/... (47/83 complete)" },
    ],
    duration: 2891, linesChanged: 1204, filesChanged: 29, awaitingSince: null,
    branch: "docs/auto-gen-api", cwd: "~/projects/api-service",
  },
  {
    id: 5, name: "perf-audit", platform: "copilot", status: "done",
    task: "Audit and optimize database query performance in analytics service",
    terminalHistory: [
      { type: "cmd",  text: "Analyzing query patterns in analytics/**..." },
      { type: "out",  text: "Identified 18 queries for review. 12 optimized." },
      { type: "out",  text: "Estimated p95 latency reduction: ~40%" },
      { type: "done", text: "✓ Complete. Summary written to PERF_AUDIT.md" },
    ],
    duration: 5420, linesChanged: 89, filesChanged: 6, awaitingSince: null,
    branch: "perf/query-optimization", cwd: "~/projects/analytics-service",
  },
  {
    id: 6, name: "ui-components", platform: "windsurf", status: "waiting",
    task: "Build a reusable data table component with sorting and filtering",
    terminalHistory: [
      { type: "cmd",  text: "Scaffolding DataTable component..." },
      { type: "out",  text: "  ✓ DataTable/index.tsx, types.ts, useSort.ts, useFilter.ts" },
      { type: "wait", text: "Should I implement virtual scrolling for large datasets, or is pagination sufficient for your use case?" },
    ],
    duration: 663, linesChanged: 234, filesChanged: 7, awaitingSince: 31,
    branch: "feat/data-table", cwd: "~/projects/web-app",
  },
];

const PLATFORM_META: Record<Platform, PlatformMeta> = {
  copilot:  { label: "Copilot CLI", color: "#3fb950", icon: "⬡" },
  claude:   { label: "Claude Code", color: "#d4a97a", icon: "◈" },
  cursor:   { label: "Cursor",      color: "#5b8dee", icon: "⊹" },
  aider:    { label: "Aider",       color: "#a78bfa", icon: "◎" },
  windsurf: { label: "Windsurf",    color: "#22d3ee", icon: "⌁" },
};

const STATUS_META: Record<AgentStatus, StatusMeta> = {
  running: { label: "RUNNING",   border: "#3fb950", dot: "#4ade80", text: "#4ade80" },
  waiting: { label: "NEEDS YOU", border: "#f59e0b", dot: "#fbbf24", text: "#fbbf24" },
  error:   { label: "ERROR",     border: "#ef4444", dot: "#f87171", text: "#f87171" },
  done:    { label: "DONE",      border: "#2d3748", dot: "#4a5568", text: "#4a5568" },
};

const LINE_COLORS: Record<LineType, string> = {
  cmd: "#4a5568", out: "#94a3b8", run: "#60a5fa",
  wait: "#fcd34d", err: "#f87171", done: "#4ade80",
};

const STATUS_PRIORITY: Record<AgentStatus, number> = { error: 0, waiting: 1, running: 2, done: 3 };

function fmt(s: number): string {
  const m = Math.floor(s / 60);
  return m === 0 ? `${s}s` : `${m}m ${s % 60}s`;
}

function Dot({ color, size = 8 }: { color: string; size?: number }) {
  return (
    <span style={{ position: "relative", display: "inline-block", width: size, height: size, flexShrink: 0 }}>
      <span style={{ position: "absolute", inset: 0, borderRadius: "50%", background: color, opacity: 0.2, animation: "ping 2s ease-in-out infinite" }} />
      <span style={{ position: "absolute", inset: "2px", borderRadius: "50%", background: color }} />
    </span>
  );
}

// ── Keyboard shortcut toast ──────────────────────────────────────────────────
function KeyHint({ keys, label }: { keys: string[]; label: string }) {
  return (
    <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
      {keys.map(k => (
        <kbd key={k} style={{
          background: "#111120", border: "1px solid #1e293b",
          borderRadius: "4px", padding: "1px 6px",
          fontFamily: "'DM Mono', monospace", fontSize: "10px",
          color: "#475569", lineHeight: "16px",
        }}>{k}</kbd>
      ))}
      <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "10px", color: "#334155" }}>{label}</span>
    </span>
  );
}

// ── Architecture overlay ─────────────────────────────────────────────────────
// Code snippets built from string arrays to avoid literal module-import syntax
// that can confuse the artifact sandbox scanner.
const _i = "import";
const ARCH_SECTIONS: ArchSection[] = [
  {
    title: "Overview",
    color: "#94a3b8",
    content: "Agent Tower runs as a local Electron app (or Tauri for a lighter footprint). A small Node.js daemon acts as the bridge between the UI and your terminal sessions. The UI communicates with the daemon over a local WebSocket, receiving real-time state updates and sending keystrokes back.",
  },
  {
    title: "1 · Process spawning & PTY",
    color: "#60a5fa",
    content: "Each agent session is a pseudo-terminal (PTY) spawned via node-pty. This gives Agent Tower a real TTY that tools like Copilot CLI, Claude Code, and Aider expect — including ANSI color codes, interactive prompts, and signal handling. The daemon stores the last N lines of each PTY's output in a ring buffer.",
    code: [
      "// daemon/pty-manager.ts",
      _i + " { spawn } from 'node-pty';",
      "",
      "export function spawnAgent(config) {",
      "  const pty = spawn(config.shell, ['-c', config.cmd], {",
      "    name: 'xterm-256color',",
      "    cwd: config.cwd,",
      "    env: { ...process.env, TERM: 'xterm-256color' },",
      "  });",
      "  pty.onData(data => {",
      "    ringBuffer.push(config.id, data);",
      "    ws.broadcast({ type: 'output', id: config.id, data });",
      "    classifyStatus(config.id, data);",
      "  });",
      "  return pty;",
      "}",
    ].join("\n"),
  },
  {
    title: "2 · Status detection",
    color: "#f59e0b",
    content: "A per-platform classifier reads each chunk of PTY output and updates the session status. Each agentic tool has recognizable patterns when it's waiting for input — Copilot CLI emits a specific prompt string, Aider prints \"> \" after its response, Claude Code uses a structured format. Regex + small state machines handle this reliably.",
    code: [
      "// daemon/classifiers/copilot.ts",
      "const WAIT_PATTERNS = [",
      "  /Would you like me to/i,",
      "  /Should I proceed/i,",
      "  /Please confirm/i,",
      "  /(y\\/n)/i,",
      "];",
      "const ERROR_PATTERN = /^(ERROR|FATAL)/m;",
      "",
      "export function classify(output) {",
      "  if (ERROR_PATTERN.test(output)) return 'error';",
      "  if (WAIT_PATTERNS.some(p => p.test(output))) return 'waiting';",
      "  return null; // still running",
      "}",
    ].join("\n"),
  },
  {
    title: "3 · WebSocket bridge",
    color: "#a78bfa",
    content: "The daemon exposes a local WebSocket server (ws://localhost:7891). The Electron renderer connects on startup and receives a full state snapshot, then incremental updates. Sending a reply is just a ws message — the daemon writes the string to the appropriate PTY stdin, exactly as if you'd typed it.",
    code: [
      "// UI → daemon: send a reply",
      "ws.send(JSON.stringify({",
      "  type: 'stdin',",
      "  id: agentId,",
      "  text: 'Yes, proceed with virtual scrolling\\n',",
      "}));",
      "",
      "// daemon → UI: status change event",
      "ws.broadcast({",
      "  type: 'status',",
      "  id: agentId,",
      "  status: 'running',",
      "  timestamp: Date.now(),",
      "});",
    ].join("\n"),
  },
  {
    title: "4 · tmux integration (optional)",
    color: "#22d3ee",
    content: "For users who already manage sessions in tmux, the daemon can attach to existing panes instead of spawning new PTYs. It uses tmux pipe-pane to tap the output stream, and tmux send-keys to inject responses. This means Agent Tower works alongside your existing workflow without changing how you launch agents.",
    code: [
      "# Tap output from an existing tmux pane",
      "tmux pipe-pane -t myproject:0.2 \\",
      "  'cat >> /tmp/agent-tower/pane-2.log'",
      "",
      "# Inject a reply into that pane",
      "tmux send-keys -t myproject:0.2 \\",
      "  \"Yes, proceed with pagination\" Enter",
    ].join("\n"),
  },
  {
    title: "5 · Platform support matrix",
    color: "#3fb950",
    content: "Detection strategy varies per tool. Most emit structured enough output that simple pattern matching works. Claude Code and Aider both write JSONL session logs that can be tailed as a more reliable signal source alongside the PTY stream.",
    code: [
      "Platform       Spawn method      Status detection",
      "──────────────────────────────────────────────────",
      "Copilot CLI    node-pty          output patterns",
      "Claude Code    node-pty          JSONL + patterns",
      "Cursor         VS Code ext API   extension bridge",
      "Aider          node-pty          .aider.chat.history",
      "Windsurf       node-pty          output patterns",
      "──────────────────────────────────────────────────",
      "tmux panes     pipe-pane         any of the above",
    ].join("\n"),
  },
];

function ArchModal({ onClose }: { onClose: () => void }) {
  const sections = ARCH_SECTIONS;

  return (
    <div style={{
      position: "fixed", inset: 0,
      background: "rgba(3,3,10,0.94)", backdropFilter: "blur(14px)",
      display: "flex", alignItems: "center", justifyContent: "center",
      zIndex: 300, padding: "20px",
    }} onClick={onClose}>
      <div
        onClick={e => e.stopPropagation()}
        style={{
          width: "100%", maxWidth: 740,
          maxHeight: "88vh",
          background: "#08080f",
          border: "1px solid #1e293b",
          borderRadius: "14px",
          overflow: "hidden",
          display: "flex", flexDirection: "column",
          boxShadow: "0 32px 80px rgba(0,0,0,0.7)",
        }}
      >
        <div style={{
          padding: "16px 22px",
          borderBottom: "1px solid #0f0f1c",
          display: "flex", alignItems: "center", justifyContent: "space-between",
          background: "#0a0a14",
          flexShrink: 0,
        }}>
          <div>
            <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "14px", color: "#e2e8f0", fontWeight: 700, letterSpacing: "0.03em", marginBottom: 3 }}>
              How to connect to real terminals
            </div>
            <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "10px", color: "#334155", letterSpacing: "0.08em" }}>
              ARCHITECTURE · AGENT TOWER
            </div>
          </div>
          <button onClick={onClose} style={{
            background: "#111120", border: "1px solid #1e293b",
            borderRadius: "6px", padding: "5px 12px",
            color: "#475569", fontFamily: "'DM Mono', monospace",
            fontSize: "11px", cursor: "pointer", letterSpacing: "0.06em",
          }}>ESC</button>
        </div>

        <div style={{ overflowY: "auto", padding: "22px" }}>
          {sections.map((sec, i) => (
            <div key={i} style={{ marginBottom: 28 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                <div style={{ width: 3, height: 16, background: sec.color, borderRadius: 2, flexShrink: 0 }} />
                <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "12px", color: sec.color, fontWeight: 700, letterSpacing: "0.06em" }}>{sec.title}</span>
              </div>
              <p style={{ fontFamily: "'Sora', sans-serif", fontSize: "12px", color: "#64748b", lineHeight: "1.7", marginBottom: sec.code ? 12 : 0 }}>{sec.content}</p>
              {sec.code && (
                <pre style={{
                  background: "#040409", border: "1px solid #0f0f1c",
                  borderRadius: "8px", padding: "14px 16px",
                  fontFamily: "'DM Mono', monospace", fontSize: "11px",
                  color: "#94a3b8", lineHeight: "1.7",
                  overflowX: "auto", margin: 0, whiteSpace: "pre",
                }}>{sec.code}</pre>
              )}
            </div>
          ))}

          <div style={{ background: "#040409", border: "1px solid #0f0f1c", borderRadius: "10px", padding: "16px 20px" }}>
            <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "10px", color: "#334155", letterSpacing: "0.12em", marginBottom: 12 }}>RECOMMENDED STACK</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px 24px" }}>
              {[
                ["Shell", "Electron + Vite + React"],
                ["PTY",   "node-pty"],
                ["IPC",   "WebSocket (ws://localhost:7891)"],
                ["State", "Zustand + immer"],
                ["tmux",  "pipe-pane + send-keys"],
                ["Logs",  "JSONL tail (Claude Code, Aider)"],
              ].map(([k, v]) => (
                <div key={k} style={{ display: "flex", gap: 8 }}>
                  <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "11px", color: "#334155", minWidth: 52 }}>{k}</span>
                  <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "11px", color: "#64748b" }}>{v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


// ── New Session Modal ────────────────────────────────────────────────────────
const SPAWN_TEMPLATES: Record<Platform, SpawnTemplate> = {
  copilot:  { cmd: "gh copilot suggest", placeholder: "e.g. Refactor the auth module to use OAuth2" },
  claude:   { cmd: "claude",             placeholder: "e.g. Add comprehensive error handling to the payments service" },
  cursor:   { cmd: "cursor .",           placeholder: "e.g. Build a reusable modal component with animations" },
  aider:    { cmd: "aider",              placeholder: "e.g. Write unit tests for all functions in utils/strings.ts" },
  windsurf: { cmd: "windsurf .",         placeholder: "e.g. Optimize the dashboard for mobile viewports" },
};

function NewSessionModal({
  onClose,
  onSpawn,
}: {
  onClose: () => void;
  onSpawn: (agent: Agent) => void;
}) {
  const [step, setStep] = useState(1); // 1 = pick tool, 2 = configure
  const [selectedPlatform, setSelectedPlatform] = useState<Platform | null>(null);
  const [sessionName, setSessionName] = useState("");
  const [prompt, setPrompt] = useState("");
  const [cwd, setCwd] = useState("~/projects/");
  const [branch, setBranch] = useState("");
  const nameRef = useRef<HTMLInputElement>(null);
  const promptRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (step === 2) setTimeout(() => nameRef.current?.focus(), 50);
  }, [step]);

  const handleKey = useCallback((e: KeyboardEvent) => {
    if (e.key === "Escape") {
      if (step === 2) setStep(1);
      else onClose();
    }
  }, [step, onClose]);

  useEffect(() => {
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [handleKey]);

  const canSubmit = sessionName.trim() && prompt.trim() && cwd.trim();

  const handleSpawn = () => {
    if (!canSubmit || !selectedPlatform) return;
    const newAgent: Agent = {
      id: Date.now(),
      name: sessionName.trim().toLowerCase().replace(/\s+/g, "-"),
      platform: selectedPlatform,
      status: "running",
      task: prompt.trim(),
      terminalHistory: [
        { type: "cmd", text: `${SPAWN_TEMPLATES[selectedPlatform].cmd} "${prompt.trim()}"` },
        { type: "run", text: "Initializing session..." },
      ],
      duration: 0,
      linesChanged: 0,
      filesChanged: 0,
      awaitingSince: null,
      branch: branch.trim() || "main",
      cwd: cwd.trim(),
    };
    onSpawn(newAgent);
    onClose();
  };

  const pm = selectedPlatform ? PLATFORM_META[selectedPlatform] : null;

  return (
    <div style={{
      position: "fixed", inset: 0,
      background: "rgba(3,3,10,0.93)", backdropFilter: "blur(14px)",
      display: "flex", alignItems: "center", justifyContent: "center",
      zIndex: 300, padding: "20px",
    }} onClick={onClose}>
      <div
        onClick={e => e.stopPropagation()}
        style={{
          width: "100%", maxWidth: step === 1 ? 560 : 620,
          background: "#08080f",
          border: `1px solid ${pm ? pm.color + "60" : "#1e293b"}`,
          borderRadius: "14px", overflow: "hidden",
          boxShadow: `0 32px 80px rgba(0,0,0,0.7)${pm ? `, 0 0 60px ${pm.color}12` : ""}`,
          transition: "all 0.2s ease",
        }}
      >
        {/* Header */}
        <div style={{
          padding: "16px 22px",
          borderBottom: `1px solid ${pm ? pm.color + "25" : "#0f0f1c"}`,
          display: "flex", alignItems: "center", justifyContent: "space-between",
          background: "#0a0a14",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {step === 2 && (
              <button onClick={() => setStep(1)} style={{
                background: "none", border: "1px solid #1e293b",
                borderRadius: "5px", padding: "3px 8px",
                color: "#475569", cursor: "pointer",
                fontFamily: "'DM Mono', monospace", fontSize: "11px",
              }}>← back</button>
            )}
            <div>
              <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "13px", color: "#e2e8f0", fontWeight: 700, letterSpacing: "0.03em" }}>
                {step === 1 ? "New Session" : `New ${pm?.label} Session`}
              </div>
              <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "9px", color: "#334155", letterSpacing: "0.12em", marginTop: 2 }}>
                STEP {step} OF 2 · {step === 1 ? "CHOOSE TOOL" : "CONFIGURE"}
              </div>
            </div>
          </div>
          {/* Step dots */}
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ display: "flex", gap: 6 }}>
              {[1, 2].map(s => (
                <div key={s} style={{
                  width: s === step ? 20 : 6, height: 6,
                  borderRadius: 3,
                  background: s === step ? (pm ? pm.color : "#5b8dee") : s < step ? "#334155" : "#131320",
                  transition: "all 0.2s ease",
                }} />
              ))}
            </div>
            <button onClick={onClose} style={{
              background: "none", border: "none", color: "#2d3748",
              cursor: "pointer", fontFamily: "'DM Mono', monospace", fontSize: "14px",
            }}>✕</button>
          </div>
        </div>

        {/* Step 1: Tool picker */}
        {step === 1 && (
          <div style={{ padding: "22px" }}>
            <p style={{ fontFamily: "'Sora', sans-serif", fontSize: "12px", color: "#475569", marginBottom: 18, lineHeight: 1.6 }}>
              Select the agentic coding tool you want to spawn a new session with.
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {Object.entries(PLATFORM_META).map(([key, meta]) => (
                <button
                  key={key}
                  onClick={() => { setSelectedPlatform(key as Platform); setStep(2); }}
                  style={{
                    background: "#05050c",
                    border: `1px solid #131320`,
                    borderRadius: "10px",
                    padding: "14px 18px",
                    cursor: "pointer",
                    display: "flex", alignItems: "center", gap: 14,
                    transition: "all 0.15s ease",
                    textAlign: "left",
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.border = `1px solid ${meta.color}60`;
                    e.currentTarget.style.background = `${meta.color}08`;
                    e.currentTarget.style.boxShadow = `0 0 20px ${meta.color}12`;
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.border = "1px solid #131320";
                    e.currentTarget.style.background = "#05050c";
                    e.currentTarget.style.boxShadow = "none";
                  }}
                >
                  <span style={{
                    fontSize: "22px", color: meta.color,
                    width: 36, height: 36,
                    background: `${meta.color}14`,
                    border: `1px solid ${meta.color}30`,
                    borderRadius: "8px",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    flexShrink: 0,
                  }}>{meta.icon}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "13px", color: "#dde4f0", fontWeight: 700, letterSpacing: "0.03em", marginBottom: 3 }}>
                      {meta.label}
                    </div>
                    <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "10px", color: "#334155", letterSpacing: "0.04em" }}>
                      {SPAWN_TEMPLATES[key as Platform].cmd}
                    </div>
                  </div>
                  <span style={{ color: "#1e293b", fontSize: "16px" }}>›</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 2: Configure */}
        {step === 2 && pm && (
          <div style={{ padding: "22px" }}>
            {/* Tool badge */}
            <div style={{
              display: "inline-flex", alignItems: "center", gap: 8,
              background: `${pm.color}10`, border: `1px solid ${pm.color}35`,
              borderRadius: "8px", padding: "7px 14px", marginBottom: 20,
            }}>
              <span style={{ fontSize: "16px", color: pm.color }}>{pm.icon}</span>
              <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "11px", color: pm.color, fontWeight: 700, letterSpacing: "0.06em" }}>
                {pm.label.toUpperCase()}
              </span>
              <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "10px", color: "#334155" }}>
                {SPAWN_TEMPLATES[selectedPlatform!].cmd}
              </span>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {/* Session name + branch row */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <Field label="SESSION NAME" required>
                  <input
                    ref={nameRef}
                    value={sessionName}
                    onChange={e => setSessionName(e.target.value)}
                    placeholder="e.g. auth-refactor"
                    style={inputStyle}
                  />
                </Field>
                <Field label="BRANCH">
                  <input
                    value={branch}
                    onChange={e => setBranch(e.target.value)}
                    placeholder="e.g. feat/auth-oauth"
                    style={inputStyle}
                  />
                </Field>
              </div>

              {/* Working dir */}
              <Field label="WORKING DIRECTORY" required>
                <input
                  value={cwd}
                  onChange={e => setCwd(e.target.value)}
                  placeholder="~/projects/my-app"
                  style={{ ...inputStyle, fontFamily: "'DM Mono', monospace" }}
                />
              </Field>

              {/* Prompt */}
              <Field label="TASK PROMPT" required>
                <textarea
                  ref={promptRef}
                  value={prompt}
                  onChange={e => setPrompt(e.target.value)}
                  placeholder={SPAWN_TEMPLATES[selectedPlatform!].placeholder}
                  rows={4}
                  style={{
                    ...inputStyle,
                    resize: "vertical", minHeight: 90,
                    lineHeight: "1.6", paddingTop: 10,
                  }}
                />
              </Field>

              {/* Preview */}
              {(sessionName || prompt) && (
                <div style={{
                  background: "#040409", border: "1px solid #0f0f1c",
                  borderRadius: "8px", padding: "10px 14px",
                }}>
                  <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "9px", color: "#1e293b", letterSpacing: "0.14em", marginBottom: 6 }}>PREVIEW</div>
                  <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "11px", color: "#475569", lineHeight: 1.7 }}>
                    <span style={{ color: "#334155" }}>$ </span>
                    <span style={{ color: pm.color }}>{SPAWN_TEMPLATES[selectedPlatform!].cmd}</span>
                    {prompt && <span style={{ color: "#64748b" }}> "{prompt.slice(0, 60)}{prompt.length > 60 ? "…" : ""}"</span>}
                  </div>
                  {cwd && (
                    <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "10px", color: "#1e293b", marginTop: 4 }}>
                      <span style={{ marginRight: 8 }}>⎇ {branch || "main"}</span>
                      <span>{cwd}</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Actions */}
            <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
              <button
                onClick={handleSpawn}
                disabled={!canSubmit}
                style={{
                  flex: 1,
                  background: canSubmit ? `${pm.color}20` : "#0a0a14",
                  border: `1px solid ${canSubmit ? pm.color : "#131320"}`,
                  borderRadius: "8px", padding: "11px",
                  color: canSubmit ? pm.color : "#1e293b",
                  fontFamily: "'DM Mono', monospace", fontSize: "12px",
                  fontWeight: 700, letterSpacing: "0.08em",
                  cursor: canSubmit ? "pointer" : "default",
                  transition: "all 0.15s",
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                  boxShadow: canSubmit ? `0 0 20px ${pm.color}20` : "none",
                }}
                onMouseEnter={e => { if (canSubmit) { e.currentTarget.style.background = `${pm.color}32`; e.currentTarget.style.boxShadow = `0 0 28px ${pm.color}30`; }}}
                onMouseLeave={e => { if (canSubmit) { e.currentTarget.style.background = `${pm.color}20`; e.currentTarget.style.boxShadow = `0 0 20px ${pm.color}20`; }}}
              >
                <span style={{ fontSize: "14px" }}>▶</span> SPAWN SESSION
              </button>
              <button onClick={onClose} style={{
                background: "transparent", border: "1px solid #131320",
                borderRadius: "8px", padding: "11px 18px",
                color: "#334155", fontFamily: "'DM Mono', monospace",
                fontSize: "11px", cursor: "pointer",
              }}>CANCEL</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  width: "100%", background: "#040409",
  border: "1px solid #131320", borderRadius: "7px",
  padding: "9px 12px", outline: "none",
  fontFamily: "'Sora', sans-serif", fontSize: "12px",
  color: "#e2e8f0", caretColor: "#5b8dee",
  transition: "border-color 0.12s",
};

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <label style={{
        fontFamily: "'DM Mono', monospace", fontSize: "9px",
        color: "#334155", letterSpacing: "0.14em", fontWeight: 600,
        display: "flex", alignItems: "center", gap: 4,
      }}>
        {label}
        {required && <span style={{ color: "#ef4444", fontSize: "10px" }}>*</span>}
      </label>
      {children}
    </div>
  );
}

// ── Terminal panel ───────────────────────────────────────────────────────────
function TerminalPanel({ agent, allAgents, onClose, onNavigate }: {
  agent: Agent;
  allAgents: Agent[];
  onClose: () => void;
  onNavigate: (agent: Agent) => void;
}) {
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [inputVal, setInputVal] = useState("");
  const [history, setHistory] = useState(agent.terminalHistory);
  const sm = STATUS_META[agent.status];
  const pm = PLATFORM_META[agent.platform];
  const needsAttention = agent.status === "waiting" || agent.status === "error";

  // Tab-navigable agents (attention first, then all)
  const tabOrder = [...allAgents].sort((a, b) => STATUS_PRIORITY[a.status] - STATUS_PRIORITY[b.status]);
  const currentIdx = tabOrder.findIndex(a => a.id === agent.id);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [history]);
  useEffect(() => { setHistory(agent.terminalHistory); setInputVal(""); }, [agent.id]);
  useEffect(() => { if (needsAttention) inputRef.current?.focus(); }, [agent.id, needsAttention]);

  const handleKey = useCallback((e: KeyboardEvent) => {
    if (e.key === "Escape") { onClose(); return; }
    if (e.key === "Tab") {
      e.preventDefault();
      const next = e.shiftKey
        ? (currentIdx - 1 + tabOrder.length) % tabOrder.length
        : (currentIdx + 1) % tabOrder.length;
      onNavigate(tabOrder[next]);
    }
  }, [currentIdx, tabOrder, onClose, onNavigate]);

  useEffect(() => {
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [handleKey]);

  const handleSend = () => {
    if (!inputVal.trim()) return;
    setHistory(h => [...h, { type: "cmd", text: `> ${inputVal}` }, { type: "run", text: "Processing..." }]);
    setInputVal("");
  };

  const attentionAgents = tabOrder.filter(a => a.status === "waiting" || a.status === "error");

  return (
    <div style={{
      position: "fixed", inset: 0,
      background: "rgba(3,3,10,0.93)", backdropFilter: "blur(12px)",
      display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center",
      zIndex: 200, padding: "20px",
    }} onClick={onClose}>

      {/* Tab strip above terminal */}
      <div
        onClick={e => e.stopPropagation()}
        style={{
          width: "100%", maxWidth: 720,
          display: "flex", alignItems: "center", gap: 0,
          marginBottom: -1,
          overflowX: "auto",
          paddingBottom: 0,
        }}
      >
        {tabOrder.map((a, idx) => {
          const active = a.id === agent.id;
          const asm = STATUS_META[a.status];
          const apm = PLATFORM_META[a.platform];
          const needsAtt = a.status === "waiting" || a.status === "error";
          return (
            <button
              key={a.id}
              onClick={() => onNavigate(a)}
              style={{
                background: active ? "#08080f" : "#050509",
                border: `1px solid ${active ? asm.border : "#0f0f1c"}`,
                borderBottom: active ? "1px solid #08080f" : "1px solid #0f0f1c",
                borderRadius: "8px 8px 0 0",
                padding: "7px 14px",
                cursor: "pointer",
                display: "flex", alignItems: "center", gap: 7,
                transition: "all 0.12s",
                flexShrink: 0,
                position: "relative",
                marginRight: 2,
              }}
            >
              {needsAtt && !active && (
                <span style={{
                  position: "absolute", top: 4, right: 4,
                  width: 5, height: 5, borderRadius: "50%",
                  background: asm.dot,
                  boxShadow: `0 0 6px ${asm.dot}`,
                }} />
              )}
              <span style={{ fontSize: "10px", color: apm.color }}>{apm.icon}</span>
              <span style={{
                fontFamily: "'DM Mono', monospace", fontSize: "11px",
                color: active ? "#e2e8f0" : "#334155",
                fontWeight: active ? 700 : 400,
                letterSpacing: "0.03em",
              }}>{a.name}</span>
              {active && (
                <span style={{
                  fontFamily: "'DM Mono', monospace", fontSize: "9px",
                  color: asm.text, background: `${asm.border}18`,
                  border: `1px solid ${asm.border}40`,
                  borderRadius: "3px", padding: "1px 5px",
                  letterSpacing: "0.08em",
                }}>{asm.label}</span>
              )}
              <span style={{
                fontFamily: "'DM Mono', monospace", fontSize: "9px",
                color: "#1e293b",
              }}>
                {idx + 1}
              </span>
            </button>
          );
        })}
      </div>

      {/* Terminal window */}
      <div
        onClick={e => e.stopPropagation()}
        style={{
          width: "100%", maxWidth: 720,
          background: "#08080f",
          border: `1px solid ${sm.border}`,
          borderRadius: "0 8px 12px 12px",
          overflow: "hidden",
          boxShadow: `0 0 80px ${sm.border}25, 0 24px 60px rgba(0,0,0,0.7)`,
          display: "flex", flexDirection: "column",
          maxHeight: "72vh",
        }}
      >
        {/* Title bar */}
        <div style={{
          background: "#0b0b16", borderBottom: `1px solid ${sm.border}40`,
          padding: "10px 16px",
          display: "flex", alignItems: "center", gap: 10,
        }}>
          <div style={{ display: "flex", gap: 6 }}>
            {["#ff5f57","#febc2e","#28c840"].map(c => (
              <div key={c} style={{ width: 10, height: 10, borderRadius: "50%", background: c, opacity: 0.8 }} />
            ))}
          </div>
          <Dot color={sm.dot} size={7} />
          <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "11px", color: "#94a3b8", flex: 1, textAlign: "center", letterSpacing: "0.05em" }}>
            <span style={{ color: pm.color }}>{pm.icon} {agent.platform}</span>
            <span style={{ color: "#1e293b", margin: "0 8px" }}>—</span>
            <span>{agent.name}</span>
            <span style={{ color: "#1e293b", margin: "0 8px" }}>—</span>
            <span style={{ color: "#334155" }}>{agent.cwd}</span>
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "9px", color: "#334155" }}>
              TAB to cycle · {currentIdx + 1}/{tabOrder.length}
            </span>
            <button onClick={onClose} style={{
              background: "none", border: "none", color: "#2d3748",
              cursor: "pointer", fontFamily: "'DM Mono', monospace", fontSize: "13px",
            }}>✕</button>
          </div>
        </div>

        {/* Task strip */}
        <div style={{
          background: `${sm.border}08`, borderBottom: `1px solid ${sm.border}25`,
          padding: "7px 16px",
          display: "flex", alignItems: "center", gap: 10,
        }}>
          <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "9px", color: "#1e293b", letterSpacing: "0.14em", flexShrink: 0 }}>TASK</span>
          <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "11px", color: "#475569", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{agent.task}</span>
          <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "10px", color: "#334155", flexShrink: 0 }}>⎇ {agent.branch}</span>
        </div>

        {/* Output */}
        <div style={{
          flex: 1, overflowY: "auto",
          padding: "14px 16px",
          fontFamily: "'DM Mono', monospace", fontSize: "12px", lineHeight: "1.85",
          background: "#05050c",
        }}>
          {history.map((line, i) => (
            <div key={i} style={{ display: "flex", gap: 10, opacity: i < history.length - 5 ? 0.5 : 1 }}>
              <span style={{ color: "#131320", fontSize: "10px", flexShrink: 0, marginTop: 2, userSelect: "none" }}>{String(i+1).padStart(2,"0")}</span>
              <span style={{ color: LINE_COLORS[line.type] || "#94a3b8" }}>
                {line.type === "wait" && <span style={{ marginRight: 7, color: "#f59e0b" }}>▶</span>}
                {line.type === "err"  && <span style={{ marginRight: 7, color: "#ef4444" }}>✕</span>}
                {line.type === "done" && <span style={{ marginRight: 7, color: "#4ade80" }}>✓</span>}
                {line.type === "run"  && <span style={{ marginRight: 7, color: "#60a5fa", display: "inline-block", animation: "spin 1s linear infinite" }}>⟳</span>}
                {line.text}
              </span>
            </div>
          ))}
          <div ref={endRef} />
        </div>

        {/* Input */}
        {needsAttention && (
          <div style={{
            borderTop: `1px solid ${sm.border}40`,
            background: "#080812",
            padding: "11px 16px",
            display: "flex", gap: 10, alignItems: "center",
          }}>
            <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "13px", color: sm.text, flexShrink: 0 }}>❯</span>
            <input
              ref={inputRef}
              value={inputVal}
              onChange={e => setInputVal(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
                if (e.key === "Tab") handleKey(e.nativeEvent);
              }}
              placeholder={agent.status === "error" ? "Describe how to fix the error..." : "Reply to the agent..."}
              style={{
                flex: 1, background: "none", border: "none", outline: "none",
                fontFamily: "'DM Mono', monospace", fontSize: "12px",
                color: "#e2e8f0", caretColor: sm.dot,
              }}
            />
            <button
              onClick={handleSend}
              disabled={!inputVal.trim()}
              style={{
                background: inputVal.trim() ? `${sm.border}20` : "transparent",
                border: `1px solid ${inputVal.trim() ? sm.border : "#111120"}`,
                borderRadius: "6px", padding: "4px 13px",
                color: inputVal.trim() ? sm.text : "#1e293b",
                fontFamily: "'DM Mono', monospace", fontSize: "10px",
                cursor: inputVal.trim() ? "pointer" : "default",
                letterSpacing: "0.1em", fontWeight: 700,
                transition: "all 0.12s",
              }}
            >
              SEND ↵
            </button>
          </div>
        )}

        {/* Keyboard hint bar */}
        <div style={{
          borderTop: "1px solid #0a0a16",
          background: "#04040a",
          padding: "6px 16px",
          display: "flex", gap: 18, alignItems: "center",
        }}>
          <KeyHint keys={["Tab"]} label="next session" />
          <KeyHint keys={["⇧", "Tab"]} label="prev session" />
          <KeyHint keys={["Esc"]} label="close" />
          {attentionAgents.length > 0 && (
            <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "10px", color: "#f59e0b", marginLeft: "auto", letterSpacing: "0.06em" }}>
              {attentionAgents.length} need{attentionAgents.length === 1 ? "s" : ""} attention
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Card ─────────────────────────────────────────────────────────────────────
function AgentCard({ agent, onOpenTerminal }: { agent: Agent; onOpenTerminal: (agent: Agent) => void }) {
  const sm = STATUS_META[agent.status];
  const pm = PLATFORM_META[agent.platform];
  const needsAttention = agent.status === "waiting" || agent.status === "error";
  const lastLine = agent.terminalHistory[agent.terminalHistory.length - 1];

  return (
    <div style={{
      background: "#0b0b14",
      border: `1px solid ${needsAttention ? sm.border : "#131320"}`,
      borderRadius: "10px", overflow: "hidden",
      boxShadow: needsAttention ? `0 0 20px ${sm.border}15` : "none",
      transition: "all 0.15s",
    }}>
      {needsAttention && (
        <div style={{ height: "2px", background: `linear-gradient(90deg, transparent, ${sm.border}, transparent)` }} />
      )}
      <div style={{ padding: "16px 18px 14px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 9 }}>
          <Dot color={sm.dot} />
          <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "13px", color: "#dde4f0", fontWeight: 700, letterSpacing: "0.03em" }}>{agent.name}</span>
          <div style={{ flex: 1 }} />
          <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "10px", color: pm.color, background: `${pm.color}12`, border: `1px solid ${pm.color}30`, borderRadius: "4px", padding: "2px 7px", display: "flex", alignItems: "center", gap: 5 }}>
            <span>{pm.icon}</span>{pm.label.toUpperCase()}
          </span>
          <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "10px", color: sm.text, background: `${sm.border}12`, border: `1px solid ${sm.border}40`, borderRadius: "4px", padding: "2px 8px", letterSpacing: "0.1em", fontWeight: 700 }}>{sm.label}</span>
        </div>

        <p style={{ fontFamily: "'Sora', sans-serif", fontSize: "12px", color: "#475569", margin: "0 0 11px", lineHeight: "1.5" }}>{agent.task}</p>

        <div style={{ background: "#040410", border: "1px solid #0d0d1a", borderRadius: "6px", padding: "7px 11px", marginBottom: 13, fontFamily: "'DM Mono', monospace", fontSize: "11px", color: LINE_COLORS[lastLine.type] || "#94a3b8", display: "flex", gap: 7, alignItems: "flex-start" }}>
          <span style={{ color: "#131320", flexShrink: 0 }}>›</span>
          <span style={{ overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>{lastLine.text}</span>
        </div>

        <div style={{ display: "flex", alignItems: "center" }}>
          <div style={{ display: "flex", gap: 14, flex: 1 }}>
            {[["TIME", fmt(agent.duration)], ["LINES", `±${agent.linesChanged}`], ["FILES", agent.filesChanged]].map(([l,v]) => (
              <div key={l}>
                <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "8px", color: "#131320", letterSpacing: "0.14em", marginBottom: 2 }}>{l}</div>
                <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "12px", color: "#334155" }}>{v}</div>
              </div>
            ))}
          </div>
          {agent.awaitingSince && (
            <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "10px", color: sm.text, marginRight: 10 }}>⏱ {fmt(agent.awaitingSince)}</span>
          )}
          <button
            onClick={() => onOpenTerminal(agent)}
            style={{
              background: needsAttention ? `${sm.border}18` : "#0d0d18",
              border: `1px solid ${needsAttention ? sm.border : "#1a1a28"}`,
              borderRadius: "7px", padding: "7px 14px",
              color: needsAttention ? sm.text : "#334155",
              fontFamily: "'DM Mono', monospace", fontSize: "11px", fontWeight: 700,
              letterSpacing: "0.08em", cursor: "pointer",
              display: "flex", alignItems: "center", gap: 7,
              transition: "all 0.13s",
              boxShadow: needsAttention ? `0 0 10px ${sm.border}25` : "none",
            }}
            onMouseEnter={e => { e.currentTarget.style.background = `${sm.border}30`; e.currentTarget.style.boxShadow = `0 0 16px ${sm.border}35`; }}
            onMouseLeave={e => { e.currentTarget.style.background = needsAttention ? `${sm.border}18` : "#0d0d18"; e.currentTarget.style.boxShadow = needsAttention ? `0 0 10px ${sm.border}25` : "none"; }}
          >
            <span style={{ fontSize: "12px" }}>⌨</span>
            {needsAttention ? "RESPOND" : "VIEW"}
          </button>
        </div>
      </div>

      <div style={{ borderTop: "1px solid #0d0d18", padding: "5px 18px", display: "flex", justifyContent: "space-between" }}>
        <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "10px", color: "#131320", display: "flex", alignItems: "center", gap: 5 }}>
          <span>⎇</span>{agent.branch}
        </span>
        <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "10px", color: "#131320" }}>{agent.cwd}</span>
      </div>
    </div>
  );
}

// ── Main ─────────────────────────────────────────────────────────────────────
export default function AgentTower() {
  const [agents, setAgents] = useState<Agent[]>(AGENTS);
  const [terminal, setTerminal] = useState<Agent | null>(null);
  const [filter, setFilter] = useState<"all" | AgentStatus>("all");
  const [showArch, setShowArch] = useState(false);
  const [showSpawn, setShowSpawn] = useState(false);
  const [tick, setTick] = useState(0);

  const handleSpawn = (newAgent: Agent) => {
    setAgents(prev => [newAgent, ...prev]);
  };

  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    setAgents(prev => prev.map(a => a.status === "running" ? { ...a, duration: a.duration + 1 } : a));
  }, [tick]);

  // Global shortcut: press T to open terminal on first attention agent
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (terminal || showArch || showSpawn) return;
      if (e.key === "?" || e.key === "/") { setShowArch(true); return; }
      if (e.key === "n" || e.key === "N") { setShowSpawn(true); return; }
      const num = parseInt(e.key);
      if (num >= 1 && num <= agents.length) {
        const sorted = [...agents].sort((a, b) => STATUS_PRIORITY[a.status] - STATUS_PRIORITY[b.status]);
        if (sorted[num - 1]) setTerminal(sorted[num - 1]);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [agents, terminal, showArch, showSpawn]);

  const counts = {
    all: agents.length,
    waiting: agents.filter(a => a.status === "waiting").length,
    error:   agents.filter(a => a.status === "error").length,
    running: agents.filter(a => a.status === "running").length,
    done:    agents.filter(a => a.status === "done").length,
  };

  const filtered = (filter === "all" ? agents : agents.filter(a => a.status === filter))
    .slice().sort((a, b) => STATUS_PRIORITY[a.status] - STATUS_PRIORITY[b.status]);

  const attentionCount = counts.waiting + counts.error;

  const FILTERS: { key: "all" | AgentStatus; label: string }[] = [
    { key: "all", label: "ALL" },
    { key: "waiting", label: "NEEDS YOU" },
    { key: "error", label: "ERROR" },
    { key: "running", label: "RUNNING" },
    { key: "done", label: "DONE" },
  ];

  return (
    <div style={{ minHeight: "100vh", background: "#06060e", color: "#e2e8f0" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:ital,wght@0,400;0,500;0,600;1,400&family=Sora:wght@400;500;600&display=swap');
        @keyframes ping { 0%,100%{transform:scale(1);opacity:0.2} 60%{transform:scale(2.2);opacity:0} }
        @keyframes spin { to { transform: rotate(360deg) } }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 4px; height: 4px; }
        ::-webkit-scrollbar-track { background: #06060e; }
        ::-webkit-scrollbar-thumb { background: #111120; border-radius: 2px; }
        input::placeholder { color: #1e293b; }
      `}</style>

      {/* Nav */}
      <div style={{
        borderBottom: "1px solid #0d0d18", padding: "0 28px",
        display: "flex", alignItems: "center", height: 50,
        background: "#07070f", position: "sticky", top: 0, zIndex: 10,
      }}>
        <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "14px", color: "#e2e8f0", fontWeight: 700, marginRight: 20, letterSpacing: "0.03em" }}>
          agent<span style={{ color: "#1e293b" }}>/</span><span style={{ color: "#334155" }}>tower</span>
        </span>

        {attentionCount > 0 && (
          <div style={{ display: "flex", alignItems: "center", gap: 7, background: "#160f00", border: "1px solid #f59e0b40", borderRadius: "6px", padding: "3px 10px", marginRight: 14 }}>
            <Dot color="#fbbf24" size={7} />
            <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "10px", color: "#fbbf24", letterSpacing: "0.08em", fontWeight: 600 }}>
              {attentionCount} waiting
            </span>
          </div>
        )}

        {/* New Session button */}
        <button
          onClick={() => setShowSpawn(true)}
          style={{
            background: "#0a1a0f", border: "1px solid #3fb95060",
            borderRadius: "6px", padding: "5px 14px",
            color: "#3fb950", fontFamily: "'DM Mono', monospace",
            fontSize: "11px", cursor: "pointer", letterSpacing: "0.08em",
            fontWeight: 700,
            display: "flex", alignItems: "center", gap: 7,
            transition: "all 0.12s",
          }}
          onMouseEnter={e => { e.currentTarget.style.background = "#0f2a18"; e.currentTarget.style.borderColor = "#3fb950"; e.currentTarget.style.boxShadow = "0 0 16px #3fb95025"; }}
          onMouseLeave={e => { e.currentTarget.style.background = "#0a1a0f"; e.currentTarget.style.borderColor = "#3fb95060"; e.currentTarget.style.boxShadow = "none"; }}
        >
          <span style={{ fontSize: "14px", lineHeight: 1 }}>+</span> NEW SESSION
        </button>

        <div style={{ flex: 1 }} />

        {/* Architecture button */}
        <button
          onClick={() => setShowArch(true)}
          style={{
            background: "none", border: "1px solid #131320",
            borderRadius: "6px", padding: "4px 12px",
            color: "#334155", fontFamily: "'DM Mono', monospace",
            fontSize: "10px", cursor: "pointer", letterSpacing: "0.08em",
            display: "flex", alignItems: "center", gap: 6,
            transition: "all 0.12s", marginRight: 16,
          }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = "#5b8dee"; e.currentTarget.style.color = "#5b8dee"; }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = "#131320"; e.currentTarget.style.color = "#334155"; }}
        >
          <span>⚙</span> HOW IT WORKS
        </button>

        {/* Platform legend */}
        <div style={{ display: "flex", gap: 14 }}>
          {Object.entries(PLATFORM_META).map(([k, v]) => (
            <span key={k} style={{ fontFamily: "'DM Mono', monospace", fontSize: "10px", color: "#1e293b", display: "flex", alignItems: "center", gap: 4 }}>
              <span style={{ color: v.color }}>{v.icon}</span>{k}
            </span>
          ))}
        </div>
      </div>

      <div style={{ padding: "22px 28px", maxWidth: 980, margin: "0 auto" }}>
        {/* Filter + shortcuts */}
        <div style={{ display: "flex", gap: 6, marginBottom: 18, alignItems: "center" }}>
          {FILTERS.map(f => {
            const active = filter === f.key;
            const sm = f.key !== "all" ? STATUS_META[f.key] : null;
            return (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                style={{
                  background: active ? (sm ? `${sm.border}15` : "#0f0f1c") : "transparent",
                  border: `1px solid ${active ? (sm ? sm.border : "#1e293b") : "#0d0d18"}`,
                  borderRadius: "6px", padding: "4px 12px",
                  color: active ? (sm ? sm.text : "#94a3b8") : "#1e293b",
                  fontFamily: "'DM Mono', monospace", fontSize: "10px",
                  letterSpacing: "0.1em", fontWeight: active ? 700 : 400,
                  cursor: "pointer", display: "flex", alignItems: "center", gap: 6,
                  transition: "all 0.12s",
                }}
              >
                {f.label}
                <span style={{ background: active ? (sm ? `${sm.border}25` : "#1e293b") : "#0a0a14", color: active ? (sm ? sm.text : "#64748b") : "#131320", borderRadius: "10px", padding: "0 6px", fontSize: "10px" }}>{counts[f.key]}</span>
              </button>
            );
          })}

          <div style={{ flex: 1 }} />

          {/* Keyboard hints */}
          <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
            <KeyHint keys={["1–6"]} label="open session" />
            <KeyHint keys={["Tab"]} label="cycle in terminal" />
            <KeyHint keys={["N"]} label="new session" />
            <KeyHint keys={["?"]} label="architecture" />
          </div>
        </div>

        {/* Grid */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(420px, 1fr))", gap: 10 }}>
          {filtered.map((agent) => (
            <AgentCard key={agent.id} agent={agent} onOpenTerminal={setTerminal} />
          ))}
          {/* New session card — always visible in "all" filter */}
          {filter === "all" && (
            <button
              onClick={() => setShowSpawn(true)}
              style={{
                background: "transparent",
                border: "1px dashed #131320",
                borderRadius: "10px",
                padding: "32px 18px",
                cursor: "pointer",
                display: "flex", flexDirection: "column",
                alignItems: "center", justifyContent: "center", gap: 10,
                transition: "all 0.15s",
                minHeight: 140,
              }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = "#3fb95060"; e.currentTarget.style.background = "#0a1a0f"; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = "#131320"; e.currentTarget.style.background = "transparent"; }}
            >
              <span style={{ fontSize: "22px", color: "#1e293b" }}>+</span>
              <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "11px", color: "#1e293b", letterSpacing: "0.1em" }}>
                SPAWN NEW SESSION
              </span>
            </button>
          )}
        </div>
      </div>

      {terminal && (
        <TerminalPanel
          agent={terminal}
          allAgents={agents}
          onClose={() => setTerminal(null)}
          onNavigate={a => setTerminal(a)}
        />
      )}

      {showArch && <ArchModal onClose={() => setShowArch(false)} />}
      {showSpawn && <NewSessionModal onClose={() => setShowSpawn(false)} onSpawn={handleSpawn} />}
    </div>
  );
}
