import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { prisma } from '../config/db.js';
import {
  DashboardOverviewInputSchema,
  ListStudentsInputSchema
} from '../schemas/index.js';
import {
  formatDateIso,
  formatErrorMessage,
  toolError,
  toolSuccess
} from '../utils/formatters.js';

export function registerAnalyticsTools(server: McpServer): void {
  server.registerTool(
    'exam_get_dashboard_overview',
    {
      title: 'Get Examination Dashboard Overview',
      description:
        'Retrieve executive KPIs for the Dual-Interface Examination System: exam counts (published/draft), student count, submitted/in-progress attempts, average percentage, pass rate, high-risk proctoring alerts, pending descriptive reviews, and recent submissions.',
      inputSchema: DashboardOverviewInputSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false
      }
    },
    async ({ recentLimit, response_format }) => {
      try {
        const [
          totalExams,
          publishedExams,
          totalStudents,
          totalSubmissions,
          inProgressAttempts,
          passedSubmissions,
          pendingDescriptiveCount,
          submittedScores,
          attemptsWithLogs,
          recentSubmissions
        ] = await Promise.all([
          prisma.exam.count(),
          prisma.exam.count({ where: { isPublished: true } }),
          prisma.user.count({ where: { role: 'STUDENT' } }),
          prisma.examAttempt.count({ where: { status: 'SUBMITTED' } }),
          prisma.examAttempt.count({ where: { status: 'IN_PROGRESS' } }),
          prisma.examAttempt.count({ where: { status: 'SUBMITTED', passed: true } }),
          prisma.studentAnswer.count({
            where: {
              isCorrect: null,
              attempt: { status: 'SUBMITTED' }
            }
          }),
          prisma.examAttempt.findMany({
            where: { status: 'SUBMITTED' },
            select: { percentage: true }
          }),
          prisma.examAttempt.findMany({
            select: {
              id: true,
              exam: { select: { focusLossThreshold: true } },
              _count: { select: { focusLossLogs: true } }
            }
          }),
          prisma.examAttempt.findMany({
            where: { status: 'SUBMITTED' },
            take: recentLimit,
            orderBy: { submittedAt: 'desc' },
            include: {
              student: { select: { name: true, email: true, studentId: true } },
              exam: { select: { title: true, subject: true, totalMarks: true } },
              _count: { select: { focusLossLogs: true } }
            }
          })
        ]);

        const averagePercentage =
          submittedScores.length > 0
            ? Number(
                (
                  submittedScores.reduce((acc, row) => acc + row.percentage, 0) /
                  submittedScores.length
                ).toFixed(1)
              )
            : 0;

        const passRate =
          totalSubmissions > 0
            ? Number(((passedSubmissions / totalSubmissions) * 100).toFixed(1))
            : 0;

        const highRiskAttemptsCount = attemptsWithLogs.filter(
          (a) => a._count.focusLossLogs >= a.exam.focusLossThreshold
        ).length;

        const payload = {
          stats: {
            totalExams,
            publishedExams,
            draftExams: totalExams - publishedExams,
            totalStudents,
            totalSubmissions,
            inProgressAttempts,
            passRate,
            averagePercentage,
            highRiskAttemptsCount,
            pendingDescriptiveCount
          },
          recentSubmissions: recentSubmissions.map((s) => ({
            attemptId: s.id,
            studentName: s.student.name,
            studentId: s.student.studentId,
            examTitle: s.exam.title,
            score: s.score,
            totalMarks: s.exam.totalMarks,
            percentage: Number(s.percentage.toFixed(1)),
            passed: s.passed,
            focusLossCount: s._count.focusLossLogs,
            submittedAt: formatDateIso(s.submittedAt)
          }))
        };

        if (response_format === 'json') {
          return toolSuccess(JSON.stringify(payload, null, 2), payload);
        }

        const lines: string[] = [
          '# Examination System Overview',
          '',
          `- **Exams**: ${totalExams} total (${publishedExams} published, ${totalExams - publishedExams} drafts)`,
          `- **Students**: ${totalStudents}`,
          `- **Submissions**: ${totalSubmissions} submitted, ${inProgressAttempts} in progress`,
          `- **Pass Rate**: ${passRate}% | **Average Score**: ${averagePercentage}%`,
          `- **High-Risk Proctoring Attempts**: ${highRiskAttemptsCount}`,
          `- **Pending Descriptive Grading**: ${pendingDescriptiveCount} answer(s)`,
          ''
        ];

        if (payload.recentSubmissions.length > 0) {
          lines.push('## Recent Submissions');
          for (const sub of payload.recentSubmissions) {
            lines.push(
              `- **${sub.studentName}** (${sub.studentId || 'N/A'}) — *${sub.examTitle}*: ` +
                `${sub.score}/${sub.totalMarks} (${sub.percentage}%, ${sub.passed ? 'PASSED' : 'FAILED'}, ` +
                `focus-loss: ${sub.focusLossCount}) [attempt: \`${sub.attemptId}\`]`
            );
          }
        } else {
          lines.push('No submitted attempts recorded yet.');
        }

        return toolSuccess(lines.join('\n'), payload);
      } catch (error) {
        return toolError(
          `Failed to retrieve dashboard overview: ${formatErrorMessage(error)}`,
          'Ensure the SQLite database exists and has been initialized (npm run seed in root).'
        );
      }
    }
  );

  server.registerTool(
    'exam_list_students',
    {
      title: 'List Students and Attempt Performance',
      description:
        'List registered students with optional search/department filters and pagination, including attempt counts, pass counts, and average percentage. Never exposes password hashes.',
      inputSchema: ListStudentsInputSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false
      }
    },
    async ({ search, department, limit, offset, response_format }) => {
      try {
        const where = {
          role: 'STUDENT' as const,
          ...(department ? { department: { contains: department } } : {}),
          ...(search
            ? {
                OR: [
                  { name: { contains: search } },
                  { email: { contains: search } },
                  { studentId: { contains: search } },
                  { department: { contains: search } }
                ]
              }
            : {})
        };

        const [total, students] = await Promise.all([
          prisma.user.count({ where }),
          prisma.user.findMany({
            where,
            orderBy: { name: 'asc' },
            skip: offset,
            take: limit,
            select: {
              id: true,
              name: true,
              email: true,
              studentId: true,
              department: true,
              createdAt: true,
              attempts: {
                select: {
                  id: true,
                  status: true,
                  score: true,
                  percentage: true,
                  passed: true
                }
              }
            }
          })
        ]);

        const formatted = students.map((st) => {
          const submitted = st.attempts.filter((a) => a.status === 'SUBMITTED');
          const avgPct =
            submitted.length > 0
              ? Number(
                  (
                    submitted.reduce((acc, a) => acc + a.percentage, 0) /
                    submitted.length
                  ).toFixed(1)
                )
              : null;

          return {
            id: st.id,
            name: st.name,
            email: st.email,
            studentId: st.studentId,
            department: st.department,
            createdAt: st.createdAt.toISOString(),
            totalAttempts: st.attempts.length,
            submittedCount: submitted.length,
            passedCount: submitted.filter((a) => a.passed).length,
            averagePercentage: avgPct
          };
        });

        const payload = {
          total,
          count: formatted.length,
          offset,
          has_more: total > offset + formatted.length,
          ...(total > offset + formatted.length
            ? { next_offset: offset + formatted.length }
            : {}),
          students: formatted
        };

        if (response_format === 'json') {
          return toolSuccess(JSON.stringify(payload, null, 2), payload);
        }

        if (formatted.length === 0) {
          return toolSuccess('No matching students found.', payload);
        }

        const lines = [
          `# Students (${formatted.length} of ${total})`,
          ''
        ];
        for (const st of formatted) {
          const avgLabel = st.averagePercentage !== null ? `${st.averagePercentage}% avg` : 'no submissions';
          lines.push(
            `- **${st.name}** (\`${st.studentId || st.id}\`) — ${st.email}` +
              `${st.department ? ` | ${st.department}` : ''} | ` +
              `${st.submittedCount} submitted (${st.passedCount} passed, ${avgLabel})`
          );
        }

        return toolSuccess(lines.join('\n'), payload);
      } catch (error) {
        return toolError(`Failed to list students: ${formatErrorMessage(error)}`);
      }
    }
  );
}
