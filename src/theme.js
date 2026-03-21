// src/theme.js
export const PLATFORM_META = {
  copilot:  { label: "Copilot CLI",  color: "#3fb950", icon: "⬡" },
  claude:   { label: "Claude Code",  color: "#d4a97a", icon: "◈" },
  opencode: { label: "OpenCode",     color: "#a78bfa", icon: "◎" },
};

export const STATUS_META = {
  running: { label: "RUNNING",   border: "#3fb950", dot: "#4ade80", text: "#4ade80" },
  waiting: { label: "NEEDS YOU", border: "#f59e0b", dot: "#fbbf24", text: "#fbbf24" },
  error:   { label: "ERROR",     border: "#ef4444", dot: "#f87171", text: "#f87171" },
  done:    { label: "DONE",      border: "#2d3748", dot: "#4a5568", text: "#4a5568" },
};

export const LINE_COLORS = {
  cmd: "#4a5568", out: "#94a3b8", run: "#60a5fa",
  wait: "#fcd34d", err: "#f87171", done: "#4ade80",
};

export const STATUS_PRIORITY = { error: 0, waiting: 1, running: 2, done: 3 };

export const COLORS = {
  bg:           "#06060e",
  bgCard:       "#08080f",
  bgHeader:     "#0a0a14",
  bgInput:      "#040409",
  border:       "#1e293b",
  borderSub:    "#0f0f1c",
  textPrimary:  "#e2e8f0",
  textMuted:    "#64748b",
  textSub:      "#94a3b8",
  textDim:      "#475569",
  textDimmer:   "#334155",
  // Status accents
  successText:  "#4ade80",
  successBorder:"#14532d",
  successBg:    "#1e3a1e",
  errorText:    "#f87171",
  errorBorder:  "#991b1b",
  warnText:     "#f59e0b",
  bgButton:     "#0d0d18",
  borderButton: "#1a1a28",
  overlayBg:    "rgba(3,3,10,0.9)",
  // Update banner
  updateBg:     "#1e3a1e",
  updateBorder: "#14532d",
  updateText:   "#4ade80",
};

export const FONTS = {
  mono: "'DM Mono', monospace",
  sans: "'Sora', sans-serif",
};

export function fmt(s) {
  const m = Math.floor(s / 60);
  return m === 0 ? `${s}s` : `${m}m ${s % 60}s`;
}
