"use client"; // Replaces the root layout if it fails, so it brings its own <html> and styles.

export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "#faf6ef", color: "#13203b", fontFamily: "system-ui, sans-serif" }}>
        <title>Something went wrong · CONNECT</title>
        <main style={{ maxWidth: 420, padding: 24, textAlign: "center" }}>
          <h1 style={{ fontSize: 28, margin: 0 }}>Something went wrong.</h1>
          <p style={{ color: "#434a5e" }}>CONNECT couldn&apos;t load. Please try again in a moment.</p>
          <button onClick={() => retry()} style={{ marginTop: 16, height: 44, padding: "0 20px", borderRadius: 12, border: 0, background: "#13203b", color: "#faf6ef", fontSize: 14, cursor: "pointer" }}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
