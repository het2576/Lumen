"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";
import { ApiError, uploadDocument, uploadUrl, uploadYoutube } from "./api";
import type { Document } from "./types";

export const ACCEPTED_SUFFIXES = [".pdf", ".csv", ".xlsx"];
export const ACCEPT_ATTR = ".pdf,.csv,.xlsx,application/pdf,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const MAX_BYTES = 25 * 1024 * 1024;

function isYouTubeUrl(url: string): boolean {
  try {
    return ["www.youtube.com", "youtube.com", "youtu.be", "m.youtube.com"].includes(new URL(url).hostname);
  } catch {
    return false;
  }
}

function placeholder(id: string, filename: string): Document {
  return { id, filename, status: "processing", uploaded_at: new Date().toISOString() };
}

/** One upload path for the dialog, the page-wide drop target and the first-run screen. */
export function useUploader(onQueued: (document: Document) => void) {
  const [busy, setBusy] = useState(0);

  const sendFiles = useCallback((files: FileList | File[] | null) => {
    if (!files) return;
    Array.from(files).forEach(async (file) => {
      const name = file.name;
      if (!ACCEPTED_SUFFIXES.some((suffix) => name.toLowerCase().endsWith(suffix))) {
        toast.error(`${name} can't be added`, { description: "Lumen reads PDF, CSV and XLSX files." });
        return;
      }
      if (file.size > MAX_BYTES) {
        toast.error(`${name} is too large`, { description: "Files can be up to 25 MB." });
        return;
      }
      setBusy((count) => count + 1);
      const id = toast.loading(`Uploading ${name}`);
      try {
        const { document_id } = await uploadDocument(file);
        onQueued(placeholder(document_id, name));
        toast.success(`${name} uploaded`, { id, description: "Preparing it for questions. It joins this chat when ready." });
      } catch (cause) {
        toast.error(`${name} wasn't uploaded`, { id, description: cause instanceof ApiError ? cause.message : "Check your connection and try again." });
      } finally {
        setBusy((count) => count - 1);
      }
    });
  }, [onQueued]);

  const sendUrl = useCallback(async (raw: string): Promise<boolean> => {
    const value = raw.trim();
    if (!value) return false;
    setBusy((count) => count + 1);
    try {
      const youtube = isYouTubeUrl(value);
      const { document_id } = await (youtube ? uploadYoutube : uploadUrl)(value);
      let label = value;
      try { label = youtube ? `YT · ${value}` : `Web · ${new URL(value).hostname}`; } catch { /* keep the raw value */ }
      onQueued(placeholder(document_id, label));
      toast.success(youtube ? "Video added" : "Page added", { description: "Preparing it for questions. It joins this chat when ready." });
      return true;
    } catch (cause) {
      toast.error("That link couldn't be added", { description: cause instanceof ApiError ? cause.message : "Check the address and try again." });
      return false;
    } finally {
      setBusy((count) => count - 1);
    }
  }, [onQueued]);

  return { sendFiles, sendUrl, busy: busy > 0 };
}
