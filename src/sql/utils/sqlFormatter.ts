const SQL_CLAUSE_BREAKS = [
  'SELECT DISTINCT',
  'SELECT',
  'FROM',
  'LEFT OUTER JOIN',
  'LEFT JOIN',
  'INNER JOIN',
  'CROSS JOIN',
  'JOIN',
  'WHERE',
  'GROUP BY',
  'HAVING',
  'ORDER BY',
  'UNION ALL',
  'UNION',
  'INTERSECT',
  'EXCEPT',
  'LIMIT',
  'OFFSET',
];

const RESERVED_WORDS = new Set([
  'ON',
  'USING',
  'WHERE',
  'GROUP',
  'ORDER',
  'HAVING',
  'LIMIT',
  'OFFSET',
  'INNER',
  'LEFT',
  'RIGHT',
  'FULL',
  'CROSS',
  'JOIN',
  'UNION',
  'INTERSECT',
  'EXCEPT',
  'SET',
  'VALUES',
  'AS',
  'AND',
  'OR',
]);

export function extractTableAliases(sql: string, knownTables: string[]): Map<string, string> {
  const map = new Map<string, string>();
  const knownLower = new Map<string, string>();
  for (const name of knownTables) {
    knownLower.set(name.toLowerCase(), name);
  }

  const pattern = /\b(?:FROM|JOIN)\s+(?:"([^"]+)"|`([^`]+)`|([A-Za-z_][A-Za-z0-9_]*))(?:\s+(?:AS\s+)?([A-Za-z_][A-Za-z0-9_]*))?/gi;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(sql)) !== null) {
    const rawTable = match[1] || match[2] || match[3];
    if (!rawTable) continue;
    const canonical = knownLower.get(rawTable.toLowerCase()) || rawTable;
    map.set(canonical.toLowerCase(), canonical);

    const candidateAlias = match[4];
    if (candidateAlias && !RESERVED_WORDS.has(candidateAlias.toUpperCase())) {
      map.set(candidateAlias.toLowerCase(), canonical);
    }
  }
  return map;
}

export function formatSql(sql: string, tabSize = 2): string {
  const trimmed = sql.trim();
  if (!trimmed) return '';

  const indent = ' '.repeat(Math.max(2, tabSize));
  const strings: string[] = [];
  const masked = trimmed.replace(/'([^']|'')*'|"([^"]|"")*"/g, (m) => {
    const idx = strings.length;
    strings.push(m);
    return `__SQL_STR_${idx}__`;
  });

  let formatted = masked
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\s*,\s*/g, ',\n' + indent);

  for (const kw of SQL_CLAUSE_BREAKS) {
    const re = new RegExp(`\\b${kw.replace(/ /g, '\\s+')}\\b`, 'gi');
    formatted = formatted.replace(re, `\n${kw}`);
  }

  formatted = formatted
    .replace(/\b(AND|OR)\b/gi, (m) => `\n${indent}${m.toUpperCase()}`)
    .replace(/\n{2,}/g, '\n')
    .trim();

  formatted = formatted.replace(/__SQL_STR_(\d+)__/g, (_m, idx) => strings[Number(idx)] ?? '');
  return formatted;
}
