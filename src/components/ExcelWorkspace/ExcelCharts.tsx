import { useMemo, useState } from 'react';
import { BarChart3, Plus, Trash2, X } from 'lucide-react';
import { evaluateWorkbook, parseRangeRef, toCellKey } from '../../excel/excelEngine';
import type { ChartType, ExcelChartDef, WorkbookData } from '../../excel/types';

const PALETTE = ['#10B981', '#0EA5E9', '#F59E0B', '#8B5CF6', '#EC4899', '#14B8A6'];

export function ExcelChartCard({
  chart,
  workbook,
  onDelete,
}: {
  chart: ExcelChartDef;
  workbook: WorkbookData;
  onDelete?: () => void;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const chartData = useMemo(() => {
    const evaluated = evaluateWorkbook(workbook);
    const sheet = workbook.sheets.find((s) => s.name === chart.sheetName) || workbook.sheets[0];
    if (!sheet) return { labels: [], series: [] };
    const sheetEval = evaluated[sheet.id] || {};

    const extractValues = (rangeStr: string): (string | number)[] => {
      const r = parseRangeRef(rangeStr);
      if (!r) return [];
      const out: (string | number)[] = [];
      for (let row = r.startRow; row <= r.endRow; row++) {
        for (let col = r.startCol; col <= r.endCol; col++) {
          const ev = sheetEval[toCellKey(row, col)];
          if (ev && ev.value !== null && ev.value !== undefined && ev.value !== '') {
            out.push(typeof ev.value === 'number' ? ev.value : ev.display);
          } else {
            out.push(0);
          }
        }
      }
      return out;
    };

    const labels = extractValues(chart.labelRange).map((v) => String(v));
    const series = chart.seriesRanges.map((sr, i) => ({
      name: sr.name,
      color: sr.color || PALETTE[i % PALETTE.length],
      asLine: sr.asLine,
      values: extractValues(sr.range).map((v) => (typeof v === 'number' ? v : Number(v) || 0)),
    }));

    return { labels, series };
  }, [chart, workbook]);

  const { labels, series } = chartData;
  const allVals = series.flatMap((s) => s.values);
  const maxVal = Math.max(1, ...allVals, 0);
  const minVal = Math.min(0, ...allVals);
  const span = Math.max(1, maxVal - minVal);

  const W = 440;
  const H = 200;
  const padL = 44;
  const padR = 16;
  const padT = 16;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const yFor = (v: number) => padT + ((maxVal - v) / span) * plotH;

  return (
    <div className="p-4 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-display font-semibold text-xs text-slate-900 dark:text-slate-100 truncate">
            {chart.title}
          </h3>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            {chart.type.toUpperCase()} · {chart.sheetName} ({chart.labelRange})
          </div>
        </div>
        {onDelete && (
          <button
            type="button"
            onClick={onDelete}
            title="Remove chart"
            className="p-1 rounded text-slate-400 hover:text-rose-500"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {labels.length === 0 || series.length === 0 ? (
        <div className="h-44 flex items-center justify-center text-xs text-slate-400">
          No numeric data found in selected range.
        </div>
      ) : chart.type === 'pie' || chart.type === 'doughnut' ? (
        <div className="flex items-center gap-4">
          <svg viewBox="0 0 180 180" className="w-40 h-40 shrink-0">
            {(() => {
              const vals = series[0].values.map((v) => Math.max(0, v));
              const total = vals.reduce((a, b) => a + b, 0) || 1;
              let acc = 0;
              return vals.map((v, i) => {
                const startAngle = (acc / total) * Math.PI * 2 - Math.PI / 2;
                acc += v;
                const endAngle = (acc / total) * Math.PI * 2 - Math.PI / 2;
                const large = endAngle - startAngle > Math.PI ? 1 : 0;
                const r = 74;
                const x1 = 90 + r * Math.cos(startAngle);
                const y1 = 90 + r * Math.sin(startAngle);
                const x2 = 90 + r * Math.cos(endAngle);
                const y2 = 90 + r * Math.sin(endAngle);
                const d = `M 90 90 L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`;
                return (
                  <path
                    key={i}
                    d={d}
                    fill={PALETTE[i % PALETTE.length]}
                    stroke="white"
                    strokeWidth="1.5"
                    onMouseEnter={() => setHoverIdx(i)}
                    onMouseLeave={() => setHoverIdx(null)}
                  />
                );
              });
            })()}
            {chart.type === 'doughnut' && (
              <circle cx="90" cy="90" r="38" className="fill-white dark:fill-[#0F172A]" />
            )}
          </svg>
          <div className="flex-1 space-y-1 text-[11px] max-h-40 overflow-y-auto">
            {labels.map((lbl, i) => (
              <div key={i} className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 truncate text-slate-700 dark:text-slate-300">
                  <span
                    className="w-2.5 h-2.5 rounded-xs shrink-0"
                    style={{ backgroundColor: PALETTE[i % PALETTE.length] }}
                  />
                  <span className="truncate">{lbl}</span>
                </span>
                <span className="font-mono tabular-nums text-slate-500">
                  {(series[0].values[i] ?? 0).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="relative">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-48 overflow-visible">
            {/* Horizontal grid lines */}
            {[0, 0.5, 1].map((t) => {
              const v = minVal + span * t;
              const y = yFor(v);
              return (
                <g key={t}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={W - padR}
                    y2={y}
                    stroke="currentColor"
                    className="text-slate-200 dark:text-slate-800"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={padL - 6}
                    y={y + 3}
                    textAnchor="end"
                    className="fill-slate-400 text-[9px] font-mono"
                  >
                    {v >= 1000 ? `${(v / 1000).toFixed(1)}k` : Math.round(v)}
                  </text>
                </g>
              );
            })}

            {/* Bar / Column / Waterfall / Histogram / Line / Combo / Scatter */}
            {chart.type === 'bar' ? (
              labels.map((lbl, i) => {
                const rowH = plotH / Math.max(1, labels.length);
                const val = series[0].values[i] ?? 0;
                const w = (Math.max(0, val) / maxVal) * plotW;
                const y = padT + i * rowH + 2;
                return (
                  <g key={i} onMouseEnter={() => setHoverIdx(i)} onMouseLeave={() => setHoverIdx(null)}>
                    <rect
                      x={padL}
                      y={y}
                      width={w}
                      height={Math.max(4, rowH - 5)}
                      rx={2}
                      fill={series[0].color}
                      opacity={hoverIdx === i ? 1 : 0.85}
                    />
                    <text x={padL - 4} y={y + rowH / 2} textAnchor="end" className="fill-slate-500 text-[8px]">
                      {lbl.slice(0, 8)}
                    </text>
                  </g>
                );
              })
            ) : (
              <>
                {series.map((s, sIdx) => {
                  const isLineSeries =
                    chart.type === 'line' || (chart.type === 'combo' && s.asLine);
                  if (chart.type === 'scatter') {
                    return s.values.map((v, i) => {
                      const cx = padL + ((i + 0.5) / Math.max(1, labels.length)) * plotW;
                      const cy = yFor(v);
                      return (
                        <circle
                          key={`${sIdx}-${i}`}
                          cx={cx}
                          cy={cy}
                          r={4.5}
                          fill={s.color}
                          onMouseEnter={() => setHoverIdx(i)}
                          onMouseLeave={() => setHoverIdx(null)}
                        />
                      );
                    });
                  }
                  if (isLineSeries) {
                    const pts = s.values
                      .map((v, i) => {
                        const x = padL + ((i + 0.5) / Math.max(1, labels.length)) * plotW;
                        const y = yFor(v);
                        return `${x},${y}`;
                      })
                      .join(' ');
                    return (
                      <g key={sIdx}>
                        <polyline fill="none" stroke={s.color} strokeWidth="2.5" points={pts} />
                        {s.values.map((v, i) => {
                          const x = padL + ((i + 0.5) / Math.max(1, labels.length)) * plotW;
                          const y = yFor(v);
                          return (
                            <circle
                              key={i}
                              cx={x}
                              cy={y}
                              r={3.5}
                              fill={s.color}
                              onMouseEnter={() => setHoverIdx(i)}
                              onMouseLeave={() => setHoverIdx(null)}
                            />
                          );
                        })}
                      </g>
                    );
                  }

                  // Column / Waterfall / Histogram bars
                  const barSeriesCount = series.filter(
                    (ss) => !(chart.type === 'combo' && ss.asLine)
                  ).length;
                  const groupW = plotW / Math.max(1, labels.length);
                  const barW = Math.max(6, (groupW * 0.72) / Math.max(1, barSeriesCount));
                  let running = 0;

                  return s.values.map((v, i) => {
                    const x = padL + i * groupW + groupW * 0.14 + sIdx * barW;
                    let topVal = v;
                    let bottomVal = 0;
                    if (chart.type === 'waterfall') {
                      bottomVal = running;
                      running += v;
                      topVal = running;
                    }
                    const yTop = yFor(Math.max(topVal, bottomVal));
                    const yBot = yFor(Math.min(topVal, bottomVal));
                    return (
                      <rect
                        key={`${sIdx}-${i}`}
                        x={x}
                        y={yTop}
                        width={barW - 1}
                        height={Math.max(2, yBot - yTop)}
                        rx={2}
                        fill={
                          chart.type === 'waterfall'
                            ? v >= 0
                              ? '#10B981'
                              : '#F43F5E'
                            : s.color
                        }
                        opacity={hoverIdx === i ? 1 : 0.85}
                        onMouseEnter={() => setHoverIdx(i)}
                        onMouseLeave={() => setHoverIdx(null)}
                      />
                    );
                  });
                })}

                {/* X axis labels */}
                {labels.map((lbl, i) => {
                  if (labels.length > 8 && i % 2 !== 0) return null;
                  const x = padL + ((i + 0.5) / Math.max(1, labels.length)) * plotW;
                  return (
                    <text
                      key={i}
                      x={x}
                      y={H - 12}
                      textAnchor="middle"
                      className="fill-slate-500 text-[9px]"
                    >
                      {lbl.slice(0, 9)}
                    </text>
                  );
                })}
              </>
            )}
          </svg>

          {hoverIdx !== null && labels[hoverIdx] !== undefined && (
            <div className="text-[11px] font-mono text-slate-600 dark:text-slate-300 flex flex-wrap gap-3 pt-1">
              <span className="font-semibold">{labels[hoverIdx]}:</span>
              {series.map((s) => (
                <span key={s.name} style={{ color: s.color }}>
                  {s.name}: {(s.values[hoverIdx] ?? 0).toLocaleString()}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {chart.showLegend && series.length > 1 && (
        <div className="flex flex-wrap gap-3 pt-1 text-[11px] text-slate-600 dark:text-slate-300">
          {series.map((s) => (
            <span key={s.name} className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs" style={{ backgroundColor: s.color }} />
              {s.name}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function ChartBuilderModal({
  workbook,
  defaultRange,
  onClose,
  onInsertChart,
}: {
  workbook: WorkbookData;
  defaultRange: string;
  onClose: () => void;
  onInsertChart: (chart: ExcelChartDef) => void;
}) {
  const activeSheet =
    workbook.sheets.find((s) => s.id === workbook.activeSheetId) || workbook.sheets[0];
  const [title, setTitle] = useState('Performance Chart');
  const [type, setType] = useState<ChartType>('column');
  const [labelRange, setLabelRange] = useState('A2:A7');
  const [valueRange, setValueRange] = useState(defaultRange || 'B2:B7');
  const [seriesName, setSeriesName] = useState('Metric');
  const [secondRange, setSecondRange] = useState('');

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-semibold text-base text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-emerald-500" /> Insert Excel Chart
          </h2>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-200">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
              Chart Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
              Chart Type
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as ChartType)}
              className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            >
              <option value="column">Clustered Column</option>
              <option value="bar">Horizontal Bar</option>
              <option value="line">Line Chart</option>
              <option value="pie">Pie Chart</option>
              <option value="doughnut">Doughnut Chart</option>
              <option value="scatter">Scatter Plot</option>
              <option value="combo">Combo (Column + Line)</option>
              <option value="waterfall">Waterfall Chart</option>
              <option value="histogram">Histogram Distribution</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                Category Labels Range
              </label>
              <input
                type="text"
                value={labelRange}
                onChange={(e) => setLabelRange(e.target.value)}
                className="w-full px-3 py-2 rounded font-mono border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                Values Range
              </label>
              <input
                type="text"
                value={valueRange}
                onChange={(e) => setValueRange(e.target.value)}
                className="w-full px-3 py-2 rounded font-mono border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                Series Name
              </label>
              <input
                type="text"
                value={seriesName}
                onChange={(e) => setSeriesName(e.target.value)}
                className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                2nd Series Range (Optional)
              </label>
              <input
                type="text"
                value={secondRange}
                placeholder="e.g. H2:H7"
                onChange={(e) => setSecondRange(e.target.value)}
                className="w-full px-3 py-2 rounded font-mono border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              const seriesRanges: ExcelChartDef['seriesRanges'] = [
                { name: seriesName || 'Series 1', range: valueRange.trim() || 'B2:B7', color: '#10B981' },
              ];
              if (secondRange.trim()) {
                seriesRanges.push({
                  name: 'Series 2',
                  range: secondRange.trim(),
                  color: '#0EA5E9',
                  asLine: type === 'combo',
                });
              }
              onInsertChart({
                id: `ch_${Date.now()}`,
                title: title.trim() || 'Chart',
                type,
                sheetName: activeSheet.name,
                labelRange: labelRange.trim() || 'A2:A7',
                seriesRanges,
                showLegend: true,
              });
              onClose();
            }}
            className="px-3.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Create Chart
          </button>
        </div>
      </div>
    </div>
  );
}
