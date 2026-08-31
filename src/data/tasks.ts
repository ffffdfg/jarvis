export type Priority = 'low' | 'medium' | 'high';

export interface Task {
  id: string;
  title: string;
  description: string;
  tag: string;
  priority: Priority;
  status: 'pending' | 'in-progress' | 'done';
  due: string;
}

export const TASKS: Task[] = [
  {
    id: 't-1',
    title: 'Review product brief',
    description: 'Validate final beta scope before the product review.',
    tag: 'PRODUCT',
    priority: 'high',
    status: 'pending',
    due: 'TODAY',
  },
  {
    id: 't-2',
    title: 'Approve marketing deployment',
    description: 'Campaign "Aurora" rollout scheduled for release window.',
    tag: 'MARKETING',
    priority: 'medium',
    status: 'pending',
    due: 'TODAY',
  },
  {
    id: 't-3',
    title: 'Sync with the engineering pod',
    description: 'Unblock the telemetry pipeline. Build 0.9.3 shipped clean.',
    tag: 'ENGINEERING',
    priority: 'medium',
    status: 'in-progress',
    due: 'TOMORROW',
  },
  {
    id: 't-4',
    title: 'Onboarding funnel analysis',
    description: 'Segmentation of the Week-2 drop-off cohort is ready to review.',
    tag: 'GROWTH',
    priority: 'low',
    status: 'pending',
    due: 'FRI',
  },
  {
    id: 't-5',
    title: 'Hardware lab maintenance',
    description: 'Server rack thermal audit. All nodes within tolerance.',
    tag: 'OPS',
    priority: 'low',
    status: 'done',
    due: 'YESTERDAY',
  },
  {
    id: 't-6',
    title: 'Memory snapshot backup',
    description: 'Encrypted knowledge archive stored to the vault.',
    tag: 'JARVIS',
    priority: 'medium',
    status: 'done',
    due: 'YESTERDAY',
  },
];

export const TASKS_SUMMARY = {
  total: 6,
  open: 4,
  inProgress: 1,
  done: 2,
  today: 2,
};
