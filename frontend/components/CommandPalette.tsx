"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Command } from "cmdk";
import { Check, Monitor, Moon, PanelLeft, Plus, Search, SquarePen, Sun, Upload } from "lucide-react";
import { displayName } from "@/lib/sources";
import type { ThemeChoice } from "@/lib/theme";
import type { Document } from "@/lib/types";
import KindIcon from "./KindIcon";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  documents: Document[];
  activeIds: string[];
  onNewChat: () => void;
  onAddSource: () => void;
  onToggleSidebar: () => void;
  onToggleSource: (document: Document) => void;
  onAskOnly: (document: Document) => void;
  setTheme: (theme: ThemeChoice) => void;
}

export default function CommandPalette(props: Props) {
  const { open, onOpenChange, documents, activeIds, onNewChat, onAddSource, onToggleSidebar, onToggleSource, onAskOnly, setTheme } = props;
  const run = (action: () => void) => () => { onOpenChange(false); action(); };
  const ready = documents.filter((document) => document.status === "ready");

  return (
    <Command.Dialog open={open} onOpenChange={onOpenChange} label="Command menu" className="cmdk" overlayClassName="dialog-overlay">
      <Dialog.Title className="sr-only">Command menu</Dialog.Title>
      <Dialog.Description className="sr-only">Search your sources, include them in this chat, or run an action.</Dialog.Description>
      <div className="cmdk-search">
        <Search size={17} aria-hidden="true" />
        <Command.Input placeholder="Search sources and actions…" />
        <kbd>Esc</kbd>
      </div>
      <Command.List className="cmdk-list">
        <Command.Empty className="cmdk-empty">Nothing matches. Try a file name or “new chat”.</Command.Empty>
        <Command.Group heading="Actions">
          <Command.Item onSelect={run(onNewChat)} disabled={activeIds.length === 0}><SquarePen size={16} />New chat<kbd>⇧⌘O</kbd></Command.Item>
          <Command.Item onSelect={run(onAddSource)} keywords={["upload", "file", "link", "pdf"]}><Upload size={16} />Add a source</Command.Item>
          <Command.Item onSelect={run(onToggleSidebar)} keywords={["library", "sidebar"]}><PanelLeft size={16} />Show or hide library</Command.Item>
        </Command.Group>
        {ready.length > 0 && (
          <Command.Group heading="Include in this chat">
            {ready.map((document) => {
              const active = activeIds.includes(document.id);
              return (
                <Command.Item key={document.id} value={`toggle ${document.filename}`} onSelect={run(() => onToggleSource(document))}>
                  <KindIcon filename={document.filename} size="sm" />
                  <span className="cmdk-name">{displayName(document.filename)}</span>
                  <span className={`cmdk-state ${active ? "is-on" : ""}`}>{active ? <><Check size={13} />In chat</> : <><Plus size={13} />Include</>}</span>
                </Command.Item>
              );
            })}
          </Command.Group>
        )}
        {ready.length > 1 && (
          <Command.Group heading="Ask about one source only">
            {ready.map((document) => (
              <Command.Item key={document.id} value={`only ${document.filename}`} onSelect={run(() => onAskOnly(document))}>
                <KindIcon filename={document.filename} size="sm" />
                <span className="cmdk-name">{displayName(document.filename)}</span>
              </Command.Item>
            ))}
          </Command.Group>
        )}
        <Command.Group heading="Theme">
          <Command.Item onSelect={run(() => setTheme("light"))} keywords={["appearance"]}><Sun size={16} />Light</Command.Item>
          <Command.Item onSelect={run(() => setTheme("dark"))} keywords={["appearance"]}><Moon size={16} />Dark</Command.Item>
          <Command.Item onSelect={run(() => setTheme("system"))} keywords={["appearance", "auto"]}><Monitor size={16} />Match system</Command.Item>
        </Command.Group>
      </Command.List>
      <div className="cmdk-foot"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>↵</kbd> run</span><span><kbd>⌘</kbd><kbd>K</kbd> open anywhere</span></div>
    </Command.Dialog>
  );
}
