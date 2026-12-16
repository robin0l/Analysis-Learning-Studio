import type {
  LearningProgressState,
  MentorConversation,
  WorkbookData,
  WorkspaceSettings,
} from '../excel/types';

const DB_NAME = 'excel_learning_studio_idb';
const DB_VERSION = 1;

const STORE_WORKBOOKS = 'workbooks';
const STORE_APP_STATE = 'app_state';

function openIDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_WORKBOOKS)) {
        db.createObjectStore(STORE_WORKBOOKS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_APP_STATE)) {
        db.createObjectStore(STORE_APP_STATE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function withStore<T>(
  storeName: string,
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  const db = await openIDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const store = tx.objectStore(storeName);
    const req = fn(store);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
    tx.onerror = () => db.close();
  });
}

export const indexedDbStore = {
  async listWorkbooks(): Promise<WorkbookData[]> {
    const db = await openIDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_WORKBOOKS, 'readonly');
      const store = tx.objectStore(STORE_WORKBOOKS);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as WorkbookData[]) || []);
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    });
  },

  async saveWorkbook(workbook: WorkbookData): Promise<void> {
    await withStore(STORE_WORKBOOKS, 'readwrite', (store) => store.put(workbook));
  },

  async deleteWorkbook(id: string): Promise<void> {
    await withStore(STORE_WORKBOOKS, 'readwrite', (store) => store.delete(id));
  },

  async clearAllWorkbooks(): Promise<void> {
    await withStore(STORE_WORKBOOKS, 'readwrite', (store) => store.clear());
  },

  async getStateValue<T>(key: string, fallback: T): Promise<T> {
    try {
      const val = await withStore<T | undefined>(STORE_APP_STATE, 'readonly', (store) =>
        store.get(key)
      );
      return val === undefined ? fallback : val;
    } catch {
      return fallback;
    }
  },

  async setStateValue<T>(key: string, value: T): Promise<void> {
    await withStore(STORE_APP_STATE, 'readwrite', (store) => store.put(value, key));
  },

  async loadWorkspaceBundle(): Promise<{
    progress: LearningProgressState;
    conversations: MentorConversation[];
    settings: WorkspaceSettings;
  }> {
    const today = new Date().toISOString().slice(0, 10);
    const defaultProgress: LearningProgressState = {
      completedLessonIds: [],
      completedTaskIds: [],
      reviewedLessonIds: [],
      completedChallengeIds: [],
      completedProjectIds: [],
      completedProjectSteps: {},
      completedPqTaskIds: [],
      completedVbaTaskIds: [],
      attempts: [],
      timeSpentMinutes: 0,
      streakDays: 1,
      lastActiveDate: today,
      activityDates: [today],
      interviewScores: [],
    };

    const defaultSettings: WorkspaceSettings = {
      theme: 'dark',
      gridFontSize: 13,
      showFormulaBar: true,
      showGridlines: true,
      educationalMode: true,
      learnerName: 'Analyst Learner',
      targetRole: 'Data / BI Analyst',
    };

    const [rawProgress, conversations, settings] = await Promise.all([
      this.getStateValue<Partial<LearningProgressState>>('learning_progress', defaultProgress),
      this.getStateValue<MentorConversation[]>('mentor_conversations', []),
      this.getStateValue<WorkspaceSettings>('workspace_settings', defaultSettings),
    ]);

    const progress: LearningProgressState = {
      ...defaultProgress,
      ...rawProgress,
      completedLessonIds: rawProgress.completedLessonIds ?? [],
      completedTaskIds: rawProgress.completedTaskIds ?? [],
      reviewedLessonIds: rawProgress.reviewedLessonIds ?? [],
      completedChallengeIds: rawProgress.completedChallengeIds ?? [],
      completedProjectIds: rawProgress.completedProjectIds ?? [],
      completedProjectSteps: rawProgress.completedProjectSteps ?? {},
      completedPqTaskIds: rawProgress.completedPqTaskIds ?? [],
      completedVbaTaskIds: rawProgress.completedVbaTaskIds ?? [],
      attempts: rawProgress.attempts ?? [],
      timeSpentMinutes: rawProgress.timeSpentMinutes ?? 0,
      activityDates: rawProgress.activityDates ?? [today],
      interviewScores: rawProgress.interviewScores ?? [],
    };

    return {
      progress,
      conversations,
      settings,
    };
  },
};
