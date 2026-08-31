import { forwardRef, type HTMLAttributes } from 'react';
import { cn } from '../lib/utils';

interface GlassPanelProps extends HTMLAttributes<HTMLDivElement> {
  subtle?: boolean;
  glow?: boolean;
}

export const GlassPanel = forwardRef<HTMLDivElement, GlassPanelProps>(function GlassPanel(
  { className, subtle, glow, ...rest },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cn(
        subtle ? 'panel-subtle' : 'panel',
        glow && 'shadow-[0_0_60px_-18px_rgba(79,227,255,0.18)]',
        className,
      )}
      {...rest}
    />
  );
});
