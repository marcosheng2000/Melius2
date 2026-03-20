import { useState, useRef, useCallback } from "react";
import { RefreshCw } from "lucide-react";

/**
 * PullToRefresh — wraps a scrollable page.
 * The inner content scrolls normally; pulling from the very top triggers onRefresh.
 */
export default function PullToRefresh({ onRefresh, children, className = "" }) {
  const [pullY, setPullY] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const startY = useRef(null);
  const pulling = useRef(false);
  const scrollRef = useRef(null);

  const THRESHOLD = 72;

  const onTouchStart = useCallback((e) => {
    const el = scrollRef.current;
    // Only start tracking if we're at the very top
    if (!el || el.scrollTop > 0) return;
    startY.current = e.touches[0].clientY;
  }, []);

  const onTouchMove = useCallback((e) => {
    if (startY.current === null || refreshing) return;
    const dy = e.touches[0].clientY - startY.current;
    if (dy > 0) {
      pulling.current = true;
      // Resist the pull with a rubber-band feel
      const resistance = Math.min(dy * 0.5, THRESHOLD + 24);
      setPullY(resistance);
    }
  }, [refreshing]);

  const onTouchEnd = useCallback(async () => {
    if (pulling.current && pullY >= THRESHOLD && !refreshing) {
      setRefreshing(true);
      setPullY(48);
      try {
        await onRefresh();
      } finally {
        setRefreshing(false);
        setPullY(0);
      }
    } else {
      setPullY(0);
    }
    pulling.current = false;
    startY.current = null;
  }, [pullY, refreshing, onRefresh]);

  const progress = Math.min(pullY / THRESHOLD, 1);
  const showing = pullY > 0 || refreshing;

  return (
    <div
      ref={scrollRef}
      className={`relative overflow-y-auto h-full overscroll-none ${className}`}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
    >
      {/* Pull indicator */}
      <div
        aria-hidden="true"
        className="flex items-center justify-center transition-all duration-200 ease-out pointer-events-none"
        style={{
          height: showing ? `${pullY || 48}px` : 0,
          opacity: showing ? Math.max(progress, refreshing ? 1 : 0) : 0,
          overflow: "hidden",
        }}
      >
        <RefreshCw
          className="w-5 h-5 text-violet-400"
          style={{
            transform: refreshing ? undefined : `rotate(${progress * 270}deg)`,
            animation: refreshing ? "spin 0.8s linear infinite" : undefined,
          }}
        />
      </div>
      {children}
    </div>
  );
}