"use client";

/** Last-resort error boundary (replaces the root layout, so it is self-contained and bilingual). */
export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="nl">
      <body
        style={{
          margin: 0,
          background: "#f7ece0",
          color: "#3a2418",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <main style={{ maxWidth: 640, margin: "0 auto", padding: "96px 24px" }}>
          <h1
            style={{
              fontFamily: "Georgia, serif",
              fontWeight: 500,
              fontSize: 44,
              lineHeight: 1.1,
              margin: 0,
            }}
          >
            Er ging iets mis. / Something went wrong.
          </h1>
          <p style={{ marginTop: 20, lineHeight: 1.6, color: "#6e4f3d" }}>
            Probeer het opnieuw. / Please try again.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: 28,
              background: "#b8512f",
              color: "#fff",
              border: 0,
              borderRadius: 999,
              padding: "14px 28px",
              fontSize: 16,
              cursor: "pointer",
            }}
          >
            Opnieuw proberen / Try again
          </button>
        </main>
      </body>
    </html>
  );
}
