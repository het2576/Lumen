"use client";

import * as Tooltip from "@radix-ui/react-tooltip";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast, Toaster } from "sonner";
import { listDocuments } from "@/lib/api";
import { displayName } from "@/lib/sources";
import { useTheme } from "@/lib/theme";
import type { Document } from "@/lib/types";
import { useUploader } from "@/lib/useUploader";
import AddSourceDialog from "./AddSourceDialog";
import ChatPanel from "./ChatPanel";
import CommandPalette from "./CommandPalette";
import DropOverlay from "./DropOverlay";
import EvidencePanel, { type EvidenceState } from "./EvidencePanel";
import Sidebar from "./Sidebar";
import TopBar from "./TopBar";

const POLL_MS = 2500;

export default function Workspace({ userEmail, onSignOut }: { userEmail: string | null; onSignOut: () => void }) {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [activeDocuments, setActiveDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [chatSession, setChatSession] = useState(0);
  const [evidence, setEvidence] = useState<EvidenceState | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const { choice: theme, setTheme } = useTheme();
  // Sources added in this visit join the conversation as soon as they are ready.
  const joinWhenReady = useRef(new Set<string>());

  useEffect(() => {
    setLoading(true);
    listDocuments()
      .then((docs) => {
        setDocuments(docs);
        const firstReady = docs.find((document) => document.status === "ready");
        setActiveDocuments(firstReady ? [firstReady] : []);
      })
      .catch(() => toast.error("Couldn't load your library", { description: "Check your connection and refresh the page." }))
      .finally(() => setLoading(false));
  }, []);

  // While anything is still being prepared, refresh the library so its status updates on its own.
  const preparing = documents.some((document) => document.status === "processing");
  useEffect(() => {
    if (!preparing) return;
    const timer = window.setInterval(() => {
      listDocuments().then((fresh) => {
        setDocuments((previous) => {
          const freshById = new Map(fresh.map((document) => [document.id, document]));
          // Keep rows the server hasn't listed yet (an upload that is still being registered).
          return [...fresh, ...previous.filter((document) => !freshById.has(document.id))];
        });
        const settled = fresh.filter((document) => document.status !== "processing" && joinWhenReady.current.has(document.id));
        settled.forEach((document) => {
          joinWhenReady.current.delete(document.id);
          if (document.status === "ready") toast.success(`${displayName(document.filename)} is ready`, { description: "Added to this chat. Ask away." });
          else toast.error(`${displayName(document.filename)} couldn't be read`, { description: document.error_message ?? undefined });
        });
        const joining = settled.filter((document) => document.status === "ready");
        if (joining.length) {
          setActiveDocuments((previous) => [...previous, ...joining.filter((document) => !previous.some((item) => item.id === document.id))]);
        }
      }).catch(() => undefined);
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [preparing]);

  const handleQueued = useCallback((document: Document) => {
    joinWhenReady.current.add(document.id);
    setDocuments((previous) => [document, ...previous.filter((item) => item.id !== document.id)]);
    setSidebarOpen(false);
  }, []);
  const uploader = useUploader(handleQueued);

  const selectOnly = useCallback((document: Document) => { setActiveDocuments([document]); setSidebarOpen(false); }, []);
  const toggleActive = useCallback((document: Document) => {
    setActiveDocuments((previous) => previous.some((item) => item.id === document.id)
      ? previous.filter((item) => item.id !== document.id)
      : [...previous, document]);
  }, []);

  function handleDeleted(documentId: string) {
    joinWhenReady.current.delete(documentId);
    setDocuments((previous) => previous.filter((item) => item.id !== documentId));
    setActiveDocuments((previous) => previous.filter((item) => item.id !== documentId));
  }

  const openLibrary = useCallback(() => { setSidebarCollapsed(false); setSidebarOpen(true); }, []);
  const newChat = useCallback(() => setChatSession((session) => session + 1), []);

  // ⌘K opens the command menu, ⇧⌘O starts a new chat.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const mod = event.metaKey || event.ctrlKey;
      if (mod && event.key.toLowerCase() === "k") { event.preventDefault(); setPaletteOpen((value) => !value); }
      if (mod && event.shiftKey && event.key.toLowerCase() === "o") { event.preventDefault(); newChat(); }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [newChat]);

  // A different set of sources is a different conversation, so its evidence no longer applies.
  const sessionKey = activeDocuments.map((document) => document.id).sort().join(":");
  useEffect(() => setEvidence(null), [sessionKey, chatSession]);

  const activeIds = activeDocuments.map((document) => document.id);
  return (
    <Tooltip.Provider delayDuration={350} skipDelayDuration={150}>
      <main className={`app-shell ${sidebarCollapsed ? "is-collapsed" : ""} ${evidence ? "has-evidence" : ""}`}>
        <div className={`scrim ${sidebarOpen ? "is-visible" : ""}`} onClick={() => setSidebarOpen(false)} aria-hidden="true" />
        <Sidebar
          documents={documents}
          activeIds={activeIds}
          onSelect={selectOnly}
          onToggleActive={toggleActive}
          onDeleted={handleDeleted}
          onAddSource={() => setAddOpen(true)}
          onOpenPalette={() => setPaletteOpen(true)}
          loading={loading}
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((collapsed) => !collapsed)}
          userEmail={userEmail}
          onSignOut={onSignOut}
          theme={theme}
          setTheme={setTheme}
        />
        <section className="workspace">
          <TopBar documents={activeDocuments} onMenu={openLibrary} onNewChat={newChat} />
          <ChatPanel
            documents={activeDocuments}
            hasLibrary={documents.length > 0}
            onRemoveDocument={toggleActive}
            resetSignal={chatSession}
            onOpenLibrary={openLibrary}
            onAddSource={() => setAddOpen(true)}
            uploader={uploader}
            onOpenEvidence={setEvidence}
            evidence={evidence}
          />
        </section>
        <EvidencePanel evidence={evidence} onChange={setEvidence} onClose={() => setEvidence(null)} />
      </main>

      <AddSourceDialog open={addOpen} onOpenChange={setAddOpen} uploader={uploader} />
      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        documents={documents}
        activeIds={activeIds}
        onNewChat={newChat}
        onAddSource={() => setAddOpen(true)}
        onToggleSidebar={() => { if (window.matchMedia("(max-width: 760px)").matches) setSidebarOpen((value) => !value); else setSidebarCollapsed((value) => !value); }}
        onToggleSource={toggleActive}
        onAskOnly={selectOnly}
        setTheme={setTheme}
      />
      <DropOverlay onFiles={uploader.sendFiles} />
      <Toaster theme={theme} position="bottom-right" offset={20} gap={8} toastOptions={{ className: "toast" }} />
    </Tooltip.Provider>
  );
}
