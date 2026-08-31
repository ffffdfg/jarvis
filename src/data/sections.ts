import {
  Home,
  MessageSquareText,
  Briefcase,
  BrainCircuit,
  CheckSquare,
  Activity,
  Settings,
  type LucideIcon,
} from 'lucide-react';

export type SectionId = 'home' | 'chat' | 'projects' | 'memory' | 'tasks' | 'system' | 'settings';

export interface Section {
  id: SectionId;
  label: string;
  icon: LucideIcon;
  hint?: string;
  labelHint?: string;
}

export const SECTIONS: Section[] = [
  { id: 'home', label: 'Home', icon: Home, hint: 'Main command center', labelHint: '⌘1' },
  { id: 'chat', label: 'Conversations', icon: MessageSquareText, hint: 'Voice & text sessions', labelHint: '⌘2' },
  { id: 'projects', label: 'Projects', icon: Briefcase, hint: 'Active initiatives', labelHint: '⌘3' },
  { id: 'memory', label: 'Memory', icon: BrainCircuit, hint: 'Stored knowledge', labelHint: '⌘4' },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare, hint: 'Coordinated actions', labelHint: '⌘5' },
  { id: 'system', label: 'System', icon: Activity, hint: 'Telemetry & diagnostics', labelHint: '⌘6' },
  { id: 'settings', label: 'Settings', icon: Settings, hint: 'Core configuration', labelHint: '⌘7' },
];
