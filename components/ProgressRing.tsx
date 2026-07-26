"use client";

import { PolarAngleAxis, RadialBar, RadialBarChart, ResponsiveContainer } from "recharts";

type ProgressRingProps = {
  masteryPct: number;
};

/** Match FeedbackCard score bands: ≤40 red, 41–69 amber, ≥70 green. */
function masteryFill(pct: number): string {
  if (pct <= 40) return "#e11d48"; // danger
  if (pct <= 69) return "#d97706"; // warning
  return "#059669"; // success
}

export default function ProgressRing({ masteryPct }: ProgressRingProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(masteryPct)));
  const fill = masteryFill(clamped);

  const data = [
    {
      name: "mastery",
      value: clamped,
      fill,
    },
  ];

  return (
    <div className="app-card flex items-center gap-3 !py-2.5 !px-3">
      <div className="relative h-20 w-20 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <RadialBarChart
            cx="50%"
            cy="50%"
            innerRadius="70%"
            outerRadius="100%"
            barSize={8}
            data={data}
            startAngle={90}
            endAngle={-270}
          >
            <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
            <RadialBar
              background={{ fill: "#e2e8f0" }}
              dataKey="value"
              cornerRadius={8}
            />
          </RadialBarChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="text-sm font-semibold text-slate-900">{clamped}%</span>
        </div>
      </div>
      <div>
        <p className="text-sm font-medium text-slate-900">Session mastery</p>
        <p className="text-xs text-muted">Updates after each answer</p>
      </div>
    </div>
  );
}
