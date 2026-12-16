import initSqlJs, { type Database as SqlJsDatabase, type SqlJsStatic } from 'sql.js';
import sqlWasmUrl from 'sql.js/dist/sql-wasm.wasm?url';
import type {
  ColumnSchema,
  DatabaseInspection,
  DatabaseMetadata,
  ForeignKeyRef,
  IndexSchema,
  QueryExecutionResult,
  SqlPrimitive,
  StatementResult,
  TableSchema,
  ViewSchema,
} from './types';

const COMMON_SQLITE_FUNCTIONS = [
  'COUNT',
  'SUM',
  'AVG',
  'MIN',
  'MAX',
  'ROUND',
  'ABS',
  'COALESCE',
  'NULLIF',
  'IIF',
  'CAST',
  'LENGTH',
  'LOWER',
  'UPPER',
  'TRIM',
  'SUBSTR',
  'REPLACE',
  'STRFTIME',
  'DATE',
  'DATETIME',
  'JULIANDAY',
  'ROW_NUMBER',
  'RANK',
  'DENSE_RANK',
  'LAG',
  'LEAD',
  'NTILE',
];

function quoteIdent(ident: string): string {
  return `"${ident.replace(/"/g, '""')}"`;
}

function splitSqlStatements(sql: string): string[] {
  const statements: string[] = [];
  let current = '';
  let inSingle = false;
  let inDouble = false;
  let inLineComment = false;
  let inBlockComment = false;

  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    const next = sql[i + 1];

    if (inLineComment) {
      current += ch;
      if (ch === '\n') inLineComment = false;
      continue;
    }
    if (inBlockComment) {
      current += ch;
      if (ch === '*' && next === '/') {
        current += '/';
        i++;
        inBlockComment = false;
      }
      continue;
    }

    if (!inSingle && !inDouble) {
      if (ch === '-' && next === '-') {
        inLineComment = true;
        current += '--';
        i++;
        continue;
      }
      if (ch === '/' && next === '*') {
        inBlockComment = true;
        current += '/*';
        i++;
        continue;
      }
    }

    if (ch === "'" && !inDouble) {
      if (inSingle && next === "'") {
        current += "''";
        i++;
        continue;
      }
      inSingle = !inSingle;
      current += ch;
      continue;
    }

    if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
      current += ch;
      continue;
    }

    if (ch === ';' && !inSingle && !inDouble) {
      const trimmed = current.trim();
      if (trimmed) statements.push(trimmed);
      current = '';
      continue;
    }

    current += ch;
  }

  const tail = current.trim();
  if (tail && tail.replace(/--[^\n]*\n?/g, '').trim()) {
    statements.push(tail);
  }
  return statements;
}

function isRowReturningSql(stmt: string): boolean {
  const cleaned = stmt.replace(/^(\s*--[^\n]*\n?|\s*\/\*[\s\S]*?\*\/\s*)*/g, '').trim();
  return /^(SELECT|WITH|PRAGMA|EXPLAIN|VALUES)\b/i.test(cleaned);
}

class SqliteEngineService {
  private SQL: SqlJsStatic | null = null;
  private initPromise: Promise<void> | null = null;
  private dbs = new Map<string, { db: SqlJsDatabase; metadata: DatabaseMetadata }>();

