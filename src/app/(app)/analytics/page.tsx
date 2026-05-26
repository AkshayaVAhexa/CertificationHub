import { AnalyticsCharts } from "@/components/charts";
import { GlassPanel, SectionHeading } from "@/components/ui";
import { getAnalyticsData } from "@/lib/api/dashboard";

export default async function AnalyticsPage() {
  const data = await getAnalyticsData();

  return (
    <main className="space-y-6">
      <SectionHeading
        eyebrow="Leadership reporting"
        title="Near real-time visibility into participation, performance, utilization, and ROI"
        description="This analytics layer replaces fragmented reporting with a clear executive narrative across the certification drive lifecycle."
      />

      <GlassPanel className="p-6">
        <p className="max-w-3xl text-sm leading-6 text-slate-300">
          These dashboards are app-native for the MVP, but the structure mirrors the BRD reporting asks and
          is ready for downstream export to Power BI or scheduled summary pipelines.
        </p>
      </GlassPanel>

      <AnalyticsCharts funnel={data.funnel} trackTotals={data.track_totals} roi={data.roi} />
    </main>
  );
}
