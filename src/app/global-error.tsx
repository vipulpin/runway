"use client";

/** Last-resort error page, used only if the root layout itself fails. Plain HTML on purpose. */
export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en-CA">
      <body
        style={{
          fontFamily: "system-ui, sans-serif",
          margin: "4rem auto",
          maxWidth: "36rem",
          padding: "0 1rem",
        }}
      >
        <main>
          <h1>Something went wrong</h1>
          <p>Runway couldn&apos;t load. Your saved plan is safe in this browser.</p>
          <button type="button" onClick={reset} style={{ minHeight: 44, padding: "0 1rem" }}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
