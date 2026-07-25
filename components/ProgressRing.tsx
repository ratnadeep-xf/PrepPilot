"use client";

import { PolarAngleAxis, RadialBar, RadialBarChart, ResponsiveContainer } from "recharts";

type ProgressRingProps = {
  masteryPct: number;
};

export default function ProgressRing({ masteryPct }: ProgressRingProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(masteryPct)));

  const data = [
    {
      name: "mastery",
      value: clamped,
      fill: "#18181b", // zinc-900 — matches app buttons
    },
  ];

  return (
    <div className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-white px-3 py-2">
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
              background={{ fill: "#e4e4e7" }}
              dataKey="value"
              cornerRadius={8}
            />
          </RadialBarChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="text-sm font-semibold text-zinc-900">{clamped}%</span>
        </div>
      </div>
      <div>
        <p className="text-sm font-medium text-zinc-900">Session mastery</p>
        <p className="text-xs text-zinc-500">Updates after each answer</p>
      </div>
    </div>
  );
}
