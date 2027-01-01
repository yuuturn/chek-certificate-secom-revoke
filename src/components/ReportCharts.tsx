import type { FC } from 'react';

export interface CrlSeriesPoint {
  snapshotId: string;
  jstLabel: string;
  total: number;
  jprs: number;
  secom: number;
  nii: number;
  added: number;
  removed: number;
  cumAdded: number;
  cumRemoved: number;
}

export interface ExpiryHorizonPoint {
  month: string;
  sameOrBrand: number;
  secomTempGs: number;
  externalOther: number;
  total: number;
}

const fmtNum = (n: number) => n.toLocaleString("ja-JP");

export const CrlSeriesChart: FC<{ series: readonly CrlSeriesPoint[] }> = ({ series }) => {
  const width = 760;
  const height = 246;
  const padL = 56;
  const padR = 18;
  const padT = 26;
  const padB = 38;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const maxY = 115000;

  const xAt = (idx: number) => padL + (idx / Math.max(1, series.length - 1)) * plotW;
  const yAt = (val: number) => padT + plotH - (val / maxY) * plotH;

  // Stacked areas from bottom: JPRS -> JPRS+NII -> JPRS+NII+SECOM (total)
  const jprsTop = series.map((p, i) => `${xAt(i).toFixed(1)},${yAt(p.jprs).toFixed(1)}`);
  const niiTop = series.map((p, i) => `${xAt(i).toFixed(1)},${yAt(p.jprs + p.nii).toFixed(1)}`);
  const totalTop = series.map((p, i) => `${xAt(i).toFixed(1)},${yAt(p.total).toFixed(1)}`);
  const baseRight = `${xAt(series.length - 1).toFixed(1)},${yAt(0).toFixed(1)}`;
  const baseLeft = `${xAt(0).toFixed(1)},${yAt(0).toFixed(1)}`;

  const polyJprs = [...jprsTop, baseRight, baseLeft].join(" ");
  const polyNii = [...niiTop, ...[...jprsTop].reverse()].join(" ");
  const polySecom = [...totalTop, ...[...niiTop].reverse()].join(" ");
  const totalLine = totalTop.join(" ");

  const idx1222 = series.findIndex((p) => p.jstLabel.startsWith("12/22 11:"));
  const idx1226 = series.findIndex((p) => p.jstLabel.startsWith("12/27") || p.jstLabel.startsWith("12/26"));
  const yTicks = [0, 30000, 60000, 90000, 110000];

  return (
    <div className="chart-svg-wrap">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="chart-svg"
        role="img"
        aria-label="56回のスナップショットにおける13中間CAのCRL掲載総数推移（2026年12月19日〜12月29日）"
      >
        {yTicks.map((tv) => (
          <g key={tv}>
            <line
              x1={padL}
              x2={width - padR}
              y1={yAt(tv)}
              y2={yAt(tv)}
              stroke="#e2e8f0"
              strokeDasharray={tv === 0 ? undefined : "3 3"}
            />
            <text x={padL - 6} y={yAt(tv) + 4} textAnchor="end" fontSize="10.5" fill="#64748b">
              {tv === 0 ? "0" : `${tv / 10000}万`}
            </text>
          </g>
        ))}

        <polygon points={polyJprs} fill="rgba(37, 99, 235, 0.18)" />
        <polygon points={polyNii} fill="rgba(15, 118, 110, 0.22)" />
        <polygon points={polySecom} fill="rgba(220, 38, 38, 0.22)" />
        <polyline fill="none" stroke="#0f172a" strokeWidth="1.8" points={totalLine} />

        {/* Wave markers */}
        <g>
          <line x1={xAt(0)} x2={xAt(0)} y1={padT} y2={padT + plotH} stroke="#0f766e" strokeDasharray="3 2" />
          <text x={xAt(0) + 4} y={padT + 11} fontSize="10.5" fontWeight="700" fill="#0f766e">
            12/19 第1波 (初回 93,617件)
          </text>
        </g>
        {idx1222 > 0 && (
          <g>
            <line x1={xAt(idx1222)} x2={xAt(idx1222)} y1={padT} y2={padT + plotH} stroke="#2563eb" strokeDasharray="3 2" />
            <text x={xAt(idx1222) + 4} y={padT + 11} fontSize="10.5" fontWeight="700" fill="#1d4ed8">
              12/22 JPRS第2波 (+10,855)
            </text>
          </g>
        )}
        {idx1226 > 0 && (
          <g>
            <line x1={xAt(idx1226)} x2={xAt(idx1226)} y1={padT} y2={padT + plotH} stroke="#dc2626" strokeDasharray="3 2" />
            <text x={xAt(idx1226) - 6} y={padT + 24} textAnchor="end" fontSize="10.5" fontWeight="700" fill="#b91c1c">
              12/26 SECOM・NII最終波 (+4,093)
            </text>
          </g>
        )}

        {/* X-axis labels */}
        {[0, 14, 28, 42, series.length - 1].map((idx) => {
          const pt = series[idx];
          if (!pt) return null;
          return (
            <text
              key={pt.snapshotId}
              x={xAt(idx)}
              y={height - 10}
              textAnchor={idx === 0 ? "start" : idx === series.length - 1 ? "end" : "middle"}
              fontSize="10.5"
              fill="#475569"
            >
              {pt.jstLabel} JST
            </text>
          );
        })}
        <text x={width - padR} y={yAt(series[series.length - 1].total) - 6} textAnchor="end" fontSize="10.5" fontWeight="700" fill="#0f172a">
          最新 {fmtNum(series[series.length - 1].total)}件
        </text>
      </svg>
      <div className="legend-row">
        <span className="legend-item">
          <span className="legend-swatch" style={{ background: "rgba(37, 99, 235, 0.55)" }} />
          JPRS（最新 72,914件）
        </span>
        <span className="legend-item">
          <span className="legend-swatch" style={{ background: "rgba(15, 118, 110, 0.65)" }} />
          NII UPKI（最新 21,320件）
        </span>
        <span className="legend-item">
          <span className="legend-swatch" style={{ background: "rgba(220, 38, 38, 0.65)" }} />
          SECOMパスポート（最新 9,763件）
        </span>
        <span className="legend-item">
          <span className="legend-swatch" style={{ background: "#0f172a", height: 3 }} />
          13中間CA CRL掲載合計（追加 +15,145 / 期限切れ削除 -4,765）
        </span>
      </div>
    </div>
  );
};

