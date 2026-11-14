"use client";

import { Fragment } from "react";
import LumenChart from "./LumenChart";

interface CiteProps {
  /** Maps the answer's [n] to the number the reader sees. Absent while the answer is still streaming. */
  citationNumber?: Map<number, number>;
  citationLabel?: (n: number) => string | undefined;
  onCite?: (n: number, trigger: HTMLElement) => void;
}

function Citation({ n, citationNumber, citationLabel, onCite }: CiteProps & { n: number }) {
  if (!citationNumber) return <span className="cite is-pending" aria-hidden="true" />;
  const shown = citationNumber.get(n);
  if (!shown) return <span className="cite is-static">{n}</span>;
  const label = citationLabel?.(n);
  return (
    <button type="button" className="cite" onClick={(event) => onCite?.(n, event.currentTarget)} aria-label={`Source ${shown}${label ? `: ${label}` : ""}`}>
      {shown}
      {label && <span className="cite-tip" role="tooltip">{label}</span>}
    </button>
  );
}

function InlineText({ text, cite }: { text: string; cite: CiteProps }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\[\d+(?:,\s*\d+)*\])/g);
  const isCitation = (part: string | undefined) => part !== undefined && /^\[\d+(?:,\s*\d+)*\]$/.test(part);
  const nodes: React.ReactNode[] = [];
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (isCitation(part)) {
      // Keep the word before, the marks ([4][11] arrive as neighbours) and any punctuation after on
      // one line, so a line never starts with a lone citation.
      const marks = [part];
      while (parts[i + 1] === "" && isCitation(parts[i + 2])) { marks.push(parts[i + 2]); i += 2; }
      let lead = "";
      const previous = nodes[nodes.length - 1];
      if (typeof previous === "string") {
        const split = previous.match(/^([\s\S]*?)(\S*)\s*$/)!;
        nodes[nodes.length - 1] = split[1];
        lead = split[2];
      }
      let trail = "";
      if (parts[i + 1] && !isCitation(parts[i + 1]) && !parts[i + 1].startsWith("**")) {
        const split = parts[i + 1].match(/^(\S*)([\s\S]*)$/)!;
        trail = split[1];
        parts[i + 1] = split[2];
      }
      const numbers = marks.flatMap((mark) => mark.slice(1, -1).split(",").map((n) => Number(n.trim())));
      nodes.push(<span key={`c${i}`} className="cite-group">{lead}{numbers.map((n, k) => <Citation key={k} n={n} {...cite} />)}{trail}</span>);
    } else if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      nodes.push(<strong key={`b${i}`}>{part.slice(2, -2)}</strong>);
    } else if (part) {
      nodes.push(part);
    }
  }
  return <>{nodes.map((node, i) => (typeof node === "string" ? <Fragment key={`t${i}`}>{node}</Fragment> : node))}</>;
}

type Segment = { type: "text" | "chart" | "code"; raw: string; lang?: string };

function splitCodeBlocks(content: string): Segment[] {
  const segments: Segment[] = [];
  const fenceRe = /^```(\w*)\n([\s\S]*?)^```/gm;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = fenceRe.exec(content)) !== null) {
    if (match.index > lastIndex) segments.push({ type: "text", raw: content.slice(lastIndex, match.index) });
    const lang = match[1].toLowerCase();
    segments.push({ type: lang === "chart" ? "chart" : "code", raw: match[2], lang });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < content.length) segments.push({ type: "text", raw: content.slice(lastIndex) });
  return segments;
}

const NUMERIC_CELL = /^[-+−]?[$€£₹]?\s?\(?[\d.,]+\)?\s?(%|[kKmMbB]n?)?$/;

