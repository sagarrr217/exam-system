import { McpServer, ResourceTemplate } from '@modelcontextprotocol/sdk/server/mcp.js';
import { prisma } from '../config/db.js';
import { QUESTION_TYPE_SPECIFICATION } from '../constants.js';

export function registerResources(server: McpServer): void {
  server.registerResource(
    'question-types-spec',
    'exam://schema/question-types',
    {
      title: 'Examination Question Types & Grading Specification',
      description:
        'Canonical specification of all 7 supported question types, Prisma storage rules, and automated grading rules.',
      mimeType: 'application/json'
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: 'application/json',
          text: JSON.stringify(QUESTION_TYPE_SPECIFICATION, null, 2)
        }
      ]
    })
  );

  server.registerResource(
    'dashboard-summary',
    'exam://dashboard/summary',
    {
      title: 'Live Examination System Summary',
      description: 'Real-time counts of exams, students, and submitted attempts.',
      mimeType: 'application/json'
    },
    async (uri) => {
      const [totalExams, publishedExams, totalStudents, submittedAttempts, pendingGrading] =
        await Promise.all([
          prisma.exam.count(),
          prisma.exam.count({ where: { isPublished: true } }),
          prisma.user.count({ where: { role: 'STUDENT' } }),
          prisma.examAttempt.count({ where: { status: 'SUBMITTED' } }),
          prisma.studentAnswer.count({
            where: { isCorrect: null, attempt: { status: 'SUBMITTED' } }
          })
        ]);

      return {
        contents: [
          {
            uri: uri.href,
            mimeType: 'application/json',
            text: JSON.stringify(
              {
                generatedAt: new Date().toISOString(),
                totalExams,
                publishedExams,
                draftExams: totalExams - publishedExams,
                totalStudents,
                submittedAttempts,
                pendingDescriptiveGrading: pendingGrading
              },
              null,
              2
            )
          }
        ]
      };
    }
  );

  server.registerResource(
    'exam-detail',
    new ResourceTemplate('exam://exams/{examId}', {
      list: async () => {
        const exams = await prisma.exam.findMany({
          orderBy: { createdAt: 'desc' },
          select: { id: true, title: true, subject: true, isPublished: true }
        });
        return {
          resources: exams.map((ex) => ({
            uri: `exam://exams/${ex.id}`,
            name: ex.title,
            description: `${ex.subject} (${ex.isPublished ? 'Published' : 'Draft'})`,
            mimeType: 'application/json'
          }))
        };
      },
      complete: {
        examId: async (value) => {
          const exams = await prisma.exam.findMany({
            where: value ? { id: { contains: value } } : undefined,
            take: 20,
            select: { id: true }
          });
          return exams.map((e) => e.id);
        }
      }
    }),
    {
      title: 'Examination Definition',
      description: 'Read-only examination configuration and question structure by examId.',
      mimeType: 'application/json'
    },
    async (uri, variables) => {
      const rawId = variables.examId;
      const examId = Array.isArray(rawId) ? rawId[0] : String(rawId ?? '');
      const exam = await prisma.exam.findUnique({
        where: { id: examId },
        include: {
          questions: {
            orderBy: { orderIndex: 'asc' },
            include: { options: { orderBy: { orderIndex: 'asc' } } }
          }
        }
      });

      if (!exam) {
        throw new Error(`Examination not found for URI: ${uri.href}`);
      }

      return {
        contents: [
          {
            uri: uri.href,
            mimeType: 'application/json',
            text: JSON.stringify(exam, null, 2)
          }
        ]
      };
    }
  );
}
