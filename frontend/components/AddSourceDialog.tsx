"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import UploadZone from "./UploadZone";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  uploader: { sendFiles: (files: FileList | null) => void; sendUrl: (url: string) => Promise<boolean>; busy: boolean };
}

export default function AddSourceDialog({ open, onOpenChange, uploader }: Props) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog" aria-describedby="add-source-desc">
          <div className="dialog-head">
            <div>
              <Dialog.Title className="dialog-title">Add a source</Dialog.Title>
              <Dialog.Description id="add-source-desc" className="dialog-desc">It joins your library and this conversation as soon as it&apos;s ready.</Dialog.Description>
            </div>
            <Dialog.Close className="icon-button" aria-label="Close"><X size={17} /></Dialog.Close>
          </div>
          <UploadZone {...uploader} onSent={() => onOpenChange(false)} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
