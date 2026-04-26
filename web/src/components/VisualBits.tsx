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
    <div className="rounded-lg bg-slate-50 p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-bold text-slate-500">{label}</p>
        <p className="font-black text-slate-950">{safeValue}{suffix}</p>
      </div>
      <div className="mt-3 h-2 rounded-full bg-slate-200">
        <div className="h-2 rounded-full bg-teal-700" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

export function PercentBadge({ value, label }: { value: number; label: string }) {
  const safeValue = Number.isFinite(value) ? value : 0;
  return (
    <div className="rounded-lg border border-teal-100 bg-teal-50 p-4 text-center">
      <p className="text-sm font-bold text-teal-800">{label}</p>
      <p className="mt-1 text-3xl font-black text-teal-950">{safeValue}%</p>
      <div className="mt-3 h-2 rounded-full bg-white">
        <div className="h-2 rounded-full bg-teal-700" style={{ width: `${Math.max(0, Math.min(100, safeValue))}%` }} />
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
    <div className={`panel border-l-4 p-5 ${accent ? "border-l-teal-700" : "border-l-slate-300"}`}>
      <p className="text-sm font-bold text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-black">{value}</p>
    </div>
  );
}
