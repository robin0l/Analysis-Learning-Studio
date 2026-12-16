import { useState } from 'react';
import { BookOpen, Bot, FileSpreadsheet, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { getWorkbookSummaryForAi } from '../../excel/excelEngine';
import { useApp } from '../../state/AppContext';
import { ExcelWorkbookEditor } from './ExcelWorkbookEditor';

export function ExcelWorkspaceView() {
  const {
    workbooks,
    activeWorkbook,
    setActiveWorkbookId,
    updateWorkbook,
    createBlankWorkbook,
    deleteWorkbook,
    resetSampleWorkbooks,
    addImportedWorkbook,
    settings,
    sendToMentorForExcelReview,
  } = useApp();

  const [showNewModal, setShowNewModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  if (!activeWorkbook) {
    return (
      <div className="h-full flex items-center justify-center text-sm text-slate-400">
        No workbook loaded.
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-slate-50 dark:bg-[#0B1120] overflow-hidden">
      {/* Top Workbook Bar */}
      <div className="px-4 py-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
            <span className="font-display font-semibold text-sm text-slate-900 dark:text-slate-100">
              Excel Workspace
            </span>
          </div>

          <select
            aria-label="Select Active Workbook"
            value={activeWorkbook.id}
            onChange={(e) => setActiveWorkbookId(e.target.value)}
            className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-medium text-slate-800 dark:text-slate-100"
          >
            {workbooks.map((wb) => (
              <option key={wb.id} value={wb.id}>
                {wb.name} ({wb.sheets.length} {wb.sheets.length === 1 ? 'sheet' : 'sheets'})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowNewModal(true)}
            className="px-2.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> New Workbook
          </button>

          {!activeWorkbook.isSample && workbooks.length > 1 && (
            <button
              type="button"
              onClick={() => deleteWorkbook(activeWorkbook.id)}
              title="Delete custom workbook"
              className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 text-xs text-rose-500 hover:bg-rose-500/10 flex items-center gap-1"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="hidden xl:inline text-slate-500 dark:text-slate-400">
            {activeWorkbook.description}
          </span>
          <button
            type="button"
            onClick={() => {
              const summary = getWorkbookSummaryForAi(activeWorkbook);
              sendToMentorForExcelReview({
                workbookName: activeWorkbook.name,
                sheetName:
                  activeWorkbook.sheets.find((s) => s.id === activeWorkbook.activeSheetId)?.name ||
                  activeWorkbook.sheets[0]?.name ||
                  'Sheet1',
                summary,
                prompt: `Review my active workbook "${activeWorkbook.name}" and suggest improvements or formulas.`,
              });
            }}
            className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center gap-1.5"
          >
            <Bot className="w-3.5 h-3.5 text-emerald-500" /> Ask AI Excel Mentor
          </button>
          <button
            type="button"
            onClick={() => setShowResetConfirm(true)}
            title="Restore default sample workbooks"
            className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Samples
          </button>
        </div>
      </div>

      {/* Interactive Spreadsheet Editor */}
      <div className="flex-1 min-h-0 p-2">
        <ExcelWorkbookEditor
          key={activeWorkbook.id}
          workbook={activeWorkbook}
          onChangeWorkbook={updateWorkbook}
          onImportNewWorkbook={addImportedWorkbook}
          showFormulaBar={settings.showFormulaBar}
          showGridlines={settings.showGridlines}
          fontSize={settings.gridFontSize}
          onAskMentor={(cellKey, formula, note) => {
            sendToMentorForExcelReview({
              workbookName: activeWorkbook.name,
              sheetName:
                activeWorkbook.sheets.find((s) => s.id === activeWorkbook.activeSheetId)?.name ||
                'Sheet1',
              cellKey,
              formula,
              summary: getWorkbookSummaryForAi(activeWorkbook),
              prompt: note,
            });
          }}
        />
      </div>

      {/* New Workbook Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-semibold text-sm flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-emerald-500" /> Create Blank Workbook
              </h2>
              <button type="button" onClick={() => setShowNewModal(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Workbook Name</label>
                <input
                  type="text"
                  value={newName}
                  placeholder="e.g. Q2 Financial Model"
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Description</label>
                <input
                  type="text"
                  value={newDesc}
                  placeholder="Optional summary"
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!newName.trim()}
                onClick={async () => {
                  await createBlankWorkbook(newName.trim(), newDesc.trim() || 'Custom Excel workbook');
                  setNewName('');
                  setNewDesc('');
                  setShowNewModal(false);
                }}
                className="px-3.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-medium"
              >
                Create Workbook
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Samples Confirm Modal */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <h2 className="font-display font-semibold text-sm">Reset Sample Workbooks?</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              This restores the 4 built-in sample workbooks (Retail Sales, HR & Payroll, Marketing ROAS, and Messy Customer Data) to their clean starter state. Custom workbooks are kept.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await resetSampleWorkbooks();
                  setShowResetConfirm(false);
                }}
                className="px-3.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium"
              >
                Restore Samples
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
