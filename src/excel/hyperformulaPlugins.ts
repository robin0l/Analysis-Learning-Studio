import {
  CellError,
  ErrorType,
  FunctionArgumentType,
  FunctionPlugin,
  SimpleRangeValue,
} from 'hyperformula';

// Registers CONCAT, XMATCH, and AVERAGEIFS so all 58 curriculum Excel functions work natively in HyperFormula 3.5.0
export class ExcelExtendedFunctionsPlugin extends FunctionPlugin {
  static implementedFunctions = {
    CONCAT: {
      method: 'concat',
      parameters: [{ argumentType: FunctionArgumentType.ANY }],
      repeatLastArgs: 1,
    },
    XMATCH: {
      method: 'xmatch',
      parameters: [
        { argumentType: FunctionArgumentType.SCALAR },
        { argumentType: FunctionArgumentType.RANGE },
        { argumentType: FunctionArgumentType.INTEGER, optionalArg: true, defaultValue: 0 },
        { argumentType: FunctionArgumentType.INTEGER, optionalArg: true, defaultValue: 1 },
      ],
    },
    AVERAGEIFS: {
      method: 'averageifs',
      parameters: [
        { argumentType: FunctionArgumentType.RANGE },
        { argumentType: FunctionArgumentType.RANGE },
        { argumentType: FunctionArgumentType.SCALAR },
      ],
      repeatLastArgs: 2,
    },
  };

  concat(ast: unknown, state: unknown) {
    return this.runFunction(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ast as any,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      state as any,
      this.metadata('CONCAT'),
      (...args: unknown[]) => {
        const parts: string[] = [];
        for (const arg of args) {
          if (arg instanceof SimpleRangeValue) {
            for (const row of arg.data) {
              for (const cell of row) {
                if (cell instanceof CellError) return cell;
                if (cell !== null && cell !== undefined) parts.push(String(cell));
              }
            }
          } else if (arg instanceof CellError) {
            return arg;
          } else if (arg !== null && arg !== undefined) {
            parts.push(String(arg));
          }
        }
        return parts.join('');
      }
    );
  }

  xmatch(ast: unknown, state: unknown) {
    return this.runFunction(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ast as any,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      state as any,
      this.metadata('XMATCH'),
      (lookupVal: unknown, lookupArray: unknown, matchMode = 0, searchMode = 1) => {
        if (lookupVal instanceof CellError) return lookupVal;
        if (!(lookupArray instanceof SimpleRangeValue)) {
          return new CellError(ErrorType.VALUE, 'XMATCH requires a range');
        }
        const flat: unknown[] = [];
        for (const row of lookupArray.data) {
          for (const cell of row) flat.push(cell);
        }

        const norm = (v: unknown) => (typeof v === 'string' ? v.toLowerCase() : v);
        const target = norm(lookupVal);

        const matchesExact = (val: unknown) => {
          if (matchMode === 2 && typeof target === 'string' && typeof val === 'string') {
            const regexStr =
              '^' +
              target
                .replace(/[.+^${}()|[\]\\]/g, '\\$&')
                .replace(/\*/g, '.*')
                .replace(/\?/g, '.') +
              '$';
            return new RegExp(regexStr, 'i').test(val);
          }
          return norm(val) === target;
        };

        const indices =
          searchMode === -1
            ? Array.from({ length: flat.length }, (_, i) => flat.length - 1 - i)
            : Array.from({ length: flat.length }, (_, i) => i);

        for (const i of indices) {
          if (matchesExact(flat[i])) return i + 1;
        }

        if (matchMode === -1 || matchMode === 1) {
          const numTarget = Number(lookupVal);
          if (!Number.isNaN(numTarget)) {
            let bestIdx = -1;
            let bestVal = matchMode === -1 ? -Infinity : Infinity;
            for (const i of indices) {
              const num = Number(flat[i]);
              if (Number.isNaN(num)) continue;
              if (matchMode === -1 && num <= numTarget && num > bestVal) {
                bestVal = num;
                bestIdx = i;
              }
              if (matchMode === 1 && num >= numTarget && num < bestVal) {
                bestVal = num;
                bestIdx = i;
              }
            }
            if (bestIdx >= 0) return bestIdx + 1;
          }
        }

        return new CellError(ErrorType.NA, 'Value not found in XMATCH');
      }
    );
  }

