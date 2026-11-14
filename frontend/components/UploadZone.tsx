"use client";

import { ArrowRight, Link2, UploadCloud } from "lucide-react";
import { useRef, useState } from "react";
import { ACCEPT_ATTR } from "@/lib/useUploader";

interface Props {
  sendFiles: (files: FileList | null) => void;
  sendUrl: (url: string) => Promise<boolean>;
  busy: boolean;
  /** Called after files or a link were handed over, e.g. to close a dialog. */
  onSent?: () => void;
  autoFocusLink?: boolean;
}

export default function UploadZone({ sendFiles, sendUrl, busy, onSent, autoFocusLink }: Props) {
  const [dragOver, setDragOver] = useState(false);
  const [url, setUrl] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleUrl(event: React.FormEvent) {
    event.preventDefault();
    if (await sendUrl(url)) { setUrl(""); onSent?.(); }
  }

  return (
    <div className="upload">
      <button
        type="button"
        className={`dropzone ${dragOver ? "is-over" : ""}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => { event.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(event) => { event.preventDefault(); event.stopPropagation(); setDragOver(false); sendFiles(event.dataTransfer.files); onSent?.(); }}
      >
        <span className="dropzone-art" aria-hidden="true">
          <span className="dropzone-sheet s1" /><span className="dropzone-sheet s2" />
          <span className="dropzone-icon"><UploadCloud size={22} strokeWidth={1.7} /></span>
        </span>
        <strong>{dragOver ? "Drop to add" : "Drop files here or browse"}</strong>
        <small>PDF, CSV or XLSX · up to 25 MB each · several at once</small>
      </button>
      <input ref={inputRef} type="file" multiple accept={ACCEPT_ATTR} hidden onChange={(event) => { sendFiles(event.target.files); event.currentTarget.value = ""; onSent?.(); }} />

      <div className="upload-or"><span>or add a link</span></div>
      <form className="link-form" onSubmit={handleUrl}>
        <Link2 size={16} aria-hidden="true" />
        <input type="url" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="Paste a web page or YouTube link" aria-label="Web page or YouTube link" required autoFocus={autoFocusLink} />
        <button type="submit" disabled={!url.trim() || busy} aria-label="Add link"><ArrowRight size={16} /></button>
      </form>
    </div>
  );
}
