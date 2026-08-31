import { cn } from '../lib/utils';

interface SectionHeaderProps {
  eyebrow?: string;
  title: string;
  right?: React.ReactNode;
  className?: string;
}

export function SectionHeader({ eyebrow, title, right, className }: SectionHeaderProps) {
  return (
    <div className={cn('flex items-end justify-between gap-3', className)}>
      <div className="min-w-0">
        {eyebrow && <p className="label mb-1.5">{eyebrow}</p>}
        <h2 className="font-display text-[15px] font-medium tracking-wide text-slate-100">{title}</h2>
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </div>
  );
}
