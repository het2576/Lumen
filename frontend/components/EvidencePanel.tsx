"use client";

import { useEffect, useRef } from "react";
import { displayName, sourceLocation } from "@/lib/sources";
import type { Source } from "@/lib/types";
import { ChevronLeft, ChevronRight, Quote, X } from "lucide-react";
import KindIcon from "./KindIcon";
import Tip from "./Tip";

export interface EvidenceState {
  messageId: string;
  sources: Source[];
  index: number;
  /** The citation or chip that opened the panel; focus goes back to it on close. */
  trigger?: HTMLElement | null;
}

interface Props {
  evidence: EvidenceState | null;
  onChange: (evidence: EvidenceState) => void;
  onClose: () => void;
}

export default function EvidencePanel({ evidence, onChange, onClose }: Props) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const isOpen = Boolean(evidence);
  const messageId = evidence?.messageId;

  // Move focus in when the panel opens for an answer, and back to what opened it when it closes.
  useEffect(() => {
    if (!isOpen) {
      const trigger = triggerRef.current;
      triggerRef.current = null;
      if (trigger?.isConnected) trigger.focus();
      return;
    }
    headingRef.current?.focus({ preventScroll: true });
  }, [isOpen, messageId]);

  useEffect(() => {
    if (evidence?.trigger) triggerRef.current = evidence.trigger;
  }, [evidence?.trigger]);

  useEffect(() => {
    if (!isOpen) return;
    const card = listRef.current?.querySelector<HTMLElement>(".evidence-card.is-focused");
    card?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [isOpen, evidence?.index, messageId]);

  useEffect(() => {
    if (!isOpen) return;
    function onKey(event: KeyboardEvent) { if (event.key === "Escape") onClose(); }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!evidence) return null;
  const { sources, index } = evidence;
  const go = (next: number) => onChange({ ...evidence, index: (next + sources.length) % sources.length, trigger: undefined });

  return (
    <>
      <div className="evidence-scrim" onClick={onClose} aria-hidden="true" />
      <aside className="evidence" aria-labelledby="evidence-heading">
        <header className="evidence-head">
          <div>
            <h2 id="evidence-heading" ref={headingRef} tabIndex={-1}><Quote size={16} aria-hidden="true" />Evidence</h2>
            <p>Source {index + 1} of {sources.length}</p>
          </div>
          <div className="evidence-nav">
            <Tip label="Previous source" side="bottom"><button className="icon-button" onClick={() => go(index - 1)} disabled={sources.length < 2} aria-label="Previous source"><ChevronLeft size={17} /></button></Tip>
            <Tip label="Next source" side="bottom"><button className="icon-button" onClick={() => go(index + 1)} disabled={sources.length < 2} aria-label="Next source"><ChevronRight size={17} /></button></Tip>
            <Tip label="Close  Esc" side="bottom"><button className="icon-button" onClick={onClose} aria-label="Close evidence"><X size={17} /></button></Tip>
          </div>
        </header>

        <ol className="evidence-list" ref={listRef}>
          {sources.map((source, i) => {
            const focused = i === index;
            const verified = source.verification === "verified";
            return (
              <li key={source.chunk_id} className={`evidence-card ${focused ? "is-focused" : ""}`}>
                <button className="evidence-card-head" onClick={() => onChange({ ...evidence, index: i, trigger: undefined })} aria-expanded={focused}>
                  <span className="evidence-tab">{i + 1}</span>
                  {source.document_name && <KindIcon filename={source.document_name} size="sm" />}
                  <span className="evidence-title">
                    <strong>{source.document_name ? displayName(source.document_name) : "Excerpt"}</strong>
                    <span>{sourceLocation(source)}</span>
                  </span>
                  {verified
                    ? <span className="evidence-score is-verified">Calculated</span>
                    : <span className="evidence-score" title="How closely this passage matches your question">{Math.round(source.similarity_score * 100)}%</span>}
                </button>
                <blockquote className="evidence-text">{source.text}</blockquote>
              </li>
            );
          })}
        </ol>

        <p className="evidence-foot">A citation shows where an answer came from. Read the passage to confirm it says what the answer claims.</p>
      </aside>
    </>
  );
}