  async init(): Promise<void> {
    if (this.SQL) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      this.SQL = await initSqlJs({
        locateFile: () => sqlWasmUrl,
      });
    })();

    return this.initPromise;
  }

  private ensureSql(): SqlJsStatic {
    if (!this.SQL) {
      throw new Error('SQLite WASM engine is not initialized yet.');
    }
    return this.SQL;
  }

  private ensureDbEntry(name: string): { db: SqlJsDatabase; metadata: DatabaseMetadata } {
    const entry = this.dbs.get(name);
    if (!entry) {
      throw new Error(`Database "${name}" is not loaded.`);
    }
    return entry;
  }

  createDatabase(
    name: string,
    description: string,
    isSample = false,
    seedSql?: string
  ): DatabaseMetadata {
    const SQL = this.ensureSql();
    const cleanName = name.trim();
    if (!cleanName) throw new Error('Database name cannot be empty.');
    if (this.dbs.has(cleanName)) {
      this.dbs.get(cleanName)?.db.close();
      this.dbs.delete(cleanName);
    }

    const db = new SQL.Database();
    db.run('PRAGMA foreign_keys = ON;');
    if (seedSql) {
      db.run(seedSql);
    }

    const bytes = db.export();
    const now = new Date().toISOString();
    const metadata: DatabaseMetadata = {
      name: cleanName,
      description: description || 'Local SQLite practice database',
      logicalFileLabel: `${cleanName.toLowerCase().replace(/[^a-z0-9_-]/g, '_')}.sqlite`,
      byteSize: bytes.byteLength,
      createdAt: now,
      updatedAt: now,
      isSample,
    };

    this.dbs.set(cleanName, { db, metadata });
    return metadata;
  }

  loadDatabaseFromBinary(metadata: DatabaseMetadata, binary: Uint8Array): void {
    const SQL = this.ensureSql();
    if (this.dbs.has(metadata.name)) {
      this.dbs.get(metadata.name)?.db.close();
    }
    const db = new SQL.Database(binary);
    db.run('PRAGMA foreign_keys = ON;');
    this.dbs.set(metadata.name, {
      db,
      metadata: {
        ...metadata,
        byteSize: binary.byteLength,
      },
    });
  }

  renameDatabase(oldName: string, newName: string): DatabaseMetadata {
    const cleanNew = newName.trim();
    if (!/^[A-Za-z][A-Za-z0-9_]{1,40}$/.test(cleanNew)) {
      throw new Error('Use 2–41 letters, numbers, or underscores starting with a letter.');
    }
    if (oldName !== cleanNew && this.dbs.has(cleanNew)) {
      throw new Error(`A database named "${cleanNew}" already exists.`);
    }
    const entry = this.ensureDbEntry(oldName);
    this.dbs.delete(oldName);
    const updated: DatabaseMetadata = {
      ...entry.metadata,
      name: cleanNew,
      logicalFileLabel: `${cleanNew.toLowerCase().replace(/[^a-z0-9_-]/g, '_')}.sqlite`,
      updatedAt: new Date().toISOString(),
    };
    this.dbs.set(cleanNew, { db: entry.db, metadata: updated });
    return updated;
  }

  deleteDatabase(name: string): void {
    const entry = this.dbs.get(name);
    if (entry) {
      entry.db.close();
      this.dbs.delete(name);
    }
  }

  exportDatabaseBinary(name: string): Uint8Array {
    const entry = this.ensureDbEntry(name);
    const binary = entry.db.export();
    entry.metadata.byteSize = binary.byteLength;
    entry.metadata.updatedAt = new Date().toISOString();
    return binary;
  }

  listDatabaseNames(): string[] {
    return Array.from(this.dbs.keys());
  }

  getDatabaseMetadata(name: string): DatabaseMetadata | null {
    return this.dbs.get(name)?.metadata ?? null;
  }

  private getTableColumns(db: SqlJsDatabase, tableName: string): ColumnSchema[] {
    const fkMap = new Map<string, ForeignKeyRef>();
    try {
      const fkRes = db.exec(`PRAGMA foreign_key_list(${quoteIdent(tableName)});`);
      if (fkRes[0]) {
        const colIdx = {
          table: fkRes[0].columns.indexOf('table'),
          from: fkRes[0].columns.indexOf('from'),
          to: fkRes[0].columns.indexOf('to'),
        };
        for (const r of fkRes[0].values) {
          const fromCol = String(r[colIdx.from]);
          fkMap.set(fromCol, {
            table: String(r[colIdx.table]),
            toColumn: String(r[colIdx.to]),
          });
        }
      }
    } catch {
      // Ignore pragma errors on views
    }

    const infoRes = db.exec(`PRAGMA table_info(${quoteIdent(tableName)});`);
    if (!infoRes[0]) return [];
    const cols = infoRes[0].columns;
    const nameIdx = cols.indexOf('name');
    const typeIdx = cols.indexOf('type');
    const notNullIdx = cols.indexOf('notnull');
    const dfltIdx = cols.indexOf('dflt_value');
    const pkIdx = cols.indexOf('pk');

    return infoRes[0].values.map((row) => {
      const colName = String(row[nameIdx]);
      return {
        name: colName,
        type: String(row[typeIdx] || 'ANY'),
        notnull: Number(row[notNullIdx]) > 0,
        dflt_value: row[dfltIdx] === null ? null : String(row[dfltIdx]),
        pk: Number(row[pkIdx]) || 0,
        foreignKey: fkMap.get(colName),
      };
    });
  }

  inspectDatabase(name: string): DatabaseInspection | null {
    const entry = this.dbs.get(name);
    if (!entry) return null;
    const { db, metadata } = entry;

    const objectsRes = db.exec(
      `SELECT type, name, tbl_name, sql
       FROM sqlite_master
       WHERE name NOT LIKE 'sqlite_%'
       ORDER BY name;`
    );

    const tables: TableSchema[] = [];
    const views: ViewSchema[] = [];
    const indexes: IndexSchema[] = [];

    if (objectsRes[0]) {
      for (const row of objectsRes[0].values) {
        const type = String(row[0]);
        const objName = String(row[1]);
        const tblName = String(row[2]);
        const sql = row[3] ? String(row[3]) : undefined;

        if (type === 'index') {
          let idxCols: string[] = [];
          try {
            const idxInfo = db.exec(`PRAGMA index_info(${quoteIdent(objName)});`);
            if (idxInfo[0]) {
              const nameIdx = idxInfo[0].columns.indexOf('name');
              idxCols = idxInfo[0].values.map((v) => String(v[nameIdx]));
            }
          } catch {
            // ignore
          }
          indexes.push({
            name: objName,
            tableName: tblName,
            columns: idxCols,
          });
        }
      }

      for (const row of objectsRes[0].values) {
        const type = String(row[0]);
        const objName = String(row[1]);
        const sql = row[3] ? String(row[3]) : undefined;

        if (type === 'table') {
          let rowCount = 0;
          try {
            const cnt = db.exec(`SELECT COUNT(*) FROM ${quoteIdent(objName)};`);
            rowCount = Number(cnt[0]?.values?.[0]?.[0] ?? 0);
          } catch {
            rowCount = 0;
          }
          tables.push({
            name: objName,
            rowCount,
            sql,
            columns: this.getTableColumns(db, objName),
            indexes: indexes.filter((ix) => ix.tableName === objName),
          });
        } else if (type === 'view') {
          views.push({
            name: objName,
            sql,
            columns: this.getTableColumns(db, objName),
          });
        }
      }
    }

    return {
      metadata: { ...metadata },
      tables,
      views,
      indexes,
      functions: COMMON_SQLITE_FUNCTIONS,
    };
  }

  executeQuery(databaseName: string, sql: string): QueryExecutionResult {
    const start = performance.now();
    const id = `exec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const executedAt = new Date().toISOString();

    const entry = this.dbs.get(databaseName);
    if (!entry) {
      return {
        id,
        databaseName,
        sql,
        success: false,
        durationMs: 0,
        statementResults: [],
        messages: [`Database "${databaseName}" not found.`],
        errorMessage: `Database "${databaseName}" not found.`,
        executedAt,
      };
    }

    const statements = splitSqlStatements(sql);
    if (statements.length === 0) {
      return {
        id,
        databaseName,
        sql,
        success: false,
        durationMs: 0,
        statementResults: [],
        messages: ['No executable SQL statements found.'],
        errorMessage: 'Enter a SQL statement before executing.',
        executedAt,
      };
    }

    const statementResults: StatementResult[] = [];
    const messages: string[] = [];

    try {
      for (const stmtSql of statements) {
        const returnsRows = isRowReturningSql(stmtSql);
        const stmt = entry.db.prepare(stmtSql);
        try {
          const columns = stmt.getColumnNames();
          const rows: SqlPrimitive[][] = [];
          while (stmt.step()) {
            rows.push(stmt.get() as SqlPrimitive[]);
          }
          const hasColumns = columns.length > 0 || returnsRows;
          if (hasColumns) {
            statementResults.push({
              statement: stmtSql,
              isSelect: true,
              columns,
              rows,
              rowCount: rows.length,
            });
            messages.push(`Returned ${rows.length} row(s).`);
          } else {
            const changes = entry.db.getRowsModified();
            statementResults.push({
              statement: stmtSql,
              isSelect: false,
              columns: [],
              rows: [],
              rowCount: changes,
              changes,
            });
            messages.push(`Command executed (${changes} row(s) affected).`);
          }
        } finally {
          stmt.free();
        }
      }

      const durationMs = Math.max(1, Math.round(performance.now() - start));
      entry.metadata.updatedAt = executedAt;

      return {
        id,
        databaseName,
        sql,
        success: true,
        durationMs,
        statementResults,
        messages,
        executedAt,
      };
    } catch (err) {
      const durationMs = Math.max(1, Math.round(performance.now() - start));
      const errMsg = err instanceof Error ? err.message : String(err);
      messages.push(`Error: ${errMsg}`);
      return {
        id,
        databaseName,
        sql,
        success: false,
        durationMs,
        statementResults,
        messages,
        errorMessage: errMsg,
        executedAt,
      };
    }
  }

  runParameterized(databaseName: string, sql: string, params: SqlPrimitive[]): void {
    const entry = this.ensureDbEntry(databaseName);
    const stmt = entry.db.prepare(sql);
    try {
      stmt.bind(params as (string | number | null | Uint8Array)[]);
      stmt.step();
    } finally {
      stmt.free();
    }
    entry.metadata.updatedAt = new Date().toISOString();
  }

  importCsvRows(
    databaseName: string,
    tableName: string,
    columns: Array<{ name: string; type: 'INTEGER' | 'REAL' | 'TEXT' }>,
    rows: string[][]
  ): { inserted: number; errors: string[] } {
    const entry = this.ensureDbEntry(databaseName);
    const colDefs = columns.map((c) => `${quoteIdent(c.name)} ${c.type}`).join(', ');
    entry.db.run(`CREATE TABLE IF NOT EXISTS ${quoteIdent(tableName)} (${colDefs});`);

    const placeholders = columns.map(() => '?').join(', ');
    const insertSql = `INSERT INTO ${quoteIdent(tableName)} (${columns
      .map((c) => quoteIdent(c.name))
      .join(', ')}) VALUES (${placeholders});`;

    let inserted = 0;
    const errors: string[] = [];

    entry.db.run('BEGIN TRANSACTION;');
    try {
      const stmt = entry.db.prepare(insertSql);
      try {
        for (let r = 0; r < rows.length; r++) {
          const rawRow = rows[r];
          try {
            const bound: (string | number | null)[] = columns.map((col, idx) => {
              const rawVal = (rawRow[idx] ?? '').trim();
              if (rawVal === '' || rawVal.toUpperCase() === 'NULL') return null;
              if (col.type === 'INTEGER') {
                const n = Number(rawVal.replace(/,/g, ''));
                return Number.isInteger(n) ? n : rawVal;
              }
              if (col.type === 'REAL') {
                const n = Number(rawVal.replace(/[$,]/g, ''));
                return Number.isFinite(n) ? n : rawVal;
              }
              return rawRow[idx] ?? '';
            });
            stmt.bind(bound);
            stmt.step();
            stmt.reset();
            inserted++;
          } catch (rowErr) {
            errors.push(`Row ${r + 1}: ${rowErr instanceof Error ? rowErr.message : String(rowErr)}`);
          }
        }
      } finally {
        stmt.free();
      }
      entry.db.run('COMMIT;');
    } catch (txErr) {
      entry.db.run('ROLLBACK;');
      throw txErr;
    }

    entry.metadata.updatedAt = new Date().toISOString();
    return { inserted, errors };
  }

  getSchemaSummaryText(databaseName: string): string {
    const insp = this.inspectDatabase(databaseName);
    if (!insp) return '';
    const lines: string[] = [`Database: ${insp.metadata.name} (${insp.metadata.description})`];
    for (const tbl of insp.tables) {
      const cols = tbl.columns
        .map((c) => {
          const flags = [c.type];
          if (c.pk > 0) flags.push('PK');
          if (c.foreignKey) flags.push(`FK->${c.foreignKey.table}.${c.foreignKey.toColumn}`);
          return `${c.name} ${flags.join(' ')}`;
        })
        .join(', ');
      lines.push(`- Table ${tbl.name} (${tbl.rowCount} rows): ${cols}`);
    }
    if (insp.views.length > 0) {
      lines.push(`- Views: ${insp.views.map((v) => v.name).join(', ')}`);
    }
    return lines.join('\n');
  }
}

export const sqliteEngine = new SqliteEngineService();
