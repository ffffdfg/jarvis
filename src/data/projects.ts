export interface Project {
  id: string;
  name: string;
  domain: string;
  status: 'ACTIVE' | 'STABLE' | 'REVIEW';
  progress: number;
  tasks: number;
  agents: number;
  updated: string;
}

export const PROJECTS: Project[] = [
  { id: 'p-1', name: 'Aurora UI', domain: 'PRODUCT', status: 'ACTIVE', progress: 78, tasks: 14, agents: 3, updated: '12 MIN AGO' },
  { id: 'p-2', name: 'Cortex Sync', domain: 'INFRA', status: 'STABLE', progress: 92, tasks: 4, agents: 2, updated: '1 H AGO' },
  { id: 'p-3', name: 'Helios Research', domain: 'LAB', status: 'REVIEW', progress: 54, tasks: 9, agents: 4, updated: '3 H AGO' },
];

export const ACTIVITY: Array<{
  id: string;
  icon: 'brain' | 'voice' | 'doc' | 'guard' | 'sync' | 'bell';
  text: string;
  meta: string;
  time: number;
}> = [
  { id: 'a-1', icon: 'brain', text: 'Memory index updated — 3 new entries consolidated', meta: 'KNOWLEDGE', time: Date.now() - 4 * 60_000 },
  { id: 'a-2', icon: 'bell', text: 'Daily digest compiled for 6:00 PM', meta: 'REPORTS', time: Date.now() - 16 * 60_000 },
  { id: 'a-3', icon: 'voice', text: 'Voice session archived — 6 commands, 100% accuracy', meta: 'SESSION', time: Date.now() - 48 * 60_000 },
  { id: 'a-4', icon: 'doc', text: '12 documents parsed into project context', meta: 'CONTEXT', time: Date.now() - 130 * 60_000 },
  { id: 'a-5', icon: 'guard', text: 'Vault integrity check passed', meta: 'SECURITY', time: Date.now() - 300 * 60_000 },
  { id: 'a-6', icon: 'sync', text: 'All devices synchronized', meta: 'NETWORK', time: Date.now() - 420 * 60_000 },
];
