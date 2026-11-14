import { FileSpreadsheet, FileText, Globe, PlayCircle } from "lucide-react";
import { KIND_LABEL, sourceKind } from "@/lib/sources";

const GLYPH = { pdf: FileText, csv: FileSpreadsheet, xlsx: FileSpreadsheet, web: Globe, video: PlayCircle } as const;

/** A small coloured tile that says what kind of source this is; the label is always available to screen readers. */
export default function KindIcon({ filename, size = "md" }: { filename: string; size?: "sm" | "md" | "lg" }) {
  const kind = sourceKind(filename);
  const Glyph = GLYPH[kind];
  const px = size === "sm" ? 12 : size === "lg" ? 20 : 15;
  return (
    <span className={`kind-icon kind-icon-${size} kind-${kind}`} role="img" aria-label={KIND_LABEL[kind]}>
      <Glyph size={px} strokeWidth={1.8} aria-hidden="true" />
    </span>
  );
}
