# Exam System MCP Server (`exam-system-mcp-server`)

Model Context Protocol (MCP) server for the **Dual-Interface Examination System**. It connects AI assistants directly to the shared Prisma SQLite database (`backend/prisma/dev.db`) for instructor authoring, submission audits, descriptive grading, proctoring review, and analytics.

> **Security Note:** This server exposes instructor/admin workflows (including answer keys and student submission data). Use it for faculty/admin workflows only—never expose it to student-facing exam clients.

## Capabilities

### Tools (15)
- **Analytics & Directory**
  - `exam_get_dashboard_overview` — KPI summary (exams, students, submissions, pass rate, average score, high-risk proctoring count, pending descriptive reviews).
  - `exam_list_students` — Paginated student search with attempt & pass statistics (password hashes excluded).
- **Exam & Question Authoring**
  - `exam_list_exams` — Filterable, paginated exam list (published/draft, subject, search).
  - `exam_get_exam_details` — Full exam config and ordered questions across all 7 types (optional answer-key redaction).
  - `exam_create_exam` — Transactional creation of an exam with validated nested questions & options.
  - `exam_add_questions` — Append validated questions to an existing exam and optionally recalculate `totalMarks`.
  - `exam_set_publish_status` — Publish (with readiness checks) or unpublish an exam.
  - `exam_duplicate_exam` — Clone an exam and its questions/options as a new draft.
  - `exam_delete_exam` — Permanently delete an exam (requires `confirm: true`).
- **Submissions, Grading & Proctoring**
  - `exam_list_submissions` — Filter attempts by `examId`, `studentId`, `status`, or `flaggedOnly`.
  - `exam_get_submission_audit` — Full per-question breakdown and chronological focus-loss violation timeline.
  - `exam_list_pending_grading` — List submitted `SHORT_ANSWER` / `LONG_ANSWER` answers awaiting manual grading (`isCorrect === null`).
  - `exam_grade_descriptive_answer` — Award marks for a descriptive answer and atomically recalculate the attempt's `score`, `percentage`, and `passed` status.
  - `exam_get_proctoring_alerts` — Focus-loss violation summary against each exam's `focusLossThreshold`.
  - `exam_export_results_csv` — RFC 4180 CSV export of submitted results for an exam.

### Resources (3)
- `exam://schema/question-types` — Canonical spec for all 7 question types (`MCQ`, `MULTIPLE_SELECT`, `TRUE_FALSE`, `FILL_BLANK`, `NUMERICAL`, `SHORT_ANSWER`, `LONG_ANSWER`).
- `exam://dashboard/summary` — Live system summary metrics.
- `exam://exams/{examId}` — Dynamic read-only exam definition template with `examId` autocomplete.

### Prompts (3)
- `author_exam_from_topic` — Guided multi-format exam creation workflow.
- `audit_exam_integrity` — Guided proctoring & focus-loss audit workflow.
- `grade_descriptive_submissions` — Guided review & grading of pending descriptive answers.

## Setup & Build

```bash
cd mcp-server
npm install
npm run build
```

`npm run build` automatically generates the Prisma client from `../backend/prisma/schema.prisma` into `mcp-server/node_modules/.prisma/client` and compiles TypeScript into `dist/`.

## Running & Testing

### 1. Test with MCP Inspector
```bash
npm run inspector
```

### 2. Local `stdio` Client Configuration (Antigravity / Claude Desktop / Cursor)
```json
{
  "mcpServers": {
    "exam-system": {
      "command": "node",
      "args": ["c:/Users/Lenovo/Desktop/5th SEM project/mcp-server/dist/index.js"]
    }
  }
}
```

### 3. Streamable HTTP Mode (Optional)
```bash
npm run start:http
# Serves MCP endpoint at http://127.0.0.1:3100/mcp
```
