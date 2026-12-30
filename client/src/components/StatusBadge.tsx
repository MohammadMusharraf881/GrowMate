interface StatusBadgeProps {
  status: string;
}

const LABELS: Record<string, string> = {
  open: 'Open',
  in_progress: 'In Progress',
  completed: 'Completed',
  pending: 'Pending',
  accepted: 'Accepted',
  rejected: 'Rejected',
  todo: 'To Do',
  done: 'Done',
  paused: 'Paused',
  closed: 'Closed',
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  voluntary: 'Voluntary',
  paid: 'Paid',
  open_source: 'Open Source',
  startup_exploration: 'Startup Idea',
  other: 'Other',
};

const CLASSES: Record<string, string> = {
  open: 'badge-success',
  in_progress: 'badge-warning',
  completed: 'badge-forest',
  pending: 'badge-warning',
  accepted: 'badge-success',
  rejected: 'badge-error',
  todo: 'badge-sage',
  done: 'badge-success',
  paused: 'badge-warning',
  closed: 'badge-sage',
  low: 'badge-sage',
  medium: 'badge-info',
  high: 'badge-error',
  voluntary: 'badge-sage',
  paid: 'badge-warm',
  open_source: 'badge-success',
  startup_exploration: 'badge-info',
  other: 'badge-sage',
};

export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span className={`badge ${CLASSES[status] ?? 'badge-sage'}`}>
      {LABELS[status] ?? status.replace(/_/g, ' ')}
    </span>
  );
}
