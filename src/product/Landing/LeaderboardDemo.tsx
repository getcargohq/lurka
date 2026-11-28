const rows = [
  { rank: 1, launch: 'Northwind Sync', couldBuy: 41, perTenThousand: 3.1 },
  { rank: 2, launch: 'Lumen Agents', couldBuy: 33, perTenThousand: 2.4 },
  { rank: 3, launch: 'Brightline 2.0', couldBuy: 20, perTenThousand: 0.7 }
];

/** This week's launches, drawn small, with sample launches. */
export const LeaderboardDemo = () => (
  <div className="divide-y rounded-2xl border bg-card shadow-sm">
    {rows.map((row) => (
      <div key={row.rank} className="flex items-center gap-3 px-4 py-3 text-sm">
        <span className="w-5 text-muted-foreground tabular-nums">{row.rank}</span>
        <b className="min-w-0 flex-1 truncate font-semibold">{row.launch}</b>
        <span className="font-bold tabular-nums">{row.couldBuy}</span>
        <span className="w-16 text-right text-xs text-muted-foreground tabular-nums">
          {row.perTenThousand} / 10K
        </span>
      </div>
    ))}
  </div>
);
