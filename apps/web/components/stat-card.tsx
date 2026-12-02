export function StatCard({
  label,
  value,
  hint
}: {
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <p className="m-0 text-xs font-medium tracking-wide text-muted-foreground uppercase">{label}</p>
      <p className="mt-2 mb-0 font-heading text-3xl font-semibold tabular-nums">{value}</p>
      {hint && <p className="mt-1 mb-0 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
