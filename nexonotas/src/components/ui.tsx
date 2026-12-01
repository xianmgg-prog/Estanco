import Link from 'next/link';

export function Card({
  children, hover = false, className = '',
}: { children: React.ReactNode; hover?: boolean; className?: string }) {
  return (
    <div className={`bg-white rounded-xl border border-slate-200 p-4 shadow-sm ${hover ? 'hover:border-violet-400 hover:shadow transition' : ''} ${className}`}>
      {children}
    </div>
  );
}

export function EmptyState({
  title, description, actionHref, actionLabel,
}: {
  title: string;
  description?: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <div className="bg-white rounded-xl border border-dashed border-slate-300 p-10 text-center">
      <h2 className="text-lg font-semibold">{title}</h2>
      {description && <p className="text-slate-600 mt-1">{description}</p>}
      {actionHref && actionLabel && (
        <Link href={actionHref} className="btn-primary mt-4">{actionLabel}</Link>
      )}
    </div>
  );
}

export function Alert({ variant, children }: { variant: 'error' | 'success' | 'warning'; children: React.ReactNode }) {
  const cls = variant === 'error' ? 'alert-error' : variant === 'success' ? 'alert-success' : 'alert-warning';
  return <p className={cls} role={variant === 'error' ? 'alert' : 'status'}>{children}</p>;
}
