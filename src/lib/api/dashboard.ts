import type { AnalyticsResponse, DashboardResponse, HomeResponse } from "@/lib/api/contracts";
import { serverApiFetch } from "@/lib/api/client";

export async function getHomeData() {
  return serverApiFetch<HomeResponse>("/api/home");
}

export async function getDashboardData() {
  return serverApiFetch<DashboardResponse>("/api/dashboard");
}

export async function getAnalyticsData() {
  return serverApiFetch<AnalyticsResponse>("/api/analytics");
}
