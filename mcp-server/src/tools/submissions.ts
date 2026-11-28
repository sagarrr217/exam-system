import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { prisma } from '../config/db.js';
import {
  ExportResultsCsvInputSchema,
  GetProctoringAlertsInputSchema,
  GetSubmissionAuditInputSchema,
  GradeDescriptiveAnswerInputSchema,
  ListPendingGradingInputSchema,
  ListSubmissionsInputSchema
} from '../schemas/index.js';
import { recalculateAttemptScore } from '../services/examValidation.js';
import {
  escapeCsvCell,
  formatDateIso,
  formatErrorMessage,
  toolError,
  toolSuccess
} from '../utils/formatters.js';

export function registerSubmissionTools(server: McpServer): void {
  server.registerTool(
    'exam_list_submissions',
    {
      title: 'List Exam Submissions and Attempts',
      description:
        'List exam attempts filtered by examId, studentId, status (SUBMITTED/IN_PROGRESS/EXPIRED), or flaggedOnly (focus-loss threshold exceeded). Supports pagination.',
      inputSchema: ListSubmissionsInputSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false
      }
    },
    async ({ examId, studentId, status, flaggedOnly, limit, offset, response_format }) => {
      try {
        const where = {
          status,
          ...(examId ? { examId } : {}),
          ...(studentId
            ? {
                OR: [
                  { studentId },
                  { student: { studentId } }
                ]
              }
            : {})
        };

        const attempts = await prisma.examAttempt.findMany({
          where,
          orderBy: [{ submittedAt: 'desc' }, { startTime: 'desc' }],
          include: {
            student: {
              select: { id: true, name: true, email: true, studentId: true, department: true }
            },
            exam: {
              select: {
                id: true,
                title: true,
                subject: true,
                totalMarks: true,
                passingMarks: true,
                focusLossThreshold: true
              }
            },
            _count: { select: { focusLossLogs: true, answers: true } }
          }
        });

        const filtered = flaggedOnly
          ? attempts.filter((a) => a._count.focusLossLogs >= a.exam.focusLossThreshold)
          : attempts;

        const page = filtered.slice(offset, offset + limit);
        const total = filtered.length;

        const items = page.map((a) => ({
          attemptId: a.id,
          status: a.status,
          student: a.student,
          examId: a.exam.id,
          examTitle: a.exam.title,
          score: a.score,
          totalMarks: a.exam.totalMarks,
          percentage: Number(a.percentage.toFixed(1)),
          passed: a.passed,
          totalAnswered: a.totalAnswered,
          totalUnanswered: a.totalUnanswered,
          focusLossCount: a._count.focusLossLogs,
          focusLossThreshold: a.exam.focusLossThreshold,
          flagged: a._count.focusLossLogs >= a.exam.focusLossThreshold,
          startTime: a.startTime.toISOString(),
          submittedAt: formatDateIso(a.submittedAt)
        }));

        const payload = {
          total,
          count: items.length,
          offset,
          has_more: total > offset + items.length,
          ...(total > offset + items.length ? { next_offset: offset + items.length } : {}),
          submissions: items
        };

        if (response_format === 'json') {
          return toolSuccess(JSON.stringify(payload, null, 2), payload);
        }

        if (items.length === 0) {
          return toolSuccess('No exam attempts found matching the specified filters.', payload);
        }

        const lines = [`# Exam Attempts (${items.length} of ${total})`, ''];
        for (const sub of items) {
          const flagBadge = sub.flagged ? ' ⚠️ FLAGGED' : '';
          lines.push(
            `- **${sub.student.name}** (${sub.student.studentId || sub.student.email}) — *${sub.examTitle}* [${sub.status}]${flagBadge}` +
              `\n  Attempt: \`${sub.attemptId}\` | Score: ${sub.score}/${sub.totalMarks} (${sub.percentage}%, ${sub.passed ? 'PASSED' : 'FAILED'}) | Focus-loss: ${sub.focusLossCount}/${sub.focusLossThreshold}`
          );
        }

        return toolSuccess(lines.join('\n'), payload);
      } catch (error) {
        return toolError(`Failed to list submissions: ${formatErrorMessage(error)}`);
      }
    }
  );

  server.registerTool(
    'exam_get_submission_audit',
    {
      title: 'Audit Submission Details and Proctoring Logs',
      description:
        'Inspect a complete exam attempt by attemptId, including student info, score breakdown, every question and student response, grading status, and chronological focus-loss violation logs.',
      inputSchema: GetSubmissionAuditInputSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false
      }
    },
    async ({ attemptId, response_format }) => {
      try {
        const attempt = await prisma.examAttempt.findUnique({
          where: { id: attemptId },
          include: {
            student: {
              select: { id: true, name: true, email: true, studentId: true, department: true }
            },
            exam: {
              include: {
                questions: {
                  orderBy: { orderIndex: 'asc' },
                  include: { options: { orderBy: { orderIndex: 'asc' } } }
                }
              }
            },
            answers: {
              include: { selectedOption: true }
            },
            focusLossLogs: {
              orderBy: { timestamp: 'asc' }
            }
          }
        });

        if (!attempt) {
          return toolError(
            `Exam attempt "${attemptId}" not found.`,
            'Use exam_list_submissions to locate valid attempt IDs.'
          );
        }

        const questionBreakdown = attempt.exam.questions.map((q) => {
          const ans = attempt.answers.find((a) => a.questionId === q.id);
          return {
            questionId: q.id,
            studentAnswerId: ans?.id ?? null,
            orderIndex: q.orderIndex,
            type: q.type,
            text: q.text,
            maxMarks: q.marks,
            marksAwarded: ans?.marksAwarded ?? 0,
            isCorrect: ans?.isCorrect ?? null,
            selectedOptionText: ans?.selectedOption?.text ?? null,
            textAnswer: ans?.textAnswer ?? null,
            isMarkedForReview: ans?.isMarkedForReview ?? false
          };
        });

        const payload = {
          attemptId: attempt.id,
          status: attempt.status,
          student: attempt.student,
          exam: {
            id: attempt.exam.id,
            title: attempt.exam.title,
            subject: attempt.exam.subject,
            totalMarks: attempt.exam.totalMarks,
            passingMarks: attempt.exam.passingMarks,
            focusLossThreshold: attempt.exam.focusLossThreshold
          },
          score: attempt.score,
          percentage: Number(attempt.percentage.toFixed(1)),
          passed: attempt.passed,
          totalAnswered: attempt.totalAnswered,
          totalUnanswered: attempt.totalUnanswered,
          startTime: attempt.startTime.toISOString(),
          submittedAt: formatDateIso(attempt.submittedAt),
          focusLossCount: attempt.focusLossLogs.length,
          thresholdExceeded: attempt.focusLossLogs.length >= attempt.exam.focusLossThreshold,
          focusLossLogs: attempt.focusLossLogs.map((l) => ({
            id: l.id,
            eventType: l.eventType,
            timestamp: l.timestamp.toISOString(),
            durationSeconds: l.durationSeconds,
            details: l.details
          })),
          questions: questionBreakdown
        };

        if (response_format === 'json') {
          return toolSuccess(JSON.stringify(payload, null, 2), payload);
        }

        const lines = [
          `# Submission Audit: ${attempt.student.name} (${attempt.student.studentId || attempt.student.email})`,
          `**Exam**: ${attempt.exam.title} | **Status**: ${attempt.status}`,
          `**Score**: ${attempt.score}/${attempt.exam.totalMarks} (${payload.percentage}%) — **${attempt.passed ? 'PASSED' : 'FAILED'}**`,
          `**Proctoring**: ${payload.focusLossCount}/${attempt.exam.focusLossThreshold} focus-loss events${payload.thresholdExceeded ? ' (THRESHOLD EXCEEDED)' : ''}`,
          '',
          '## Question Breakdown'
        ];

        for (const qb of questionBreakdown) {
          const statusLabel =
            qb.isCorrect === true
              ? 'Correct'
              : qb.isCorrect === false
              ? 'Incorrect'
              : 'Pending Review';
          const answerPreview = qb.selectedOptionText ?? qb.textAnswer ?? '(Unanswered)';
          lines.push(
            `- **Q${qb.orderIndex + 1} [${qb.type}]** (${qb.marksAwarded}/${qb.maxMarks} marks, ${statusLabel})` +
              (qb.studentAnswerId ? ` [answerId: \`${qb.studentAnswerId}\`]` : '') +
              `\n  Prompt: ${qb.text}\n  Response: ${answerPreview}`
          );
        }

        if (payload.focusLossLogs.length > 0) {
          lines.push('', '## Focus-Loss Timeline');
          for (const log of payload.focusLossLogs) {
            lines.push(
              `- \`${log.timestamp}\` **${log.eventType}**${log.durationSeconds ? ` (${log.durationSeconds}s)` : ''} — ${log.details || 'No details'}`
            );
          }
        }

        return toolSuccess(lines.join('\n'), payload);
      } catch (error) {
        return toolError(`Failed to audit submission: ${formatErrorMessage(error)}`);
      }
    }
  );

  server.registerTool(
    'exam_list_pending_grading',
    {
      title: 'List Descriptive Answers Pending Manual Grading',
      description:
        'Find submitted descriptive answers (SHORT_ANSWER / LONG_ANSWER) awaiting instructor evaluation (where isCorrect is null). Returns studentAnswerId needed for exam_grade_descriptive_answer.',
      inputSchema: ListPendingGradingInputSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false
      }
    },
    async ({ examId, limit, offset, response_format }) => {
      try {
        const where = {
          isCorrect: null,
          attempt: {
            status: 'SUBMITTED',
            ...(examId ? { examId } : {})
          }
        };

        const [total, answers] = await Promise.all([
          prisma.studentAnswer.count({ where }),
          prisma.studentAnswer.findMany({
            where,
            skip: offset,
            take: limit,
            orderBy: { updatedAt: 'asc' },
            include: {
              question: {
                select: { id: true, text: true, type: true, marks: true, explanation: true }
              },
              attempt: {
                select: {
                  id: true,
                  submittedAt: true,
                  student: { select: { name: true, studentId: true, email: true } },
                  exam: { select: { id: true, title: true } }
                }
              }
            }
          })
        ]);

        const items = answers.map((a) => ({
          studentAnswerId: a.id,
          attemptId: a.attempt.id,
          examId: a.attempt.exam.id,
          examTitle: a.attempt.exam.title,
          studentName: a.attempt.student.name,
          studentId: a.attempt.student.studentId,
          questionType: a.question.type,
          questionText: a.question.text,
          maxMarks: a.question.marks,
          referenceExplanation: a.question.explanation,
          studentResponse: a.textAnswer || ''
        }));

        const payload = {
          total,
          count: items.length,
          offset,
          has_more: total > offset + items.length,
          ...(total > offset + items.length ? { next_offset: offset + items.length } : {}),
          pending: items
        };

        if (response_format === 'json') {
          return toolSuccess(JSON.stringify(payload, null, 2), payload);
        }

        if (items.length === 0) {
          return toolSuccess('No descriptive answers are currently pending manual grading.', payload);
        }

        const lines = [`# Pending Descriptive Grading (${items.length} of ${total})`, ''];
        for (const item of items) {
          lines.push(
            `- **${item.studentName}** (${item.studentId || 'N/A'}) — *${item.examTitle}*` +
              `\n  studentAnswerId: \`${item.studentAnswerId}\` | Max Marks: ${item.maxMarks} | Type: ${item.questionType}` +
              `\n  Question: ${item.questionText}` +
              `\n  Answer: ${item.studentResponse}` +
              (item.referenceExplanation ? `\n  Rubric/Explanation: ${item.referenceExplanation}` : '')
          );
        }

        return toolSuccess(lines.join('\n'), payload);
      } catch (error) {
        return toolError(`Failed to list pending grading items: ${formatErrorMessage(error)}`);
      }
    }
  );

  server.registerTool(
    'exam_grade_descriptive_answer',
    {
      title: 'Grade Descriptive Student Answer',
      description:
        'Award marks for a descriptive StudentAnswer (SHORT_ANSWER/LONG_ANSWER) and automatically recalculate the parent ExamAttempt score, percentage, and pass/fail status.',
      inputSchema: GradeDescriptiveAnswerInputSchema,
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false
      }
    },
    async ({ studentAnswerId, marksAwarded, isCorrect }) => {
      try {
        const answer = await prisma.studentAnswer.findUnique({
          where: { id: studentAnswerId },
          include: {
            question: { select: { marks: true, text: true } },
            attempt: { select: { id: true, status: true } }
          }
        });

        if (!answer) {
          return toolError(
            `StudentAnswer "${studentAnswerId}" not found.`,
            'Use exam_list_pending_grading or exam_get_submission_audit to find valid studentAnswerId values.'
          );
        }

        if (answer.attempt.status !== 'SUBMITTED') {
          return toolError('Cannot grade an answer before the attempt has been submitted.');
        }

        if (marksAwarded > answer.question.marks) {
          return toolError(
            `marksAwarded (${marksAwarded}) exceeds question max marks (${answer.question.marks}).`
          );
        }

        const resolvedCorrect =
          isCorrect ?? marksAwarded >= answer.question.marks / 2;

        const totals = await prisma.$transaction(async (tx) => {
          await tx.studentAnswer.update({
            where: { id: studentAnswerId },
            data: {
              marksAwarded,
              isCorrect: resolvedCorrect
            }
          });
          return recalculateAttemptScore(tx, answer.attempt.id);
        });

        const payload = {
          studentAnswerId,
          attemptId: answer.attempt.id,
          marksAwarded,
          maxMarks: answer.question.marks,
          isCorrect: resolvedCorrect,
          updatedAttempt: {
            score: totals.score,
            totalPossibleMarks: totals.totalPossibleMarks,
            percentage: Number(totals.percentage.toFixed(1)),
            passed: totals.passed
          }
        };

        return toolSuccess(
          `Graded answer \`${studentAnswerId}\`: awarded **${marksAwarded}/${answer.question.marks}** marks. ` +
            `Updated attempt \`${answer.attempt.id}\` score: **${totals.score}/${totals.totalPossibleMarks}** (${payload.updatedAttempt.percentage}%, ${totals.passed ? 'PASSED' : 'FAILED'}).`,
          payload
        );
      } catch (error) {
        return toolError(`Failed to grade answer: ${formatErrorMessage(error)}`);
      }
    }
  );

  server.registerTool(
    'exam_get_proctoring_alerts',
    {
      title: 'Get Proctoring Focus-Loss Alerts',
      description:
        'Summarize focus-loss proctoring violations across attempts (optionally filtered by examId), identifying candidates who met or exceeded the exam focusLossThreshold.',
      inputSchema: GetProctoringAlertsInputSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false
      }
    },
    async ({ examId, onlyExceededThreshold, limit, response_format }) => {
      try {
        const attempts = await prisma.examAttempt.findMany({
          where: {
            ...(examId ? { examId } : {}),
            focusLossLogs: { some: {} }
          },
          include: {
            student: { select: { name: true, studentId: true, email: true } },
            exam: { select: { id: true, title: true, focusLossThreshold: true } },
            focusLossLogs: {
              orderBy: { timestamp: 'desc' },
              select: { eventType: true, timestamp: true, durationSeconds: true }
            }
          }
        });

        const enriched = attempts
          .map((a) => {
            const eventBreakdown: Record<string, number> = {};
            for (const log of a.focusLossLogs) {
              eventBreakdown[log.eventType] = (eventBreakdown[log.eventType] || 0) + 1;
            }
            return {
              attemptId: a.id,
              status: a.status,
              studentName: a.student.name,
              studentId: a.student.studentId,
              examId: a.exam.id,
              examTitle: a.exam.title,
              violationCount: a.focusLossLogs.length,
              threshold: a.exam.focusLossThreshold,
              thresholdExceeded: a.focusLossLogs.length >= a.exam.focusLossThreshold,
              latestViolationAt: a.focusLossLogs[0]?.timestamp.toISOString() ?? null,
              eventBreakdown
            };
          })
          .filter((item) => (onlyExceededThreshold ? item.thresholdExceeded : true))
          .sort((a, b) => b.violationCount - a.violationCount)
          .slice(0, limit);

        const payload = {
          count: enriched.length,
          onlyExceededThreshold,
          alerts: enriched
        };

        if (response_format === 'json') {
          return toolSuccess(JSON.stringify(payload, null, 2), payload);
        }

        if (enriched.length === 0) {
          return toolSuccess('No proctoring focus-loss alerts match the filter.', payload);
        }

        const lines = [`# Proctoring Focus-Loss Alerts (${enriched.length})`, ''];
        for (const alert of enriched) {
          lines.push(
            `- **${alert.studentName}** (${alert.studentId || 'N/A'}) — *${alert.examTitle}* [${alert.status}]` +
              `\n  Violations: **${alert.violationCount}/${alert.threshold}** | Breakdown: ${JSON.stringify(alert.eventBreakdown)} | Attempt: \`${alert.attemptId}\``
          );
        }

        return toolSuccess(lines.join('\n'), payload);
      } catch (error) {
        return toolError(`Failed to fetch proctoring alerts: ${formatErrorMessage(error)}`);
      }
    }
  );

  server.registerTool(
    'exam_export_results_csv',
    {
      title: 'Export Exam Results as CSV',
      description:
        'Generate an RFC 4180 CSV report of all submitted attempts for a specific examination, including score, percentage, pass/fail status, and focus-loss incident counts.',
      inputSchema: ExportResultsCsvInputSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false
      }
    },
    async ({ examId }) => {
      try {
        const exam = await prisma.exam.findUnique({ where: { id: examId } });
        if (!exam) {
          return toolError(`Examination "${examId}" not found.`);
        }

        const attempts = await prisma.examAttempt.findMany({
          where: { examId, status: 'SUBMITTED' },
          include: {
            student: {
              select: { studentId: true, name: true, email: true, department: true }
            },
            _count: { select: { focusLossLogs: true } }
          },
          orderBy: { score: 'desc' }
        });

        const headers = [
          'Student ID',
          'Student Name',
          'Email',
          'Department',
          'Score',
          'Total Marks',
          'Percentage (%)',
          'Status',
          'Answered Count',
          'Unanswered Count',
          'Focus Loss Incidents',
          'Start Time',
          'Submitted At'
        ];

        const rows = attempts.map((a) =>
          [
            a.student.studentId || '',
            a.student.name,
            a.student.email,
            a.student.department || '',
            a.score,
            exam.totalMarks,
            a.percentage.toFixed(2),
            a.passed ? 'PASSED' : 'FAILED',
            a.totalAnswered,
            a.totalUnanswered,
            a._count.focusLossLogs,
            a.startTime.toISOString(),
            a.submittedAt ? a.submittedAt.toISOString() : ''
          ]
            .map(escapeCsvCell)
            .join(',')
        );

        const csv = [headers.map(escapeCsvCell).join(','), ...rows].join('\n');

        return toolSuccess(csv, {
          examId: exam.id,
          examTitle: exam.title,
          submittedCount: attempts.length,
          csv
        });
      } catch (error) {
        return toolError(`Failed to export CSV: ${formatErrorMessage(error)}`);
      }
    }
  );
}
