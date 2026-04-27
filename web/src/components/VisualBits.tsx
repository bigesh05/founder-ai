export function ScoreMeter({
  label,
  value = 0,
  suffix = "/10",
  max = 10,
}: {
  label: string;
  value?: number;
  suffix?: string;
  max?: number;
}) {
  const safeValue = Number.isFinite(value) ? value : 0;
  const percent = Math.max(0, Math.min(100, (safeValue / max) * 100));

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-bold text-slate-500">{label}</p>
        <p className="font-black text-slate-950">{safeValue}{suffix}</p>
      </div>
      <div className="mt-3 h-2 rounded-full bg-slate-100">
        <div className="h-2 rounded-full bg-emerald-600" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

export function PercentBadge({ value, label }: { value: number; label: string }) {
  const safeValue = Number.isFinite(value) ? value : 0;
  return (
    <div className="rounded-lg border border-emerald-100 bg-emerald-50 p-4 text-center">
      <p className="text-sm font-bold text-emerald-800">{label}</p>
      <p className="mt-1 text-3xl font-black text-emerald-950">{safeValue}%</p>
      <div className="mt-3 h-2 rounded-full bg-white">
        <div className="h-2 rounded-full bg-emerald-600" style={{ width: `${Math.max(0, Math.min(100, safeValue))}%` }} />
      </div>
    </div>
  );
}

export function MetricCard({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: string | number;
  accent?: boolean;
}) {
  return (
    <div className={`panel border-l-4 p-5 ${accent ? "border-l-emerald-600" : "border-l-slate-300"}`}>
      <p className="text-sm font-bold text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-black">{value}</p>
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col justify-between gap-5 border-b border-slate-200 pb-7 md:flex-row md:items-end">
      <div>
        <span className="badge">{eyebrow}</span>
        <h1 className="mt-4 max-w-4xl text-4xl font-black tracking-tight text-slate-950">{title}</h1>
        <p className="mt-2 max-w-2xl leading-7 text-slate-600">{description}</p>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function EmptyState({
  title,
  text,
  action,
}: {
  title: string;
  text: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="panel p-8 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-emerald-50 text-2xl font-black text-emerald-700">
        ϟ
      </div>
      <h2 className="mt-4 text-2xl font-black">{title}</h2>
      <p className="mx-auto mt-2 max-w-xl leading-7 text-slate-600">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