function parseMarkdownLines(text: string, cite: CiteProps): React.ReactNode[] {
  const lines = text.split("\n");
  const nodes: React.ReactNode[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  let table: string[][] = [];

  const flushList = () => {
    if (!list) return;
    const Tag = list.ordered ? "ol" : "ul";
    nodes.push(<Tag key={`list-${nodes.length}`} className="answer-list">{list.items.map((item, i) => <li key={i}><InlineText text={item} cite={cite} /></li>)}</Tag>);
    list = null;
  };

  const flushTable = () => {
    if (table.length >= 2) {
      const [headers, divider, ...rows] = table;
      if (divider && divider.every((cell) => /^:?-{3,}:?$/.test(cell.trim()))) {
        const numeric = headers.map((_, ci) => rows.length > 0 && rows.every((row) => !row[ci] || NUMERIC_CELL.test(row[ci].replace(/\*\*/g, "").trim())));
        nodes.push(
          <div className="answer-table-wrap" key={`table-${nodes.length}`}>
            <table className="answer-table">
              <thead><tr>{headers.map((cell, i) => <th key={i} className={numeric[i] ? "num" : undefined}><InlineText text={cell} cite={cite} /></th>)}</tr></thead>
              <tbody>{rows.map((row, ri) => <tr key={ri}>{headers.map((_, ci) => <td key={ci} className={numeric[ci] ? "num" : undefined}><InlineText text={row[ci] ?? ""} cite={cite} /></td>)}</tr>)}</tbody>
            </table>
          </div>,
        );
      } else {
        table.forEach((row, ri) => nodes.push(<p key={`tl-${nodes.length}-${ri}`}><InlineText text={row.join(" | ")} cite={cite} /></p>));
      }
    } else {
      table.forEach((row, ri) => nodes.push(<p key={`tl-${nodes.length}-${ri}`}><InlineText text={row.join(" | ")} cite={cite} /></p>));
    }
    table = [];
  };

  lines.forEach((line, index) => {
    if (/^\s*\|.+\|\s*$/.test(line)) {
      flushList();
      table.push(line.trim().slice(1, -1).split("|").map((cell) => cell.trim()));
      return;
    }
    flushTable();
    const bullet = line.match(/^\s*[-*•]\s+(.+)/);
    const numbered = line.match(/^\s*\d+[.)]\s+(.+)/);
    if (bullet || numbered) {
      const ordered = Boolean(numbered && !bullet);
      if (list && list.ordered !== ordered) flushList();
      if (!list) list = { ordered, items: [] };
      list.items.push((bullet ?? numbered)![1]);
      return;
    }
    flushList();
    if (!line.trim()) return;
    const heading = line.match(/^#{1,4}\s+(.+)/);
    if (heading) { nodes.push(<h3 key={`h-${index}`}><InlineText text={heading[1]} cite={cite} /></h3>); return; }
    nodes.push(<p key={`p-${index}`}><InlineText text={line} cite={cite} /></p>);
  });

  flushList();
  flushTable();
  return nodes;
}

/** While an answer streams, a code fence can be open: hold that block back until it closes,
 *  so a half-written chart never flashes up as raw JSON. */
function splitOpenFence(content: string): { settled: string; openLang?: string } {
  const fences = Array.from(content.matchAll(/^```(\w*)/gm));
  if (fences.length % 2 === 0) return { settled: content };
  const open = fences[fences.length - 1];
  return { settled: content.slice(0, open.index), openLang: open[1].toLowerCase() };
}

export default function AnswerContent({ content, streaming = false, ...cite }: { content: string; streaming?: boolean } & CiteProps) {
  const { settled, openLang } = streaming ? splitOpenFence(content) : { settled: content, openLang: undefined };
  const segments = splitCodeBlocks(settled);

  return (
    <div className="answer">
      {segments.map((segment, i) => {
        if (segment.type === "chart") {
          try {
            const parsed = JSON.parse(segment.raw.trim());
            if (parsed && Array.isArray(parsed.data) && parsed.data.length > 0) {
              return <LumenChart key={`chart-${i}`} type={parsed.type ?? "bar"} title={parsed.title} subtitle={parsed.subtitle} data={parsed.data} />;
            }
          } catch {
            // Malformed chart JSON falls through to a plain code block.
          }
          return <pre key={`chart-raw-${i}`} className="answer-code"><code>{segment.raw}</code></pre>;
        }
        if (segment.type === "code") return <pre key={`code-${i}`} className="answer-code"><code>{segment.raw}</code></pre>;
        return <Fragment key={`text-${i}`}>{parseMarkdownLines(segment.raw, cite)}</Fragment>;
      })}
      {openLang !== undefined && <p className="reading"><span className="shimmer">{openLang === "chart" ? "Drawing the chart…" : "Writing…"}</span></p>}    </div>
  );
}
