// Domain types for Agent Tower

export type AgentStatus = 'running' | 'waiting' | 'error' | 'done';

export type Platform = 'copilot' | 'claude' | 'cursor' | 'aider' | 'windsurf';

export type LineType = 'cmd' | 'out' | 'run' | 'wait' | 'err' | 'done';

export interface TerminalLine {
  type: LineType;
  text: string;
}

export interface Agent {
  id: number;
  name: string;
  platform: Platform;
  status: AgentStatus;
  task: string;
  terminalHistory: TerminalLine[];
  duration: number;
  linesChanged: number;
  filesChanged: number;
  awaitingSince: number | null;
  branch: string;
  cwd: string;
}

export interface PlatformMeta {
  label: string;
  color: string;
  icon: string;
}

export interface StatusMeta {
  label: string;
  border: string;
  dot: string;
  text: string;
}

export interface ArchSection {
  title: string;
  color: string;
  content: string;
  code?: string;
}

export interface SpawnTemplate {
  cmd: string;
  placeholder: string;
}
