/**
 * Dashboard API Service — Person 5 Module
 * Connects to /dashboard-data, /dashboard/analytics, /dashboard-kpis
 */
import apiClient from "@/lib/apiClient";

/**
 * Fetch complete dashboard data (KPIs + charts + filters)
 */
export async function fetchDashboardData() {
  const { data } = await apiClient.get("/dashboard-data");
  return data;
}

/**
 * Fetch dashboard analytics with optional filters
 */
export async function fetchDashboardAnalytics(filters = {}) {
  const params = {};
  if (filters.sport) params.sport = filters.sport;
  if (filters.source) params.source = filters.source;
  if (filters.date_from) params.date_from = filters.date_from;
  if (filters.date_to) params.date_to = filters.date_to;

  const { data } = await apiClient.get("/dashboard/analytics", { params });
  return data;
}

/**
 * Fetch KPI cards only (fast endpoint)
 */
export async function fetchDashboardKPIs() {
  const { data } = await apiClient.get("/dashboard-kpis");
  return data;
}

/**
 * Fetch filtered dashboard data
 */
export async function fetchFilteredDashboard(filters = {}) {
  const params = {};
  if (filters.source) params.source = filters.source;
  if (filters.sport) params.sport = filters.sport;

  const { data } = await apiClient.get("/dashboard-data/filtered", { params });
  return data;
}

/**
 * Fetch news articles
 */
export async function fetchNews() {
  const { data } = await apiClient.get("/dashboard/news");
  return data;
}

/**
 * Fetch sources with credibility
 */
export async function fetchSources() {
  const { data } = await apiClient.get("/dashboard/sources");
  return data;
}
