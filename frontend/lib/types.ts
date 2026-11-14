export type DocumentStatus = "processing" | "ready" | "failed";

export interface Document {
  id: string;
  filename: string;
  uploaded_at: string;
  status: DocumentStatus;
  chunk_count?: number;
  page_count?: number;
  error_message?: string | null;
}

export interface Source {
  chunk_id: string;
  text: string;
  page_number: number | null;
  similarity_score: number;
  document_id?: string | null;
  document_name?: string | null;
  table_name?: string | null;
  verification?: "verified" | "inferred" | "text" | null;
  /** The [n] marker the answer uses for this excerpt. */
  citation?: number | null;
}

export interface ChartDataPoint { label: string; value: number; formattedValue?: string; }
export interface Chart { type?: "bar" | "line" | "donut" | "pie"; title?: string; subtitle?: string; data: ChartDataPoint[]; }

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
  verification?: "verified" | "inferred" | "text";
  chart?: Chart;
  pending?: boolean;
  /** Text is arriving; sources and actions appear when it finishes. */
  streaming?: boolean;
  /** The reader stopped the answer part-way. */
  stopped?: boolean;
  error?: boolean;
  created_at?: string;
}

export interface ChatResponse {
  conversation_id: string;
  answer: string;
  sources: Source[];
  verification?: "verified" | "inferred" | "text";
  chart?: Chart;
}

export interface ConversationHistory {
  conversation_id: string;
  document_id: string;
  document_ids?: string[];
  messages: ChatMessage[];
}

export interface Stats {
  total_documents: number;
  total_chunks: number;
  avg_similarity_last_10: number | null;
  total_queries: number;
}
