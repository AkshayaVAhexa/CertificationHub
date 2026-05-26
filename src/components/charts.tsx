"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { GlassPanel } from "@/components/ui";

type AnalyticsChartsProps = {
  funnel: Array<{ name: string; registrations?: number; passed?: number; vouchers?: number }>;
  trackTotals: Array<{ name: string; total?: number }>;
  roi: Array<{ name: string; roi?: number; utilization?: number }>;
};

export function AnalyticsCharts({ funnel, trackTotals, roi }: AnalyticsChartsProps) {
  const normalizedFunnel = funnel.map((item) => ({
    name: item.name,
    registrations: item.registrations ?? 0,
    passed: item.passed ?? 0,
    vouchers: item.vouchers ?? 0,
  }));

  const normalizedTrackTotals = trackTotals.map((item) => ({
    name: item.name,
    total: item.total ?? 0,
  }));

  const normalizedRoi = roi.map((item) => ({
    name: item.name,
    roi: item.roi ?? 0,
    utilization: item.utilization ?? 0,
  }));

  return (
    <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
      <GlassPanel className="p-6">
        <p className="text-sm font-medium text-slate-300">Drive funnel</p>
        <div className="mt-4 h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={normalizedFunnel}>
              <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
              <XAxis dataKey="name" stroke="#cbd5e1" tickLine={false} axisLine={false} />
              <YAxis stroke="#cbd5e1" tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{
                  background: "rgba(15, 23, 42, 0.92)",
                  border: "1px solid rgba(255,255,255,0.08)",
                  borderRadius: 18,
                }}
              />
              <Legend />
              <Bar dataKey="registrations" fill="#38bdf8" radius={[12, 12, 0, 0]} />
              <Bar dataKey="passed" fill="#34d399" radius={[12, 12, 0, 0]} />
              <Bar dataKey="vouchers" fill="#a78bfa" radius={[12, 12, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </GlassPanel>

      <GlassPanel className="p-6">
        <p className="text-sm font-medium text-slate-300">Track distribution</p>
        <div className="mt-4 h-80">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Tooltip
                contentStyle={{
                  background: "rgba(15, 23, 42, 0.92)",
                  border: "1px solid rgba(255,255,255,0.08)",
                  borderRadius: 18,
                }}
              />
              <Pie
                data={normalizedTrackTotals}
                dataKey="total"
                nameKey="name"
                innerRadius={72}
                outerRadius={108}
                strokeWidth={0}
                fill="#38bdf8"
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </GlassPanel>

      <GlassPanel className="p-6 xl:col-span-2">
        <p className="text-sm font-medium text-slate-300">ROI and utilization</p>
        <div className="mt-4 h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={normalizedRoi}>
              <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
              <XAxis dataKey="name" stroke="#cbd5e1" tickLine={false} axisLine={false} />
              <YAxis stroke="#cbd5e1" tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{
                  background: "rgba(15, 23, 42, 0.92)",
                  border: "1px solid rgba(255,255,255,0.08)",
                  borderRadius: 18,
                }}
              />
              <Legend />
              <Bar dataKey="roi" fill="#fb7185" radius={[12, 12, 0, 0]} />
              <Bar dataKey="utilization" fill="#fbbf24" radius={[12, 12, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </GlassPanel>
    </div>
  );
}
