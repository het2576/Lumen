/** The Lumen mark: a page with a highlighter stroke across it. */
export function LumenMark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="lumen-mark">
      <rect x="4" y="2.5" width="16" height="19" rx="3" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <rect x="7" y="9.5" width="10" height="4.5" rx="1" className="lumen-mark-stroke" />
      <path d="M8 6.5h6M8 17.5h5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
