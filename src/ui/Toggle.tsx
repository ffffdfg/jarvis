import { cn } from '../lib/utils';
import { sfx } from '../lib/sfx';

interface ToggleProps {
  checked: boolean;
  onChange: (v: boolean) => void;
  label?: string;
  disabled?: boolean;
  className?: string;
}

export function Toggle({ checked, onChange, label, disabled, className }: ToggleProps) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => {
        sfx.toggleOn();
        onChange(!checked);
      }}
      className={cn(
        'relative h-5 w-9 shrink-0 rounded-full border transition-colors duration-300',
        checked
          ? 'border-cyan-300/30 bg-cyan-400/20 shadow-[0_0_14px_-2px_rgba(79,227,255,0.5)]'
          : 'border-slate-500/30 bg-slate-500/15',
        disabled && 'opacity-40',
        className,
      )}
    >
      <span
        className={cn(
          'absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full transition-all duration-300',
          checked ? 'left-[18px] bg-cyan-200 shadow-[0_0_8px_rgba(79,227,255,0.8)]' : 'left-[3px] bg-slate-400',
        )}
      />
    </button>
  );
}