  averageifs(ast: unknown, state: unknown) {
    return this.runFunction(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ast as any,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      state as any,
      this.metadata('AVERAGEIFS'),
      (avgRange: unknown, ...criteriaPairs: unknown[]) => {
        if (!(avgRange instanceof SimpleRangeValue)) {
          return new CellError(ErrorType.VALUE, 'AVERAGEIFS requires a range');
        }
        if (criteriaPairs.length < 2 || criteriaPairs.length % 2 !== 0) {
          return new CellError(ErrorType.VALUE, 'Invalid criteria pairs');
        }

        const rows = avgRange.height();
        const cols = avgRange.width();

        const pairs: Array<{ range: SimpleRangeValue; criterion: unknown }> = [];
        for (let i = 0; i < criteriaPairs.length; i += 2) {
          const r = criteriaPairs[i];
          if (!(r instanceof SimpleRangeValue) || r.height() !== rows || r.width() !== cols) {
            return new CellError(ErrorType.VALUE, 'Criteria ranges must match average range size');
          }
          pairs.push({ range: r, criterion: criteriaPairs[i + 1] });
        }

        const matchesCriterion = (cellVal: unknown, crit: unknown): boolean => {
          if (crit === null || crit === undefined) return cellVal === null || cellVal === undefined;
          const critStr = String(crit);
          const opMatch = critStr.match(/^(<=|>=|<>|<|>|=)(.*)$/);
          if (opMatch) {
            const [, op, rhsRaw] = opMatch;
            const rhsNum = Number(rhsRaw);
            const lhsNum = Number(cellVal);
            const bothNum =
              rhsRaw.trim() !== '' &&
              cellVal !== null &&
              cellVal !== '' &&
              !Number.isNaN(rhsNum) &&
              !Number.isNaN(lhsNum);
            if (op === '=') return bothNum ? lhsNum === rhsNum : String(cellVal ?? '').toLowerCase() === rhsRaw.toLowerCase();
            if (op === '<>') return bothNum ? lhsNum !== rhsNum : String(cellVal ?? '').toLowerCase() !== rhsRaw.toLowerCase();
            if (!bothNum) return false;
            if (op === '>') return lhsNum > rhsNum;
            if (op === '<') return lhsNum < rhsNum;
            if (op === '>=') return lhsNum >= rhsNum;
            if (op === '<=') return lhsNum <= rhsNum;
          }
          if (typeof crit === 'string' && (crit.includes('*') || crit.includes('?'))) {
            const regexStr =
              '^' +
              crit
                .replace(/[.+^${}()|[\]\\]/g, '\\$&')
                .replace(/\*/g, '.*')
                .replace(/\?/g, '.') +
              '$';
            return new RegExp(regexStr, 'i').test(String(cellVal ?? ''));
          }
          if (typeof cellVal === 'number' && !Number.isNaN(Number(crit)) && critStr.trim() !== '') {
            return cellVal === Number(crit);
          }
          return String(cellVal ?? '').toLowerCase() === critStr.toLowerCase();
        };

        let sum = 0;
        let count = 0;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const val = avgRange.data[r][c];
            if (typeof val !== 'number') continue;
            let allMatch = true;
            for (const p of pairs) {
              if (!matchesCriterion(p.range.data[r][c], p.criterion)) {
                allMatch = false;
                break;
              }
            }
            if (allMatch) {
              sum += val;
              count++;
            }
          }
        }

        if (count === 0) return new CellError(ErrorType.DIV_BY_ZERO, 'No matching numeric cells');
        return sum / count;
      }
    );
  }
}

export const ExcelExtendedFunctionsTranslations = {
  enGB: {
    CONCAT: 'CONCAT',
    XMATCH: 'XMATCH',
    AVERAGEIFS: 'AVERAGEIFS',
  },
  enUS: {
    CONCAT: 'CONCAT',
    XMATCH: 'XMATCH',
    AVERAGEIFS: 'AVERAGEIFS',
  },
};
