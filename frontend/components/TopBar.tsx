"use client";

import { Menu, SquarePen } from "lucide-react";
import { displayName } from "@/lib/sources";
import type { Document } from "@/lib/types";
import KindIcon from "./KindIcon";
import Tip from "./Tip";

interface Props {
  documents: Document[];
  onMenu: () => void;
  onNewChat: () => void;
}

export default function TopBar({ documents, onMenu, onNewChat }: Props) {
  const primary = documents[0];
  const others = documents.length - 1;
  return (
    <header className="topbar">
      <button className="icon-button menu-button" onClick={onMenu} aria-label="Open library"><Menu size={19} /></button>
      <div className="topbar-title">
        {primary ? (
          <>
            <span className="kind-stack" aria-hidden="true">
              {documents.slice(0, 3).map((document) => <KindIcon key={document.id} filename={document.filename} size="sm" />)}
            </span>
            <h1 title={documents.map((document) => displayName(document.filename)).join(", ")}>
              <span className="topbar-name">{displayName(primary.filename)}</span>
              {others > 0 && <span className="topbar-more">and {others} more</span>}
            </h1>
          </>
        ) : (
          <h1 className="is-empty">No sources in this chat</h1>
        )}
      </div>
      <Tip label="New chat  ⇧⌘O" side="bottom">
        <button className="ghost-button" onClick={onNewChat} disabled={!primary}>
          <SquarePen size={15} />
          <span>New chat</span>
        </button>
      </Tip>
    </header>
  );
}
