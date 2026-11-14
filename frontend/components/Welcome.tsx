"use client";

import { motion } from "framer-motion";
import { BarChart3, Calculator, GitCompareArrows, Hash, Layers, Lightbulb, ListChecks, ListOrdered, MessageSquareQuote, Newspaper, PlayCircle, ScanSearch, Table2, TrendingUp, type LucideIcon } from "lucide-react";
import { displayName, isTabular, KIND_LABEL, sourceKind } from "@/lib/sources";
import type { Document } from "@/lib/types";
import KindIcon from "./KindIcon";

type Suggestion = { Icon: LucideIcon; title: string; hint: string; prompt: string };

function suggestionsFor(documents: Document[]): Suggestion[] {
  if (documents.length > 1) {
    return [
      { Icon: GitCompareArrows, title: "Compare them", hint: "Where they agree and where they differ", prompt: "What do these sources agree on, and where do they differ?" },
      { Icon: Layers, title: "Summarize each", hint: "Two sentences per source", prompt: "Summarize each source in two sentences" },
      { Icon: ScanSearch, title: "Find common ground", hint: "Themes that run through all of them", prompt: "What themes appear in every source?" },
      { Icon: Lightbulb, title: "What stands out", hint: "The most important findings overall", prompt: "What are the most important findings across these sources?" },
    ];
  }
  const [document] = documents;
  if (isTabular(document)) {
    return [
      { Icon: Table2, title: "Overview", hint: "What the table contains", prompt: "Give me an overview of this table" },
      { Icon: Calculator, title: "Totals and averages", hint: "Calculated, not estimated", prompt: "What are the totals and averages of the main numeric columns?" },
      { Icon: TrendingUp, title: "Top rows", hint: "Which rows have the highest values", prompt: "Which rows have the highest values?" },
      { Icon: BarChart3, title: "Chart it", hint: "Plot the main figures", prompt: "Chart the main figures" },
    ];
  }
  const kind = sourceKind(document.filename);
  if (kind === "video") {
    return [
      { Icon: PlayCircle, title: "What it's about", hint: "The video in a few lines", prompt: "What is this video about?" },
      { Icon: ListOrdered, title: "Main points", hint: "In the order they come up", prompt: "List the main points in order" },
      { Icon: MessageSquareQuote, title: "Claims made", hint: "What the speaker argues", prompt: "What claims does the speaker make?" },
      { Icon: Lightbulb, title: "Takeaways", hint: "What to remember", prompt: "What are the key takeaways?" },
    ];
  }
  if (kind === "web") {
    return [
      { Icon: Newspaper, title: "Main argument", hint: "What the page is saying", prompt: "What is the main argument of this page?" },
      { Icon: ListChecks, title: "Five bullets", hint: "A quick summary", prompt: "Summarize it in five bullet points" },
      { Icon: ScanSearch, title: "Evidence", hint: "What backs the claims up", prompt: "What evidence does it give?" },
      { Icon: Hash, title: "Facts and figures", hint: "Numbers, names and dates", prompt: "List the facts, numbers and dates it mentions" },
    ];
  }
  return [
    { Icon: ListChecks, title: "Key points", hint: "A short brief with citations", prompt: "Summarize the key points" },
    { Icon: Hash, title: "Facts and figures", hint: "Numbers, names and dates", prompt: "List the important facts, numbers and dates" },
    { Icon: Lightbulb, title: "One-minute briefing", hint: "Explained in plain words", prompt: "Explain it as a one-minute briefing" },
    { Icon: ScanSearch, title: "Risks and open questions", hint: "What's uncertain or missing", prompt: "What risks or open questions does it raise?" },
  ];
}

function metaFor(document: Document): string {
  const kind = sourceKind(document.filename);
  if (kind === "pdf" && document.page_count) return `${document.page_count} pages`;
  if (kind === "csv" || kind === "xlsx") return "Spreadsheet";
  return kind === "video" ? "Transcript" : KIND_LABEL[kind];
}

/** The active sources drawn as a fanned stack of index cards, one line already highlighted. */
function SourceStack({ documents }: { documents: Document[] }) {
  const cards = documents.slice(0, 3);
  const spread = cards.length === 1 ? [0] : cards.length === 2 ? [-7, 6] : [-10, 0, 9];
  return (
    <div className={`stack stack-${cards.length}`} aria-hidden="true">
      {cards.map((document, index) => (
        <motion.div
          key={document.id}
          className="stack-card"
          initial={{ opacity: 0, y: 18, rotate: 0 }}
          animate={{ opacity: 1, y: 0, rotate: spread[index], x: spread[index] * 7 }}
          transition={{ type: "spring", stiffness: 220, damping: 22, delay: 0.08 * index }}
          style={{ zIndex: index === cards.length - 1 ? 3 : index }}
        >
          <div className="stack-card-head">
            <KindIcon filename={document.filename} size="sm" />
            <span>{metaFor(document)}</span>
          </div>
          <p className="stack-card-name">{displayName(document.filename)}</p>
          <div className="stack-lines">
            <i style={{ width: "92%" }} /><i style={{ width: "78%" }} /><i className="is-marked" style={{ width: "64%" }} /><i style={{ width: "86%" }} /><i style={{ width: "48%" }} />
          </div>
        </motion.div>
      ))}
      {documents.length > 3 && <span className="stack-more">+{documents.length - 3}</span>}
    </div>
  );
}

export default function Welcome({ documents, onAsk }: { documents: Document[]; onAsk: (prompt: string) => void }) {
  const tabular = documents.some(isTabular);
  return (
    <div className="welcome">
      <SourceStack documents={documents} />
      <motion.h2 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.15, ease: [0.2, 0.8, 0.2, 1] }}>
        What would you like to <span className="swipe">find out</span>?
      </motion.h2>
      <motion.p className="welcome-lede" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
        {documents.length > 1 ? `Ask across ${documents.length} sources at once. ` : "Ask in plain words. "}
        Every answer points to the passage it came from{tabular ? ", and spreadsheet figures are calculated, not estimated" : ""}.
      </motion.p>
      <ul className="suggestions">
        {suggestionsFor(documents).map(({ Icon, title, hint, prompt }, index) => (
          <motion.li key={prompt} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 + index * 0.05, duration: 0.35 }}>
            <button onClick={() => onAsk(prompt)}>
              <span className="suggestion-icon"><Icon size={17} strokeWidth={1.8} /></span>
              <span className="suggestion-copy"><strong>{title}</strong><span>{hint}</span></span>
            </button>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}
