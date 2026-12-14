// Shown instantly while a signed-in page loads, so clicks feel immediate.
export default function Loading() {
  return (
    <div className="animate-pulse space-y-6" aria-busy="true" aria-label="Loading">
      <div className="h-44 rounded-3xl bg-ink/90" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 rounded-2xl bg-mist" />
        ))}
      </div>
      <div className="h-64 rounded-2xl bg-mist" />
    </div>
  );
}
