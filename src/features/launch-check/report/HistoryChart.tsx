import { useNavigate } from "react-router-dom";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { format, parseISO } from "date-fns";
import type { ScanRecord } from "@/types";
import { useStrings } from "@/i18n";

/** Score over time; click a point to open that scan. Lazy-loaded with Recharts. */
export default function HistoryChart({ history, currentId }: { history: ScanRecord[]; currentId: string }) {
  const tr = useStrings().checks.chart;
  const navigate = useNavigate();
  const data = history.map((s) => ({ id: s.id, projectId: s.projectId, score: s.score ?? 0, date: format(parseISO(s.startedAt), "d MMM") }));
  const open = (id: string, projectId: string) => navigate(`/app/projects/${projectId}/check/${id}`);

  return (
    <div>
      <div className="h-56" role="img" aria-label={tr.label(data.map((d) => `${d.date} ${d.score}`).join(", "))}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 16, bottom: 0, left: -16 }}>
            <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="date" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
            <YAxis domain={[0, 100]} ticks={[0, 50, 85, 100]} tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{ background: "hsl(var(--background))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
              formatter={(v) => [`${v}/100`, tr.score]}
            />
            <Line
              type="monotone"
              dataKey="score"
              stroke="hsl(var(--primary))"
              strokeWidth={2}
              isAnimationActive={false}
              dot={(props) => {
                const { cx, cy, payload, index } = props as { cx: number; cy: number; payload: (typeof data)[number]; index: number };
                const current = payload.id === currentId;
                return (
                  <circle
                    key={index}
                    cx={cx}
                    cy={cy}
                    r={current ? 7 : 5}
                    fill={current ? "hsl(var(--primary))" : "hsl(var(--background))"}
                    stroke="hsl(var(--primary))"
                    strokeWidth={2}
                    style={{ cursor: "pointer" }}
                    onClick={() => open(payload.id, payload.projectId)}
                  />
                );
              }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <ul className="mt-3 flex flex-wrap gap-2 text-xs" aria-label={tr.scans}>
        {data.map((d) => (
          <li key={d.id}>
            <button type="button" onClick={() => open(d.id, d.projectId)} aria-current={d.id === currentId} className="rounded-pill border px-2.5 py-1 hover:border-primary/60 aria-[current=true]:border-primary aria-[current=true]:text-primary">
              {d.date}: {d.score}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
