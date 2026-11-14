"use client";

import { motion } from "framer-motion";
import { AlertTriangle, Check, CircleCheck, Copy, RotateCcw, TriangleAlert } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { CITATION_RE, displayName, orderSources, sourceLocation } from "@/lib/sources";
import type { ChatMessage } from "@/lib/types";
import AnswerContent from "./AnswerContent";
import type { EvidenceState } from "./EvidencePanel";
import KindIcon from "./KindIcon";
import LumenChart from "./LumenChart";
import Tip from "./Tip";
import { LumenMark } from "./icons";

interface Props {
  message: ChatMessage;
  canRetry: boolean;
  onRetry: () => void;
  onOpenEvidence: (evidence: EvidenceState) => void;
  /** Which of this answer's sources the evidence panel is showing, if any. */
  activeEvidence: number | null;
}

/** Shown until the first words arrive: what Lumen is doing and for how long. */
function Thinking() {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const start = performance.now();
    const timer = window.setInterval(() => setElapsed((performance.now() - start) / 1000), 100);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <div className="thinking" role="status">
      <div className="thinking-head">
        <span className="shimmer">{elapsed < 2.5 ? "Searching your sources" : "Reading the passages"}</span>
        <span className="thinking-time">{elapsed.toFixed(1)}s</span>
      </div>
      <div className="thinking-lines" aria-hidden="true"><i /><i /><i /></div>
    </div>
  );
}

export default function MessageBubble({ message, canRetry, onRetry, onOpenEvidence, activeEvidence }: Props) {
  const [copied, setCopied] = useState(false);
  const sources = message.sources;
  const { ordered, displayNumber } = useMemo(() => orderSources(message.content, sources ?? []), [message.content, sources]);

  if (message.role === "user") {
    return (
      <motion.div className="turn-question" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
        <p>{message.content}</p>
      </motion.div>
    );
  }

  const settled = !message.pending && !message.streaming;
  const open = (index: number, trigger?: HTMLElement | null) => onOpenEvidence({ messageId: message.id, sources: ordered, index, trigger: trigger ?? null });

  async function copy() {
    const plain = message.content.replace(CITATION_RE, "").replace(/[ \t]+\n/g, "\n").trim();
    try {
      await navigator.clipboard.writeText(plain);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard can be blocked (insecure origin, denied permission); the button just stays as is.
    }
  }

  const verified = message.verification === "verified";
  const inferred = message.verification === "inferred";
  let status: React.ReactNode = null;
  if (message.error) status = <span className="badge is-error"><AlertTriangle size={12} />Didn&apos;t finish</span>;
  else if (message.streaming) status = <span className="badge is-live"><i />Writing</span>;
  else if (message.pending) status = null;
  else if (message.stopped) status = <span className="badge">Stopped</span>;
  else if (verified) status = <Tip label="Lumen calculated these numbers from the table itself."><span className="badge is-verified"><CircleCheck size={12} />Calculated from the table</span></Tip>;
  else if (inferred) status = <Tip label="Drawn from figures quoted in the text. Check them against the passages."><span className="badge is-caution"><TriangleAlert size={12} />Check the chart figures</span></Tip>;
  else if (ordered.length) status = <span className="badge">{ordered.length} {ordered.length === 1 ? "passage" : "passages"} cited</span>;

  return (
    <motion.div className={`turn-answer ${message.streaming ? "is-streaming" : ""} ${message.error ? "is-error" : ""}`} aria-busy={!settled} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
      <div className="answer-head">
        <span className="answer-avatar"><LumenMark size={17} /></span>
        <span className="answer-name">Lumen</span>
        {status}
      </div>

      <div className="answer-body">
        {message.pending ? (
          <Thinking />
        ) : message.error ? (
          <p className="answer-error">{message.content}</p>
        ) : (
          <AnswerContent
            content={message.content}
            streaming={message.streaming}
            citationNumber={settled ? displayNumber : undefined}
            citationLabel={(n) => {
              const index = displayNumber.get(n);
              const source = index ? ordered[index - 1] : undefined;
              return source ? `${source.document_name ? displayName(source.document_name) : "Source"} · ${sourceLocation(source)}` : undefined;
            }}
            onCite={(n, trigger) => { const index = displayNumber.get(n); if (index) open(index - 1, trigger); }}
          />
        )}
        {message.chart && <LumenChart type={message.chart.type} title={message.chart.title} subtitle={message.chart.subtitle} data={message.chart.data} />}
        {message.stopped && <p className="answer-note">You stopped this answer. Ask again for the full version.</p>}

        {settled && ordered.length > 0 && (
          <div className="sources">
            <p className="sources-label">Sources</p>
            <ol className="source-cards">
              {ordered.map((source, index) => (
                <li key={source.chunk_id}>
                  <button className={`source-card ${activeEvidence === index ? "is-open" : ""}`} onClick={(event) => open(index, event.currentTarget)} aria-label={`Open source ${index + 1}: ${source.document_name ?? "excerpt"}, ${sourceLocation(source)}`}>
                    <span className="source-card-top">
                      <b>{index + 1}</b>
                      {source.document_name && <KindIcon filename={source.document_name} size="sm" />}
                      <span className="source-card-loc">{sourceLocation(source)}</span>
                    </span>
                    <span className="source-card-name">{source.document_name ? displayName(source.document_name) : "Excerpt"}</span>
                    <span className="source-card-text">{source.verification === "verified" ? "Figures calculated from this table" : source.text}</span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        )}

        {settled && (
          <div className="answer-actions">
            {!message.error && (
              <Tip label={copied ? "Copied" : "Copy answer"}>
                <button className="icon-button" onClick={copy} aria-label="Copy answer">{copied ? <Check size={15} /> : <Copy size={15} />}</button>
              </Tip>
            )}
            {message.error ? (
              <button className="ghost-button" onClick={onRetry} disabled={!canRetry}><RotateCcw size={14} />Try again</button>
            ) : (
              <Tip label="Ask again">
                <button className="icon-button" onClick={onRetry} disabled={!canRetry} aria-label="Ask again"><RotateCcw size={15} /></button>
              </Tip>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}
