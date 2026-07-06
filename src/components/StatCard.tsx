const COLOR_CLASSES: Record<string, string> = {
  bad: "border-bad-500 bg-bad-100 text-bad-700",
  warn: "border-warn-500 bg-warn-100 text-warn-700",
  good: "border-good-500 bg-good-100 text-good-700",
  neutral: "border-slate-300 bg-slate-100 text-slate-700",
};

export function StatCard({
  label,
  value,
  tone = "neutral",
}: {
  label: string;
  value: string;
  tone?: "bad" | "warn" | "good" | "neutral";
}) {
  return (
    <div className={`rounded-xl2 border-2 px-5 py-4 ${COLOR_CLASSES[tone]}`}>
      <p className="text-base font-semibold sm:text-lg">{label}</p>
      <p className="mt-1 text-3xl font-bold sm:text-4xl">{value}</p>
    </div>
  );
}
