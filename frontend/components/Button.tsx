import type { ComponentProps } from 'react';

const LOOK = {
  primary: 'border-transparent bg-brand-700 text-ink-inverse hover:bg-brand-500',
  secondary: 'border-border-strong text-ink-strong hover:border-brand-500 hover:text-brand-500',
};

export default function Button({
  look = 'primary', className = '', ...props
}: ComponentProps<'button'> & { look?: keyof typeof LOOK }) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-[10px] border px-5 text-[15px]/[20px] font-semibold transition-colors disabled:cursor-default disabled:opacity-60 ${LOOK[look]} ${className}`}
      {...props}
    />
  );
}
