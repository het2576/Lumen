"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, PanelLeftClose, PanelLeftOpen, Plus, Search, Trash2, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ApiError, deleteDocument } from "@/lib/api";
import { displayName, KIND_LABEL, sourceKind } from "@/lib/sources";
import type { ThemeChoice } from "@/lib/theme";
import type { Document } from "@/lib/types";
import AccountMenu from "./AccountMenu";
import KindIcon from "./KindIcon";
import Tip from "./Tip";
import { LumenMark } from "./icons";

interface Props {
  documents: Document[];
  activeIds: string[];
  onSelect: (document: Document) => void;
  onToggleActive: (document: Document) => void;
  onDeleted: (documentId: string) => void;
  onAddSource: () => void;
  onOpenPalette: () => void;
  loading: boolean;
  open: boolean;
  onClose: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  userEmail: string | null;
  onSignOut: () => void;
  theme: ThemeChoice;
  setTheme: (theme: ThemeChoice) => void;
}

function meta(document: Document): string {
  const kind = sourceKind(document.filename);
  if (document.status === "processing") return "Preparing for questions…";
  if (document.status === "failed") return "Couldn't be read";
  if (kind === "csv" || kind === "xlsx") return `Spreadsheet · ${KIND_LABEL[kind]}`;
  if (kind === "pdf") return document.page_count ? `${document.page_count} ${document.page_count === 1 ? "page" : "pages"}` : "PDF";
  return kind === "video" ? "YouTube transcript" : "Web page";
}

export default function Sidebar(props: Props) {
  const { documents, activeIds, onSelect, onToggleActive, onDeleted, onAddSource, onOpenPalette, loading, open, onClose, collapsed, onToggleCollapse, userEmail, onSignOut, theme, setTheme } = props;
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function handleDelete(document: Document) {
    setDeletingId(document.id);
    try {
      await deleteDocument(document.id);
      onDeleted(document.id);
      setPendingDeleteId(null);
      toast(`Deleted ${displayName(document.filename)}`);
    } catch (cause) {
      toast.error("Couldn't delete that source", { description: cause instanceof ApiError ? cause.message : "Try again in a moment." });
    } finally {
      setDeletingId(null);
    }
  }

  const inChat = documents.filter((document) => activeIds.includes(document.id));
  const rest = documents.filter((document) => !activeIds.includes(document.id));

  function row(document: Document) {
    const active = activeIds.includes(document.id);
    const ready = document.status === "ready";
    const name = displayName(document.filename);
    if (pendingDeleteId === document.id) {
      return (
        <motion.li layout key={document.id} className="doc-confirm" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <p>Delete <strong>{name}</strong>? Its conversations are deleted too.</p>
          <div>
            <button className="text-button" disabled={deletingId === document.id} onClick={() => setPendingDeleteId(null)}>Keep</button>
            <button className="danger-button" disabled={deletingId === document.id} onClick={() => handleDelete(document)}>{deletingId === document.id ? "Deleting…" : "Delete"}</button>
          </div>
        </motion.li>
      );
    }
    return (
      <motion.li layout="position" key={document.id} className={`doc ${active ? "is-active" : ""} is-${document.status}`} transition={{ type: "spring", stiffness: 500, damping: 40 }}>
        <button className="doc-main" onClick={() => ready && onSelect(document)} disabled={!ready} title={document.status === "failed" ? document.error_message ?? "This source couldn't be read." : ready ? `Ask about ${name} only` : name}>
          <KindIcon filename={document.filename} />
          <span className="doc-copy">
            <span className="doc-name">{name}</span>
            <span className="doc-meta">{meta(document)}</span>
            {document.status === "processing" && <span className="doc-progress" aria-hidden="true"><i /></span>}
            {document.status === "failed" && document.error_message && <span className="doc-reason">{document.error_message}</span>}
          </span>
        </button>
        <div className="doc-actions">
          {ready && (
            <Tip label={active ? "Remove from this chat" : "Include in this chat"} side="right">
              <button className={`doc-check ${active ? "is-on" : ""}`} role="checkbox" aria-checked={active} onClick={() => onToggleActive(document)} aria-label={`${active ? "Remove" : "Include"} ${name}`}>
                {active ? <Check size={13} strokeWidth={2.6} /> : <Plus size={14} />}
              </button>
            </Tip>
          )}
          <Tip label="Delete source" side="right">
            <button className="doc-delete" onClick={() => setPendingDeleteId(document.id)} aria-label={`Delete ${name}`}><Trash2 size={14} /></button>
          </Tip>
        </div>
      </motion.li>
    );
  }

  return (
    <aside className={`sidebar ${open ? "is-open" : ""} ${collapsed ? "is-collapsed" : ""}`} aria-label="Library">
      <div className="sidebar-head">
        <span className="brand"><LumenMark size={24} /><span className="brand-name">Lumen</span></span>
        <Tip label={collapsed ? "Expand library" : "Collapse library"} side="right">
          <button className="icon-button collapse-button" onClick={onToggleCollapse} aria-label={collapsed ? "Expand library" : "Collapse library"}>
            {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
          </button>
        </Tip>
        <button className="icon-button close-button" onClick={onClose} aria-label="Close library"><X size={18} /></button>
      </div>

      {collapsed ? (
        <div className="rail">
          <Tip label="Add a source" side="right"><button className="icon-button rail-add" onClick={onAddSource} aria-label="Add a source"><Plus size={17} /></button></Tip>
          <Tip label="Search  ⌘K" side="right"><button className="icon-button" onClick={onOpenPalette} aria-label="Search"><Search size={16} /></button></Tip>
          <span className="rail-sep" />
          {inChat.map((document) => <Tip key={document.id} label={displayName(document.filename)} side="right"><span><KindIcon filename={document.filename} size="sm" /></span></Tip>)}
          <div className="rail-foot"><AccountMenu compact email={userEmail} theme={theme} setTheme={setTheme} onSignOut={onSignOut} /></div>
        </div>
      ) : (
        <>
          <div className="sidebar-actions">
            <button className="primary-button add-button" onClick={onAddSource}><Plus size={16} strokeWidth={2.2} />Add source</button>
            <button className="search-button" onClick={onOpenPalette}><Search size={15} /><span>Search</span><kbd>⌘K</kbd></button>
          </div>

          <div className="sidebar-body">
            {loading && <div className="library-skeleton" aria-label="Loading your library"><i /><i /><i /><i /></div>}
            {!loading && documents.length === 0 && (
              <div className="library-empty">
                <p>Your library is empty.</p>
                <span>Add a PDF, spreadsheet or link, or drop files anywhere on this page.</span>
              </div>
            )}

            {inChat.length > 0 && (
              <section aria-labelledby="in-chat-heading">
                <h2 className="group-heading" id="in-chat-heading"><span className="live-dot" aria-hidden="true" />In this chat<span className="count">{inChat.length}</span></h2>
                <ul className="doc-list"><AnimatePresence initial={false}>{inChat.map(row)}</AnimatePresence></ul>
              </section>
            )}
            {rest.length > 0 && (
              <section aria-labelledby="library-heading">
                <h2 className="group-heading" id="library-heading">Library<span className="count">{rest.length}</span></h2>
                <ul className="doc-list"><AnimatePresence initial={false}>{rest.map(row)}</AnimatePresence></ul>
              </section>
            )}
          </div>

          <footer className="sidebar-foot">
            <AccountMenu email={userEmail} theme={theme} setTheme={setTheme} onSignOut={onSignOut} />
          </footer>
        </>
      )}
    </aside>
  );
}
