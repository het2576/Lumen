"use client";

import * as Menu from "@radix-ui/react-dropdown-menu";
import { motion } from "framer-motion";
import { ArrowUp, ChevronDown, Library, Plus, Square, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ApiError, getConversationMessages, streamChatMessage } from "@/lib/api";
import { displayName } from "@/lib/sources";
import type { ChatMessage, Document } from "@/lib/types";
import type { EvidenceState } from "./EvidencePanel";
import KindIcon from "./KindIcon";
import MessageBubble from "./MessageBubble";
import Tip from "./Tip";
import UploadZone from "./UploadZone";
import Welcome from "./Welcome";
import { LumenMark } from "./icons";

interface Props {
  documents: Document[];
  hasLibrary: boolean;
  onRemoveDocument: (document: Document) => void;
  onOpenLibrary: () => void;
  onAddSource: () => void;
  uploader: { sendFiles: (files: FileList | null) => void; sendUrl: (url: string) => Promise<boolean>; busy: boolean };
  onOpenEvidence: (evidence: EvidenceState) => void;
  evidence: EvidenceState | null;
  resetSignal: number;
}

export default function ChatPanel({ documents, hasLibrary, onRemoveDocument, onOpenLibrary, onAddSource, uploader, onOpenEvidence, evidence, resetSignal }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [conversationId, setConversationId] = useState<string>();
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const threadRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const stickToBottom = useRef(true);
  const initialResetSignal = useRef(resetSignal);
  const primaryDocument = documents[0];
  const documentIds = documents.map((document) => document.id);
  const sessionKey = documentIds.slice().sort().join(":");

  function resizeInput() {
    const element = inputRef.current;
    if (!element) return;
    element.style.height = "auto";
    element.style.height = `${Math.min(element.scrollHeight, 200)}px`;
  }

  useEffect(() => {
    let cancelled = false;
    abortRef.current?.abort();
    setMessages([]); setConversationId(undefined);
    if (!sessionKey) return () => { cancelled = true; };
    let saved: string | null = null;
    try { saved = window.localStorage.getItem(`lumen:conversation:${sessionKey}`); } catch { /* storage unavailable */ }
    if (!saved) return () => { cancelled = true; };
    setRestoring(true);
    getConversationMessages(saved)
      .then((history) => {
        if (cancelled) return;
        const restoredIds = history.document_ids ?? [history.document_id];
        if (restoredIds.slice().sort().join(":") !== sessionKey) throw new Error("Conversation belongs to different sources.");
        setConversationId(history.conversation_id);
        setMessages(history.messages.map((message) => ({ ...message, role: message.role === "user" ? "user" : "assistant" })));
      })
      .catch(() => { try { window.localStorage.removeItem(`lumen:conversation:${sessionKey}`); } catch { /* ignore */ } })
      .finally(() => { if (!cancelled) setRestoring(false); });
    return () => { cancelled = true; };
  }, [sessionKey]);

  useEffect(() => {
    if (initialResetSignal.current === resetSignal) return;
    initialResetSignal.current = resetSignal;
    abortRef.current?.abort();
    try { if (sessionKey) window.localStorage.removeItem(`lumen:conversation:${sessionKey}`); } catch { /* ignore */ }
    setMessages([]); setConversationId(undefined); setInput("");
    inputRef.current?.focus();
  }, [resetSignal, sessionKey]);

  // Follow new text only while the reader is at the bottom; scrolling up to reread stops it.
  useEffect(() => {
    const thread = threadRef.current;
    if (!thread || !stickToBottom.current) return;
    const streaming = messages[messages.length - 1]?.streaming;
    thread.scrollTo({ top: thread.scrollHeight, behavior: streaming ? "auto" : "smooth" });
  }, [messages]);

  // "/" jumps to the question box from anywhere that isn't already a text field.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      if (event.key !== "/" || event.metaKey || event.ctrlKey || target.closest("input, textarea, [contenteditable], [role=dialog]")) return;
      event.preventDefault();
      inputRef.current?.focus();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  async function ask(question: string) {
    if (!question || !primaryDocument || sending) return;
    const userMessage: ChatMessage = { id: crypto.randomUUID(), role: "user", content: question };
    const answerId = crypto.randomUUID();
    setMessages((previous) => [...previous, userMessage, { id: answerId, role: "assistant", content: "", pending: true }]);
    setSending(true);
    stickToBottom.current = true;
    const controller = new AbortController();
    abortRef.current = controller;
    const update = (patch: (message: ChatMessage) => Partial<ChatMessage>) =>
      setMessages((previous) => previous.map((message) => (message.id === answerId ? { ...message, ...patch(message) } : message)));
    const remember = (id: string) => {
      setConversationId(id);
      try { window.localStorage.setItem(`lumen:conversation:${sessionKey}`, id); } catch { /* ignore */ }
    };
    try {
      const response = await streamChatMessage(
        { question, documentId: primaryDocument.id, documentIds, conversationId },
        {
          signal: controller.signal,
          onMeta: remember,
          onDelta: (text) => update((message) => ({ content: message.content + text, pending: false, streaming: true })),
        },
      );
      remember(response.conversation_id);
      update(() => ({ content: response.answer, sources: response.sources, verification: response.verification, chart: response.chart, pending: false, streaming: false }));
    } catch (cause) {
      if (controller.signal.aborted) {
        update((message) => ({ pending: false, streaming: false, stopped: true, content: message.content }));
      } else {
        const text = cause instanceof ApiError ? cause.message : "Lumen couldn't reach the server. Check your connection, then try again.";
        update(() => ({ content: text, pending: false, streaming: false, error: true }));
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setSending(false);
    }
  }

  function handleSend() {
    const question = input.trim();
    if (!question || sending) return;
    setInput("");
    window.requestAnimationFrame(resizeInput);
    ask(question);
  }

  function retry(answerId: string) {
    const index = messages.findIndex((message) => message.id === answerId);
    const question = messages.slice(0, index).reverse().find((message) => message.role === "user")?.content;
    if (!question || sending) return;
    setMessages((previous) => previous.slice(0, Math.max(0, index - 1)));
    ask(question);
  }

  if (!primaryDocument) {
    return (
      <section className="chat">
        <motion.div className="first-run" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}>
          {hasLibrary ? (
            <>
              <span className="first-run-mark"><LumenMark size={30} /></span>
              <h2>Pick something to <span className="swipe">read</span>.</h2>
              <p>Include one or more sources from your library to ask about them together.</p>
              <button className="primary-button" onClick={onOpenLibrary}><Library size={16} />Open library</button>
            </>
          ) : (
            <>
              <h2>Start with a <span className="swipe">document</span>.</h2>
              <p>Add a PDF, a spreadsheet or a link. Every answer points to the passage it came from, and spreadsheet figures are calculated, not guessed.</p>
              <UploadZone {...uploader} />
            </>
          )}
        </motion.div>
      </section>
    );
  }

  return (
    <section className="chat" aria-label="Conversation">
      <div
        className="thread"
        ref={threadRef}
        onScroll={(event) => {
          const element = event.currentTarget;
          stickToBottom.current = element.scrollHeight - element.scrollTop - element.clientHeight < 80;
        }}
      >
        <div className="thread-inner">
          {restoring ? (
            <div className="restoring"><i className="spinner" aria-hidden="true" />Restoring your conversation…</div>
          ) : messages.length === 0 ? (
            <Welcome documents={documents} onAsk={ask} />
          ) : (
            <div className="messages">
              {messages.map((message) => (
                <MessageBubble
                  key={message.id}
                  message={message}
                  canRetry={!sending}
                  onRetry={() => retry(message.id)}
                  onOpenEvidence={onOpenEvidence}
                  activeEvidence={evidence?.messageId === message.id ? evidence.index : null}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="composer-area">
        <div className="composer">
          <textarea
            ref={inputRef}
            value={input}
            rows={1}
            onChange={(event) => { setInput(event.target.value); resizeInput(); }}
            onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); handleSend(); } }}
            placeholder={documents.length > 1 ? `Ask across ${documents.length} sources…` : `Ask about ${displayName(primaryDocument.filename)}…`}
            aria-label="Your question"
          />
          <div className="composer-bar">
            <Tip label="Add a source">
              <button className="composer-tool" onClick={onAddSource} aria-label="Add a source"><Plus size={17} /></button>
            </Tip>
            <Menu.Root>
              <Menu.Trigger className="sources-pill" aria-label="Sources in this chat">
                <span className="kind-stack">{documents.slice(0, 3).map((document) => <KindIcon key={document.id} filename={document.filename} size="sm" />)}</span>
                <span>{documents.length === 1 ? "1 source" : `${documents.length} sources`}</span>
                <ChevronDown size={14} />
              </Menu.Trigger>
              <Menu.Portal>
                <Menu.Content className="menu menu-sources" side="top" align="start" sideOffset={8} collisionPadding={8}>
                  <Menu.Label className="menu-heading">In this chat</Menu.Label>
                  {documents.map((document) => (
                    <Menu.Item key={document.id} className="menu-item" onSelect={(event) => { event.preventDefault(); onRemoveDocument(document); }}>
                      <KindIcon filename={document.filename} size="sm" />
                      <span className="menu-name">{displayName(document.filename)}</span>
                      <X size={14} className="menu-trail" aria-label="Remove" />
                    </Menu.Item>
                  ))}
                  <Menu.Separator className="menu-sep" />
                  <Menu.Item className="menu-item" onSelect={onOpenLibrary}><Library size={15} />Choose from library</Menu.Item>
                  <Menu.Item className="menu-item" onSelect={onAddSource}><Plus size={15} />Add a new source</Menu.Item>
                </Menu.Content>
              </Menu.Portal>
            </Menu.Root>
            <span className="composer-hint"><kbd>↵</kbd> send · <kbd>⇧↵</kbd> new line</span>
            {sending ? (
              <Tip label="Stop">
                <button className="send-button is-stop" onClick={() => abortRef.current?.abort()} aria-label="Stop the answer"><Square size={13} fill="currentColor" /></button>
              </Tip>
            ) : (
              <button className="send-button" onClick={handleSend} disabled={!input.trim()} aria-label="Send question"><ArrowUp size={18} strokeWidth={2.3} /></button>
            )}
          </div>
        </div>
        <p className="composer-foot">Answers come from your sources, with a citation for every claim.</p>
      </div>
    </section>
  );
}
