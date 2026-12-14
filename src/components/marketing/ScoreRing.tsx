import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

function scoreTone(score: number) {
  if (score >= 85) return "text-severity-pass";
  if (score >= 70) return "text-severity-low";
  if (score >= 50) return "text-severity-medium";
  return "text-severity-critical";
}

export function scoreGrade(score: number) {
  if (score >= 85) return "Launch-ready";
  if (score >= 70) return "Good";
  if (score >= 50) return "Fair";
  return "Needs work";
}

/** Circular score out of 100. When `animate` is set it counts up from 0. */
export function ScoreRing({
  score,
  size = 140,
  animate = false,
  className,
}: {
  score: number;
  size?: number;
  animate?: boolean;
  className?: string;
}) {
  const [value, setValue] = useState(animate ? 0 : score);

  useEffect(() => {
    if (!animate) {
      setValue(score);
      return;
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setValue(score);
      return;
    }
    setValue(0);
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 1200);
      setValue(Math.round(score * (1 - Math.pow(1 - p, 3))));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [score, animate]);

  const stroke = 10;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;

  return (
    <div
      className={cn("relative inline-flex items-center justify-center", scoreTone(score), className)}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Launch Check score ${score} out of 100, ${scoreGrade(score)}`}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-muted" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          stroke="currentColor"
          strokeDasharray={c}
          strokeDashoffset={c - (value / 100) * c}
        />
      </svg>
      <div className="absolute text-center" aria-hidden>
        <div className="text-3xl font-bold tabular-nums text-foreground">{value}</div>
        <div className="text-xs text-muted-foreground">/ 100</div>
      </div>
    </div>
  );
}
