import { useMemo, useState } from 'react';
import { BarChart3, Plus, RefreshCw, Table2, Trash2, X } from 'lucide-react';
import { computePivotTable, evaluateWorkbook } from '../../excel/excelEngine';
import type {
  DateGrouping,
  PivotAggregation,
  PivotTableDef,
  WorkbookData,
} from '../../excel/types';

export function PivotTableCard({
  pivot,
  workbook,
  onUpdatePivot,
  onDeletePivot,
}: {
  pivot: PivotTableDef;
  workbook: WorkbookData;
  onUpdatePivot: (next: PivotTableDef) => void;
  onDeletePivot: () => void;
}) {
  const [showPivotChart, setShowPivotChart] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  const computed = useMemo(() => {
    void refreshTick;
    const evaluated = evaluateWorkbook(workbook);
    return computePivotTable(workbook, evaluated, pivot);
  }, [pivot, refreshTick, workbook]);

  const maxRowTotal = Math.max(1, ...Object.values(computed.rowTotals));

  return (
    <div className="p-4 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display font-semibold text-xs text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
            <Table2 className="w-3.5 h-3.5 text-emerald-500" /> {pivot.name}
          </h3>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            Source: {pivot.sourceSheet} ({pivot.sourceRange}) · {pivot.aggregation}({pivot.valueField})
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowPivotChart((v) => !v)}
            className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-[11px] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1"
          >
            <BarChart3 className="w-3 h-3 text-sky-500" /> {showPivotChart ? 'Table' : 'PivotChart'}
          </button>
          <button
            type="button"
            onClick={() => setRefreshTick((t) => t + 1)}
            title="Refresh PivotTable from worksheet data"
            className="p-1 rounded border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-emerald-500"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onDeletePivot}
            title="Delete PivotTable"
            className="p-1 rounded text-slate-400 hover:text-rose-500"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Field Wells Configuration */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px]">
        <div>
          <label className="block text-slate-500 mb-0.5">Rows</label>
          <select
            value={pivot.rowField}
            onChange={(e) => onUpdatePivot({ ...pivot, rowField: e.target.value })}
            className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
          >
            {computed.availableFields.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-slate-500 mb-0.5">Columns</label>
          <select
            value={pivot.colField || ''}
            onChange={(e) =>
              onUpdatePivot({ ...pivot, colField: e.target.value || undefined })
            }
            className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
          >
            <option value="">(None)</option>
            {computed.availableFields.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-slate-500 mb-0.5">Values</label>
          <select
            value={pivot.valueField}
            onChange={(e) => onUpdatePivot({ ...pivot, valueField: e.target.value })}
            className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
          >
            {computed.availableFields.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-slate-500 mb-0.5">Aggregation</label>
          <select
            value={pivot.aggregation}
            onChange={(e) =>
              onUpdatePivot({ ...pivot, aggregation: e.target.value as PivotAggregation })
            }
            className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
          >
            <option value="SUM">SUM</option>
            <option value="COUNT">COUNT</option>
            <option value="AVERAGE">AVERAGE</option>
            <option value="MIN">MIN</option>
            <option value="MAX">MAX</option>
          </select>
        </div>
        <div>
          <label className="block text-slate-500 mb-0.5">Date Group</label>
          <select
            value={pivot.dateGrouping || 'none'}
            onChange={(e) =>
              onUpdatePivot({ ...pivot, dateGrouping: e.target.value as DateGrouping })
            }
            className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
          >
            <option value="none">No Grouping</option>
            <option value="month">By Month</option>
            <option value="quarter">By Quarter</option>
            <option value="year">By Year</option>
          </select>
        </div>
      </div>

      {/* Interactive Slicer */}
      {pivot.slicerField && computed.slicerOptions.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
          <span className="text-slate-500 font-medium mr-1">Slicer ({pivot.slicerField}):</span>
          <button
            type="button"
            onClick={() => onUpdatePivot({ ...pivot, slicerSelected: [] })}
            className={`px-2 py-0.5 rounded border ${
              !pivot.slicerSelected || pivot.slicerSelected.length === 0
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            All
          </button>
          {computed.slicerOptions.map((opt) => {
            const active = pivot.slicerSelected?.includes(opt);
            return (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  const cur = pivot.slicerSelected || [];
                  const next = active ? cur.filter((x) => x !== opt) : [...cur, opt];
                  onUpdatePivot({ ...pivot, slicerSelected: next });
                }}
                className={`px-2 py-0.5 rounded border ${
                  active
                    ? 'bg-sky-600 text-white border-sky-600'
                    : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      )}

      {/* PivotTable Grid or PivotChart */}
      {showPivotChart ? (
        <div className="space-y-2 pt-1">
          {computed.rowHeaders.map((rh) => {
            const val = computed.rowTotals[rh] ?? 0;
            const pct = Math.max(4, Math.round((Math.max(0, val) / maxRowTotal) * 100));
            return (
              <div key={rh} className="space-y-0.5 text-xs">
                <div className="flex justify-between font-mono tabular-nums">
                  <span className="font-sans text-slate-700 dark:text-slate-200">{rh}</span>
                  <span>{val.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                </div>
                <div className="h-2.5 rounded bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full bg-emerald-500" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200">
              <tr>
                <th className="px-2.5 py-1.5 border-b border-r border-slate-200 dark:border-slate-800">
                  {pivot.rowField}
                </th>
                {computed.colHeaders.map((ch) => (
                  <th
                    key={ch}
                    className="px-2.5 py-1.5 text-right border-b border-r border-slate-200 dark:border-slate-800"
                  >
                    {ch}
                  </th>
                ))}
                {pivot.colField && (
                  <th className="px-2.5 py-1.5 text-right border-b border-slate-200 dark:border-slate-800 font-semibold">
                    Grand Total
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono tabular-nums">
              {computed.rowHeaders.map((rh) => (
                <tr key={rh}>
                  <td className="px-2.5 py-1.5 font-sans font-medium text-slate-800 dark:text-slate-200 border-r border-slate-100 dark:border-slate-800">
                    {rh}
                  </td>
                  {computed.colHeaders.map((ch) => {
                    const v = computed.matrix[rh]?.[ch];
                    return (
                      <td
                        key={ch}
                        className="px-2.5 py-1.5 text-right text-slate-700 dark:text-slate-300 border-r border-slate-100 dark:border-slate-800"
                      >
                        {v === null || v === undefined
                          ? '—'
                          : v.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                      </td>
                    );
                  })}
                  {pivot.colField && (
                    <td className="px-2.5 py-1.5 text-right font-semibold text-slate-900 dark:text-slate-100">
                      {(computed.rowTotals[rh] ?? 0).toLocaleString(undefined, {
                        maximumFractionDigits: 2,
                      })}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-50 dark:bg-slate-900/70 font-mono font-semibold tabular-nums border-t border-slate-200 dark:border-slate-800">
              <tr>
                <td className="px-2.5 py-1.5 font-sans">Grand Total</td>
                {computed.colHeaders.map((ch) => (
                  <td key={ch} className="px-2.5 py-1.5 text-right">
                    {(computed.colTotals[ch] ?? 0).toLocaleString(undefined, {
                      maximumFractionDigits: 2,
                    })}
                  </td>
                ))}
                {pivot.colField && (
                  <td className="px-2.5 py-1.5 text-right text-emerald-600 dark:text-emerald-400">
                    {computed.grandTotal.toLocaleString(undefined, {
                      maximumFractionDigits: 2,
                    })}
                  </td>
                )}
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}

export function PivotBuilderModal({
  workbook,
  defaultRange,
  onClose,
  onInsertPivot,
}: {
  workbook: WorkbookData;
  defaultRange: string;
  onClose: () => void;
  onInsertPivot: (pivot: PivotTableDef) => void;
}) {
  const activeSheet =
    workbook.sheets.find((s) => s.id === workbook.activeSheetId) || workbook.sheets[0];

  const [name, setName] = useState('Summary PivotTable');
  const [sourceRange, setSourceRange] = useState(
    defaultRange.includes(':') ? defaultRange : 'A1:J13'
  );
  const [rowField, setRowField] = useState('Region');
  const [colField, setColField] = useState('');
  const [valueField, setValueField] = useState('Revenue');
  const [aggregation, setAggregation] = useState<PivotAggregation>('SUM');
  const [slicerField, setSlicerField] = useState('');
  const [calcName, setCalcName] = useState('');
  const [calcExpr, setCalcExpr] = useState('');

  const previewFields = useMemo(() => {
    const evaluated = evaluateWorkbook(workbook);
    return computePivotTable(workbook, evaluated, {
      id: 'tmp',
      name,
      sourceSheet: activeSheet.name,
      sourceRange,
      rowField,
      valueField,
      aggregation,
    }).availableFields;
  }, [activeSheet.name, aggregation, name, rowField, sourceRange, valueField, workbook]);

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-semibold text-base text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Table2 className="w-4 h-4 text-emerald-500" /> Create PivotTable
          </h2>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-200">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                PivotTable Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                Source Range ({activeSheet.name})
              </label>
              <input
                type="text"
                value={sourceRange}
                onChange={(e) => setSourceRange(e.target.value)}
                className="w-full px-3 py-2 rounded font-mono border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                Rows Field
              </label>
              <select
                value={previewFields.includes(rowField) ? rowField : previewFields[0] || ''}
                onChange={(e) => setRowField(e.target.value)}
                className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              >
                {previewFields.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                Columns Field (Optional)
              </label>
              <select
                value={colField}
                onChange={(e) => setColField(e.target.value)}
                className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              >
                <option value="">(None)</option>
                {previewFields.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                Values Field
              </label>
              <select
                value={
                  previewFields.includes(valueField)
                    ? valueField
                    : previewFields[previewFields.length - 1] || ''
                }
                onChange={(e) => setValueField(e.target.value)}
                className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              >
                {previewFields.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                Aggregation
              </label>
              <select
                value={aggregation}
                onChange={(e) => setAggregation(e.target.value as PivotAggregation)}
                className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              >
                <option value="SUM">SUM</option>
                <option value="COUNT">COUNT</option>
                <option value="AVERAGE">AVERAGE</option>
                <option value="MIN">MIN</option>
                <option value="MAX">MAX</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
              Interactive Slicer Field (Optional)
            </label>
            <select
              value={slicerField}
              onChange={(e) => setSlicerField(e.target.value)}
              className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            >
              <option value="">(None)</option>
              {previewFields.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1 border-t border-slate-200 dark:border-slate-800">
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">
                Calculated Field Name (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. NetMargin"
                value={calcName}
                onChange={(e) => setCalcName(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">
                Formula Expression
              </label>
              <input
                type="text"
                placeholder="e.g. Revenue * 0.35"
                value={calcExpr}
                onChange={(e) => setCalcExpr(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded font-mono border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 text-xs"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              const chosenRow = previewFields.includes(rowField)
                ? rowField
                : previewFields[0] || rowField;
              const chosenVal = previewFields.includes(valueField)
                ? valueField
                : previewFields[previewFields.length - 1] || valueField;
              onInsertPivot({
                id: `piv_${Date.now()}`,
                name: name.trim() || 'PivotTable',
                sourceSheet: activeSheet.name,
                sourceRange: sourceRange.trim() || 'A1:J13',
                rowField: chosenRow,
                colField: colField || undefined,
                valueField: chosenVal,
                aggregation,
                slicerField: slicerField || undefined,
                calculatedField:
                  calcName.trim() && calcExpr.trim()
                    ? { name: calcName.trim(), formulaExpr: calcExpr.trim() }
                    : undefined,
              });
              onClose();
            }}
            className="px-3.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Create PivotTable
          </button>
        </div>
      </div>
    </div>
  );
}
