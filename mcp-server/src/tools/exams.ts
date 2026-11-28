import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { prisma } from '../config/db.js';
import {
  AddQuestionsInputSchema,
  CreateExamInputSchema,
  DeleteExamInputSchema,
  DuplicateExamInputSchema,
  GetExamDetailsInputSchema,
  ListExamsInputSchema,
  SetPublishStatusInputSchema
} from '../schemas/index.js';
import {
  createQuestionsInTx,
  validateExamPublishReadiness,
  validateQuestionsList
} from '../services/examValidation.js';
import {
  formatDateIso,
  formatErrorMessage,
  toolError,
  toolSuccess
} from '../utils/formatters.js';

export function registerExamTools(server: McpServer): void {
  server.registerTool(
    'exam_list_exams',
    {
      title: 'List Examinations',
      description:
        'List examinations with optional published status, subject, or keyword filters and pagination. Returns metadata, configuration flags, question counts, and attempt counts.',
      inputSchema: ListExamsInputSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false
      }
    },
    async ({ publishedOnly, subject, search, limit, offset, response_format }) => {
      try {
        const where = {
          ...(publishedOnly !== undefined ? { isPublished: publishedOnly } : {}),
          ...(subject ? { subject: { contains: subject } } : {}),
          ...(search
            ? {
                OR: [
                  { title: { contains: search } },
                  { subject: { contains: search } },
                  { description: { contains: search } }
                ]
              }
            : {})
        };

        const [total, exams] = await Promise.all([
          prisma.exam.count({ where }),
          prisma.exam.findMany({
            where,
            orderBy: { createdAt: 'desc' },
            skip: offset,
            take: limit,
            include: {
              _count: {
                select: { questions: true, attempts: true }
              }
            }
          })
        ]);

        const items = exams.map((ex) => ({
          id: ex.id,
          title: ex.title,
          subject: ex.subject,
          isPublished: ex.isPublished,
          durationMinutes: ex.durationMinutes,
          totalMarks: ex.totalMarks,
          passingMarks: ex.passingMarks,
          focusLossThreshold: ex.focusLossThreshold,
          questionCount: ex._count.questions,
          attemptCount: ex._count.attempts,
          startDate: formatDateIso(ex.startDate),
          endDate: formatDateIso(ex.endDate),
          createdAt: ex.createdAt.toISOString()
        }));

        const payload = {
          total,
          count: items.length,
          offset,
          has_more: total > offset + items.length,
          ...(total > offset + items.length ? { next_offset: offset + items.length } : {}),
          exams: items
        };

        if (response_format === 'json') {
          return toolSuccess(JSON.stringify(payload, null, 2), payload);
        }

        if (items.length === 0) {
          return toolSuccess('No examinations found matching the given criteria.', payload);
        }

        const lines = [`# Examinations (${items.length} of ${total})`, ''];
        for (const ex of items) {
          lines.push(
            `- **${ex.title}** [${ex.isPublished ? 'PUBLISHED' : 'DRAFT'}] (\`${ex.id}\`)` +
              `\n  Subject: ${ex.subject} | Duration: ${ex.durationMinutes}m | Marks: ${ex.passingMarks}/${ex.totalMarks} | ` +
              `Questions: ${ex.questionCount} | Attempts: ${ex.attemptCount} | Focus-loss limit: ${ex.focusLossThreshold}`
          );
        }

        return toolSuccess(lines.join('\n'), payload);
      } catch (error) {
        return toolError(`Failed to list examinations: ${formatErrorMessage(error)}`);
      }
    }
  );

  server.registerTool(
    'exam_get_exam_details',
    {
      title: 'Get Examination Details and Questions',
      description:
        'Retrieve full details for a single examination by ID, including settings, schedule, and ordered questions with options. Set includeAnswerKey=false to redact isCorrect flags and explanations.',
      inputSchema: GetExamDetailsInputSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false
      }
    },
    async ({ examId, includeAnswerKey, response_format }) => {
      try {
        const exam = await prisma.exam.findUnique({
          where: { id: examId },
          include: {
            questions: {
              orderBy: { orderIndex: 'asc' },
              include: {
                options: { orderBy: { orderIndex: 'asc' } }
              }
            },
            _count: { select: { attempts: true } }
          }
        });

        if (!exam) {
          return toolError(
            `Examination "${examId}" not found.`,
            'Use exam_list_exams to find valid examination IDs.'
          );
        }

        const formattedQuestions = exam.questions.map((q) => ({
          id: q.id,
          orderIndex: q.orderIndex,
          type: q.type,
          text: q.text,
          marks: q.marks,
          isRequired: q.isRequired,
          imageUrl: q.imageUrl,
          ...(includeAnswerKey ? { explanation: q.explanation } : {}),
          options: q.options.map((o) => ({
            id: o.id,
            orderIndex: o.orderIndex,
            text: o.text,
            ...(includeAnswerKey ? { isCorrect: o.isCorrect } : {})
          }))
        }));

        const payload = {
          id: exam.id,
          title: exam.title,
          subject: exam.subject,
          description: exam.description,
          instructions: exam.instructions,
          isPublished: exam.isPublished,
          durationMinutes: exam.durationMinutes,
          totalMarks: exam.totalMarks,
          passingMarks: exam.passingMarks,
          randomizeQuestions: exam.randomizeQuestions,
          randomizeOptions: exam.randomizeOptions,
          allowReview: exam.allowReview,
          autoSubmit: exam.autoSubmit,
          focusLossThreshold: exam.focusLossThreshold,
          startDate: formatDateIso(exam.startDate),
          endDate: formatDateIso(exam.endDate),
          attemptCount: exam._count.attempts,
          questions: formattedQuestions
        };

        if (response_format === 'json') {
          return toolSuccess(JSON.stringify(payload, null, 2), payload);
        }

        const lines = [
          `# ${exam.title} [${exam.isPublished ? 'PUBLISHED' : 'DRAFT'}]`,
          `**ID**: \`${exam.id}\` | **Subject**: ${exam.subject}`,
          `**Duration**: ${exam.durationMinutes} min | **Marks**: ${exam.totalMarks} (Pass: ${exam.passingMarks}) | **Attempts**: ${exam._count.attempts}`,
          `**Proctoring**: Focus-loss threshold = ${exam.focusLossThreshold} | Auto-submit = ${exam.autoSubmit} | Review = ${exam.allowReview}`,
          ''
        ];

        if (exam.description) {
          lines.push(`**Description**: ${exam.description}`, '');
        }
        if (exam.instructions) {
          lines.push(`**Instructions**:\n${exam.instructions}`, '');
        }

        lines.push(`## Questions (${formattedQuestions.length})`);
        for (const q of formattedQuestions) {
          lines.push(
            `\n### Q${q.orderIndex + 1} [${q.type}] (${q.marks} marks)`,
            q.text
          );
          for (const opt of q.options) {
            const mark = includeAnswerKey && 'isCorrect' in opt && opt.isCorrect ? ' ✅' : '';
            lines.push(`- ${opt.text}${mark}`);
          }
          if (includeAnswerKey && q.explanation) {
            lines.push(`*Explanation*: ${q.explanation}`);
          }
        }

        return toolSuccess(lines.join('\n'), payload);
      } catch (error) {
        return toolError(`Failed to fetch examination details: ${formatErrorMessage(error)}`);
      }
    }
  );

  server.registerTool(
    'exam_create_exam',
    {
      title: 'Create Examination',
      description:
        'Create a new examination (optionally with initial questions across all 7 question types: MCQ, MULTIPLE_SELECT, TRUE_FALSE, FILL_BLANK, NUMERICAL, SHORT_ANSWER, LONG_ANSWER). Creates as draft by default unless publishImmediately=true.',
      inputSchema: CreateExamInputSchema,
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: false
      }
    },
    async (input) => {
      try {
        const qErrors = validateQuestionsList(input.questions);
        if (qErrors.length > 0) {
          return toolError(
            `Question validation failed:\n- ${qErrors.join('\n- ')}`,
            'Fix the question options/answer keys according to the 7 supported question types and retry.'
          );
        }

        const questionSum = input.questions.reduce((sum, q) => sum + q.marks, 0);
        const computedTotalMarks =
          input.totalMarks ?? (questionSum > 0 ? questionSum : 100);
        const computedPassingMarks =
          input.passingMarks ?? Math.round(computedTotalMarks * 0.4);

        if (computedPassingMarks > computedTotalMarks) {
          return toolError(
            `passingMarks (${computedPassingMarks}) cannot exceed totalMarks (${computedTotalMarks}).`
          );
        }

        if (input.publishImmediately) {
          const readinessError = validateExamPublishReadiness({
            durationMinutes: input.durationMinutes,
            questions: input.questions
          });
          if (readinessError) {
            return toolError(readinessError);
          }
        }

        const created = await prisma.$transaction(async (tx) => {
          const exam = await tx.exam.create({
            data: {
              title: input.title,
              subject: input.subject,
              description: input.description ?? null,
              instructions: input.instructions ?? null,
              durationMinutes: input.durationMinutes,
              totalMarks: computedTotalMarks,
              passingMarks: computedPassingMarks,
              startDate: input.startDate ? new Date(input.startDate) : null,
              endDate: input.endDate ? new Date(input.endDate) : null,
              randomizeQuestions: input.randomizeQuestions,
              randomizeOptions: input.randomizeOptions,
              allowReview: input.allowReview,
              autoSubmit: input.autoSubmit,
              focusLossThreshold: input.focusLossThreshold,
              isPublished: input.publishImmediately
            }
          });

          if (input.questions.length > 0) {
            await createQuestionsInTx(tx, exam.id, input.questions, 0);
          }

          return tx.exam.findUniqueOrThrow({
            where: { id: exam.id },
            include: {
              questions: {
                orderBy: { orderIndex: 'asc' },
                include: { options: { orderBy: { orderIndex: 'asc' } } }
              }
            }
          });
        });

        const payload = {
          examId: created.id,
          title: created.title,
          subject: created.subject,
          isPublished: created.isPublished,
          totalMarks: created.totalMarks,
          passingMarks: created.passingMarks,
          questionCount: created.questions.length
        };

        return toolSuccess(
          `Created examination **${created.title}** (\`${created.id}\`) as **${created.isPublished ? 'PUBLISHED' : 'DRAFT'}** with ${created.questions.length} question(s) and ${created.totalMarks} total marks.`,
          payload
        );
      } catch (error) {
        return toolError(`Failed to create examination: ${formatErrorMessage(error)}`);
      }
    }
  );

  server.registerTool(
    'exam_add_questions',
    {
      title: 'Append Questions to Examination',
      description:
        'Append one or more validated questions to an existing examination without removing existing questions. Automatically sets orderIndex and optionally recalculates totalMarks.',
      inputSchema: AddQuestionsInputSchema,
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: false
      }
    },
    async ({ examId, questions, recalculateTotalMarks }) => {
      try {
        const qErrors = validateQuestionsList(questions);
        if (qErrors.length > 0) {
          return toolError(
            `Question validation failed:\n- ${qErrors.join('\n- ')}`,
            'Check question types and ensure objective questions have valid isCorrect options.'
          );
        }

        const existingExam = await prisma.exam.findUnique({
          where: { id: examId },
          include: {
            questions: {
              select: { orderIndex: true, marks: true },
              orderBy: { orderIndex: 'desc' }
            }
          }
        });

        if (!existingExam) {
          return toolError(
            `Examination "${examId}" not found.`,
            'Call exam_list_exams to find valid exam IDs.'
          );
        }

        const nextOrderIndex =
          existingExam.questions.length > 0
            ? existingExam.questions[0].orderIndex + 1
            : 0;
        const existingMarks = existingExam.questions.reduce((s, q) => s + q.marks, 0);
        const addedMarks = questions.reduce((s, q) => s + q.marks, 0);
        const newTotalMarks = recalculateTotalMarks
          ? existingMarks + addedMarks
          : existingExam.totalMarks;

        await prisma.$transaction(async (tx) => {
          await createQuestionsInTx(tx, examId, questions, nextOrderIndex);
          if (recalculateTotalMarks) {
            await tx.exam.update({
              where: { id: examId },
              data: { totalMarks: newTotalMarks }
            });
          }
        });

        const payload = {
          examId,
          addedQuestionsCount: questions.length,
          totalQuestionsCount: existingExam.questions.length + questions.length,
          totalMarks: newTotalMarks
        };

        return toolSuccess(
          `Appended ${questions.length} question(s) to **${existingExam.title}** (\`${examId}\`). ` +
            `Total questions: ${payload.totalQuestionsCount}, Total marks: ${newTotalMarks}.`,
          payload
        );
      } catch (error) {
        return toolError(`Failed to add questions: ${formatErrorMessage(error)}`);
      }
    }
  );

  server.registerTool(
    'exam_set_publish_status',
    {
      title: 'Publish or Unpublish Examination',
      description:
        'Set an examination to published or draft. Publishing enforces readiness validation (at least 1 question, durationMinutes > 0, valid answer keys for objective questions).',
      inputSchema: SetPublishStatusInputSchema,
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false
      }
    },
    async ({ examId, isPublished }) => {
      try {
        const exam = await prisma.exam.findUnique({
          where: { id: examId },
          include: {
            questions: {
              include: { options: true }
            }
          }
        });

        if (!exam) {
          return toolError(
            `Examination "${examId}" not found.`,
            'Call exam_list_exams to locate the target examination.'
          );
        }

        if (isPublished) {
          const readinessError = validateExamPublishReadiness(exam);
          if (readinessError) {
            return toolError(readinessError);
          }
        }

        const updated = await prisma.exam.update({
          where: { id: examId },
          data: { isPublished }
        });

        const payload = {
          examId: updated.id,
          title: updated.title,
          isPublished: updated.isPublished
        };

        return toolSuccess(
          `Examination **${updated.title}** (\`${updated.id}\`) is now **${updated.isPublished ? 'PUBLISHED' : 'DRAFT'}**.`,
          payload
        );
      } catch (error) {
        return toolError(`Failed to update publish status: ${formatErrorMessage(error)}`);
      }
    }
  );

  server.registerTool(
    'exam_duplicate_exam',
    {
      title: 'Duplicate Examination',
      description:
        'Clone an existing examination along with all its questions and options into a new unpublished draft.',
      inputSchema: DuplicateExamInputSchema,
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: false
      }
    },
    async ({ examId, newTitle }) => {
      try {
        const source = await prisma.exam.findUnique({
          where: { id: examId },
          include: {
            questions: {
              orderBy: { orderIndex: 'asc' },
              include: { options: { orderBy: { orderIndex: 'asc' } } }
            }
          }
        });

        if (!source) {
          return toolError(`Source examination "${examId}" not found.`);
        }

        const cloned = await prisma.$transaction(async (tx) => {
          const newExam = await tx.exam.create({
            data: {
              title: newTitle || `${source.title} (Copy)`,
              subject: source.subject,
              description: source.description,
              instructions: source.instructions,
              durationMinutes: source.durationMinutes,
              totalMarks: source.totalMarks,
              passingMarks: source.passingMarks,
              startDate: source.startDate,
              endDate: source.endDate,
              randomizeQuestions: source.randomizeQuestions,
              randomizeOptions: source.randomizeOptions,
              allowReview: source.allowReview,
              autoSubmit: source.autoSubmit,
              focusLossThreshold: source.focusLossThreshold,
              isPublished: false
            }
          });

          for (const q of source.questions) {
            const createdQ = await tx.question.create({
              data: {
                examId: newExam.id,
                text: q.text,
                type: q.type,
                orderIndex: q.orderIndex,
                marks: q.marks,
                isRequired: q.isRequired,
                imageUrl: q.imageUrl,
                explanation: q.explanation
              }
            });

            for (const opt of q.options) {
              await tx.option.create({
                data: {
                  questionId: createdQ.id,
                  text: opt.text,
                  isCorrect: opt.isCorrect,
                  orderIndex: opt.orderIndex
                }
              });
            }
          }

          return newExam;
        });

        const payload = {
          sourceExamId: source.id,
          newExamId: cloned.id,
          title: cloned.title,
          questionCount: source.questions.length,
          isPublished: cloned.isPublished
        };

        return toolSuccess(
          `Duplicated **${source.title}** into draft **${cloned.title}** (\`${cloned.id}\`) with ${source.questions.length} question(s).`,
          payload
        );
      } catch (error) {
        return toolError(`Failed to duplicate examination: ${formatErrorMessage(error)}`);
      }
    }
  );

  server.registerTool(
    'exam_delete_exam',
    {
      title: 'Delete Examination',
      description:
        'Permanently delete an examination and cascade-delete all its questions, options, attempts, answers, and proctoring logs. Requires confirm: true.',
      inputSchema: DeleteExamInputSchema,
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
        openWorldHint: false
      }
    },
    async ({ examId, confirm }) => {
      try {
        if (!confirm) {
          return toolError(
            'Deletion aborted because confirm was false.',
            'Re-run with confirm: true only after verifying the examId and user intent.'
          );
        }

        const existing = await prisma.exam.findUnique({
          where: { id: examId },
          select: { id: true, title: true }
        });

        if (!existing) {
          return toolError(`Examination "${examId}" not found.`);
        }

        await prisma.exam.delete({ where: { id: examId } });

        return toolSuccess(`Deleted examination **${existing.title}** (\`${existing.id}\`).`, {
          deletedExamId: existing.id,
          title: existing.title
        });
      } catch (error) {
        return toolError(`Failed to delete examination: ${formatErrorMessage(error)}`);
      }
    }
  );
}
