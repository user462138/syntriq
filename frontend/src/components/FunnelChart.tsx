interface FunnelRow {
  lifecycle_stage: string;
  count: number;
  total_deal_value: number;
}

const STAGES = ['lead', 'mql', 'sql', 'opportunity', 'customer'];

const COLORS: Record<string, string> = {
  lead: '#3498db',
  mql: '#2ecc71',
  sql: '#f39c12',
  opportunity: '#9b59b6',
  customer: '#1abc9c',
};

export default function FunnelChart({ rows }: { rows: FunnelRow[] }) {
  const max = Math.max(...rows.map(r => r.count), 1);

  return (
    <div>
      {STAGES.map(stage => {
        const row = rows.find(r => r.lifecycle_stage === stage);
        const count = row?.count ?? 0;
        const pct = (count / max) * 100;

        return (
          <div key={stage} className="funnel-row">
            <div className="funnel-label">{stage}</div>
            <div className="funnel-bar-bg">
              <div
                className="funnel-bar-fill"
                style={{ width: `${pct}%`, background: COLORS[stage] }}
              />
            </div>
            <div className="funnel-count">{count}</div>
          </div>
        );
      })}
    </div>
  );
}
