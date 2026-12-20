/** First focusable element on every page: lets keyboard users jump past the header (WCAG 2.4.1). */
export function SkipLink() {
  return (
    <a
      href="#main"
      className="sr-only rounded-input bg-surface px-4 py-3 font-medium text-ink shadow-card focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50"
    >
      Skip to main content
    </a>
  );
}
