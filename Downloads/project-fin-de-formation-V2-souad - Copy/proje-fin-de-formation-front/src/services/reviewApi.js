/**
 * Review API Service — Person 5 Module
 * Connects to /generate-review, /review, /export endpoints
 */
import apiClient from "@/lib/apiClient";

/**
 * Generate a new press review (triggers scraping + NLP pipeline)
 */
export async function generateReview(sport = null) {
  const url = sport ? `/generate-review?sport=${encodeURIComponent(sport)}` : "/generate-review";
  const { data } = await apiClient.post(url);
  return data;
}

/**
 * Get the latest generated review
 */
export async function fetchLatestReview(sport = null) {
  const url = sport ? `/review?sport=${encodeURIComponent(sport)}` : "/review";
  const { data } = await apiClient.get(url);
  return data;
}

/**
 * Get review generation history
 */
export async function fetchReviewHistory() {
  const { data } = await apiClient.get("/review/history");
  return data;
}

/**
 * Export review as PDF and get download URL
 */
export async function exportReviewPDF() {
  const { data } = await apiClient.get("/export/pdf");
  return data;
}

/**
 * Export review as Excel
 */
export async function exportReviewExcel() {
  const { data } = await apiClient.get("/export/excel");
  return data;
}

/**
 * Export review as CSV
 */
export async function exportReviewCSV() {
  const { data } = await apiClient.get("/export/csv");
  return data;
}

/**
 * Export all formats as ZIP
 */
export async function exportReviewAll() {
  const { data } = await apiClient.get("/export/all");
  return data;
}

/**
 * Get export history
 */
export async function fetchExportHistory() {
  const { data } = await apiClient.get("/export/history");
  return data;
}

/**
 * Update an article's summary manually
 */
export async function updateArticleSummary(articleId, summary) {
  const { data } = await apiClient.put(`/articles/${articleId}/summary`, { summary });
  return data;
}

/**
 * Download an exported file directly
 */
export function getDownloadUrl(filename) {
  const baseURL = apiClient.defaults.baseURL || "http://127.0.0.1:8000/api/v1";
  return `${baseURL}/export/download/${filename}`;
}
