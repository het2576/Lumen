import type { Document, Source } from "./types";

/** [1], [12] or [2, 3]: how answers cite the excerpts they drew on. */
export const CITATION_RE = /\[(\d+(?:,\s*\d+)*)\]/g;

export type SourceKind = "pdf" | "csv" | "xlsx" | "web" | "video";

export function sourceKind(filename: string): SourceKind {
  const name = filename.toLowerCase();
  if (name.startsWith("yt ·") || name.includes("youtube")) return "video";
  if (name.startsWith("web ·")) return "web";
  if (name.endsWith(".csv")) return "csv";
  if (name.endsWith(".xlsx")) return "xlsx";
  if (name.endsWith(".pdf")) return "pdf";
  return "web";
}

export const KIND_LABEL: Record<SourceKind, string> = { pdf: "PDF", csv: "CSV", xlsx: "XLSX", web: "Web", video: "Video" };

/** "Web · example.com" → "example.com", "YT · abc" → "YouTube · abc", files keep their name. */
export function displayName(filename: string): string {
  if (filename.startsWith("Web · ")) return filename.slice(6);
  if (filename.startsWith("YT · ")) return `YouTube · ${filename.slice(5)}`;
  return filename;
}

export function isTabular(document: Document): boolean {
  const kind = sourceKind(document.filename);
  return kind === "csv" || kind === "xlsx";
}

const UUID_NAME = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function sourceLocation(source: Source): string {
  // CSVs ingested through the job queue were named after their temporary file (a document id).
  if (source.table_name) return UUID_NAME.test(source.table_name) ? "Table" : source.table_name;
  if (source.page_number != null) return `p. ${source.page_number}`;
  return "Excerpt";
}

/**
 * Put sources in the order the answer first cites them and number them 1…n, so the reader sees
 * [1], [2], [3] instead of the retrieval positions the model was given ([7], [2], [11]).
 */
export function orderSources(answer: string, sources: Source[]): { ordered: Source[]; displayNumber: Map<number, number> } {
  const firstSeen = new Map<number, number>();
  for (const match of Array.from(answer.matchAll(CITATION_RE))) {
    match[1].split(",").forEach((part, offset) => {
      const n = Number(part.trim());
      if (!firstSeen.has(n)) firstSeen.set(n, (match.index ?? 0) + offset / 10);
    });
  }
  const rank = (source: Source) => (source.citation != null && firstSeen.has(source.citation) ? firstSeen.get(source.citation)! : Number.MAX_SAFE_INTEGER);
  const ordered = sources.map((source, index) => ({ source, index }))
    .sort((a, b) => rank(a.source) - rank(b.source) || a.index - b.index)
    .map(({ source }) => source);
  const displayNumber = new Map<number, number>();
  ordered.forEach((source, index) => { if (source.citation != null) displayNumber.set(source.citation, index + 1); });
  return { ordered, displayNumber };
}
