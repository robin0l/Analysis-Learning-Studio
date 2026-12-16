import { useState } from 'react';
import { RotateCcw, Settings } from 'lucide-react';
import { useApp } from '../state/AppContext';

export function SettingsView() {
  const { settings, updateSettings, resetSampleWorkbooks, resetLearningProgress } = useApp();
  const [confirmProgressReset, setConfirmProgressReset] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  return (
    <div className="h-full overflow-y-auto p-6 space-y-6 bg-slate-50 dark:bg-[#0B1120] max-w-3xl">
      <div>
        <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Settings className="w-5 h-5 text-emerald-500" /> Workspace Settings
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Configure spreadsheet appearance, learner profile, and local IndexedDB data.
        </p>
      </div>

      {notice && (
        <div className="p-3 rounded bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-300">
          {notice}
        </div>
      )}

      {/* Learner Profile */}
      <div className="p-5 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-4 text-xs">
        <h2 className="font-display font-semibold text-sm">Learner Profile</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-medium mb-1">Display Name</label>
            <input
              type="text"
              value={settings.learnerName}
              onChange={(e) => updateSettings({ learnerName: e.target.value })}
              className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Target Role</label>
            <input
              type="text"
              value={settings.targetRole}
              onChange={(e) => updateSettings({ targetRole: e.target.value })}
              className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            />
          </div>
        </div>
      </div>

      {/* Spreadsheet Grid Preferences */}
      <div className="p-5 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-4 text-xs">
        <h2 className="font-display font-semibold text-sm">Spreadsheet Grid & Theme</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-medium mb-1">Color Theme</label>
            <select
              value={settings.theme}
              onChange={(e) => updateSettings({ theme: e.target.value as 'dark' | 'light' })}
              className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            >
              <option value="dark">Dark Mode</option>
              <option value="light">Light Mode</option>
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Default Cell Font Size</label>
            <select
              value={settings.gridFontSize}
              onChange={(e) => updateSettings({ gridFontSize: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            >
              {[11, 12, 13, 14, 15].map((sz) => (
                <option key={sz} value={sz}>
                  {sz}px
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-6 pt-1">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.showFormulaBar}
              onChange={(e) => updateSettings({ showFormulaBar: e.target.checked })}
            />
            Show Formula Bar & Name Box
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.showGridlines}
              onChange={(e) => updateSettings({ showGridlines: e.target.checked })}
            />
            Show Worksheet Gridlines
          </label>
        </div>
      </div>

      {/* Data Reset */}
      <div className="p-5 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
        <h2 className="font-display font-semibold text-sm">Local Storage Management</h2>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={async () => {
              await resetSampleWorkbooks();
              setNotice('Sample business workbooks restored.');
            }}
            className="px-3.5 py-2 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Restore Sample Workbooks
          </button>

          {!confirmProgressReset ? (
            <button
              type="button"
              onClick={() => setConfirmProgressReset(true)}
              className="px-3.5 py-2 rounded border border-rose-500/40 text-rose-500 hover:bg-rose-500/10"
            >
              Reset Learning Progress
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await resetLearningProgress();
                  setConfirmProgressReset(false);
                  setNotice('Learning progress and attempt history cleared.');
                }}
                className="px-3.5 py-2 rounded bg-rose-600 text-white font-medium"
              >
                Confirm Reset Progress
              </button>
              <button
                type="button"
                onClick={() => setConfirmProgressReset(false)}
                className="px-3 py-2 rounded border border-slate-300 dark:border-slate-700"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
