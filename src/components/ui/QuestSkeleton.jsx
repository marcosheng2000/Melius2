export default function QuestSkeleton({ count = 3 }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Quests werden geladen">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-card rounded-2xl border border-white/8 p-4 animate-pulse"
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 shrink-0" />
            <div className="flex-1 space-y-2 min-w-0">
              <div className="h-4 bg-white/10 rounded-lg w-3/4" />
              <div className="h-3 bg-white/8 rounded-lg w-full" />
              <div className="h-3 bg-white/8 rounded-lg w-1/2" />
            </div>
          </div>
          <div className="flex gap-2 mt-3">
            <div className="h-6 w-16 bg-white/8 rounded-full" />
            <div className="h-6 w-12 bg-white/8 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}