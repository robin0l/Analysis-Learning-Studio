# Excel Learning Studio

Interactive browser-based Microsoft Excel learning platform built with React, TypeScript, HyperFormula, SheetJS (`xlsx`), Monaco Editor, and Gemini AI.

## Features

- **Excel Workspace**: Multi-sheet workbooks, Formula Bar, Name Box, real-time HyperFormula calculation (58+ Excel functions including `XLOOKUP`, `XMATCH`, `FILTER`, `SORT`, `UNIQUE`, `SEQUENCE`, `SUMIFS`, `AVERAGEIFS`, `NETWORKDAYS`, `EOMONTH`, `DATEDIF`, `TEXTJOIN`), `$` absolute/mixed references, structured table references, Undo/Redo, Flash Fill, Sort & AutoFilter, Find & Replace, Freeze Panes, Conditional Formatting, Data Validation dropdowns, What-If Goal Seek, PivotTables & PivotCharts with Slicers, 9 chart types, and `.xlsx`/`.csv` import & export.
- **10-Level Curriculum & 20 Practice Challenges**: Embedded interactive spreadsheets with deterministic grading and 3-tier progressive hints.
- **Power Query ETL Lab (Level 7)** & **VBA Automation Lab (Level 8)**: Interactive browser simulators for Applied Steps + M code generation and Macro Recording + sandboxed VBA loops.
- **AI Excel Mentor**: Interactive Excel coach, formula review, daily assignments, interview prep, and adaptive revision via server-side Gemini API.
- **4 Capstone Projects & Timed Skill Assessments (Level 10)**.

## Browser Compatibility Notes

- Formula evaluation uses **HyperFormula 3.5.0 (GPL-3.0)** in the browser.
- Power Query Lab and VBA Lab run safe browser simulations; desktop-only Microsoft Excel features such as ActiveX/COM controls, `.xlsm` binary execution, Power Pivot DAX data models, and external ODBC database connections require desktop Microsoft Excel.

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables (copy `.env.example` to `.env` and add your Gemini key for AI features):
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   ```
3. Run the development server on port 3000:
   ```bash
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build
   npm start
   ```