export const ExpiryHorizonChart: FC<{ data: readonly ExpiryHorizonPoint[] }> = ({ data }) => {
  const width = 760;
  const height = 236;
  const padL = 44;
  const padR = 16;
  const padT = 26;
  const padB = 42;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const maxY = 330;
  const slotW = plotW / data.length;
  const barW = Math.min(52, slotW * 0.62);
  const yAt = (v: number) => padT + plotH - (v / maxY) * plotH;
  const hOf = (v: number) => (v / maxY) * plotH;

  return (
    <div className="chart-svg-wrap">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="chart-svg"
        role="img"
        aria-label="更新・移行後の新証明書の有効期限到来月分布（2027年1月〜8月以降、計1,030件）"
      >
        {[0, 100, 200, 300].map((tv) => (
          <g key={tv}>
            <line
              x1={padL}
              x2={width - padR}
              y1={yAt(tv)}
              y2={yAt(tv)}
              stroke="#e2e8f0"
              strokeDasharray={tv === 0 ? undefined : "3 3"}
            />
            <text x={padL - 6} y={yAt(tv) + 4} textAnchor="end" fontSize="10.5" fill="#64748b">
              {tv}
            </text>
          </g>
        ))}
        {data.map((d, idx) => {
          const cx = padL + slotW * idx + slotW / 2;
          const x = cx - barW / 2;
          const hBrand = hOf(d.sameOrBrand);
          const hTemp = hOf(d.secomTempGs);
          const hExt = hOf(d.externalOther);
          const yBrand = padT + plotH - hBrand;
          const yTemp = yBrand - hTemp;
          const yExt = yTemp - hExt;
          return (
            <g key={d.month}>
              {hBrand > 0 && <rect x={x} y={yBrand} width={barW} height={hBrand} fill="#0f766e" />}
              {hTemp > 0 && <rect x={x} y={yTemp} width={barW} height={hTemp} fill="#dc2626" />}
              {hExt > 0 && <rect x={x} y={yExt} width={barW} height={hExt} fill="#2563eb" />}
              <text x={cx} y={yExt - 5} textAnchor="middle" fontSize="11" fontWeight="700" fill="#1e293b">
                {d.total}
              </text>
              <text x={cx} y={height - 16} textAnchor="middle" fontSize="11" fontWeight="600" fill="#334155">
                {d.month}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="legend-row">
        <span className="legend-item">
          <span className="legend-swatch seg-teal-strong" />
          同一CA更新・同ブランド新世代CA移行（計713件）
        </span>
        <span className="legend-item">
          <span className="legend-swatch seg-red" />
          SECOM公式一時切替 GlobalSign 6か月（199日）DV（計162件：2027-07に161件集中）
        </span>
        <span className="legend-item">
          <span className="legend-swatch seg-blue" />
          その他外部CA（Let’s Encrypt 90日・DigiCert・ACM等 計155件）
        </span>
      </div>
    </div>
  );
};
