import { z } from 'zod';
import {
  ATTEMPT_STATUSES,
  DEFAULT_PAGE_LIMIT,
  MAX_PAGE_LIMIT,
  QUESTION_TYPES
} from '../constants.js';

export const ResponseFormatSchema = z
  .enum(['markdown', 'json'])
  .default('markdown')
  .describe("Output format: 'markdown' for human-readable report or 'json' for structured data.");

export const DashboardOverviewInputSchema = z
  .object({
    recentLimit: z
      .number()
      .int()
      .min(1)
      .max(25)
      .default(5)
      .describe('Number of recent submitted attempts to include (1-25, default: 5).'),
    response_format: ResponseFormatSchema
  })
  .strict();

export const ListStudentsInputSchema = z
  .object({
    search: z
      .string()
      .max(150)
      .optional()
      .describe('Filter by student name, email, studentId (e.g. STU-2026-001), or department.'),
    department: z
      .string()
      .max(100)
      .optional()
      .describe('Filter by exact or partial department name.'),
    limit: z
      .number()
      .int()
      .min(1)
      .max(MAX_PAGE_LIMIT)
      .default(DEFAULT_PAGE_LIMIT)
      .describe('Maximum number of students to return (1-100).'),
    offset: z
      .number()
      .int()
      .min(0)
      .default(0)
      .describe('Pagination offset.'),
    response_format: ResponseFormatSchema
  })
  .strict();

export const ListExamsInputSchema = z
  .object({
    publishedOnly: z
      .boolean()
      .optional()
      .describe('If true, return only published exams; if false, only drafts; omit for all.'),
    subject: z
      .string()
      .max(120)
      .optional()
      .describe('Filter exams by subject (case-insensitive substring match).'),
    search: z
      .string()
      .max(150)
      .optional()
      .describe('Search exams by title, subject, or description.'),
    limit: z
      .number()
      .int()
      .min(1)
      .max(MAX_PAGE_LIMIT)
      .default(DEFAULT_PAGE_LIMIT)
      .describe('Maximum exams to return (1-100).'),
    offset: z
      .number()
      .int()
      .min(0)
      .default(0)
      .describe('Pagination offset.'),
    response_format: ResponseFormatSchema
  })
  .strict();

export const GetExamDetailsInputSchema = z
  .object({
    examId: z.string().min(1).describe('UUID of the examination.'),
    includeAnswerKey: z
      .boolean()
      .default(true)
      .describe('Whether to include isCorrect flags and instructor explanations (default: true).'),
    response_format: ResponseFormatSchema
  })
  .strict();

export const QuestionOptionInputSchema = z
  .object({
    text: z.string().min(1, 'Option text cannot be empty.').describe('Option text or accepted answer.'),
    isCorrect: z.boolean().default(false).describe('Whether this option is a correct answer.')
  })
  .strict();

export const QuestionInputSchema = z
  .object({
    text: z.string().min(1, 'Question text cannot be empty.').describe('Question prompt/statement.'),
    type: z
      .enum(QUESTION_TYPES)
      .default('MCQ')
      .describe(
        'Question type: MCQ, MULTIPLE_SELECT, TRUE_FALSE, FILL_BLANK, NUMERICAL, SHORT_ANSWER, or LONG_ANSWER.'
      ),
    marks: z.number().int().min(1).max(100).default(5).describe('Marks awarded for this question.'),
    isRequired: z.boolean().default(true).describe('Whether answering this question is mandatory.'),
    imageUrl: z.string().url().optional().nullable().describe('Optional diagram/image URL.'),
    explanation: z
      .string()
      .optional()
      .nullable()
      .describe('Optional instructor explanation shown after review.'),
    options: z
      .array(QuestionOptionInputSchema)
      .default([])
      .describe(
        'Answer options/accepted values. Required for MCQ, MULTIPLE_SELECT, TRUE_FALSE, FILL_BLANK, NUMERICAL; optional keyword rubric for SHORT_ANSWER/LONG_ANSWER.'
      )
  })
  .strict();

export const CreateExamInputSchema = z
  .object({
    title: z.string().min(2).max(200).describe('Exam title (e.g., "CS401: Algorithms Mid-Term").'),
    subject: z.string().min(2).max(120).describe('Academic subject (e.g., "Computer Science").'),
    description: z.string().max(2000).optional().describe('Overview of topics covered.'),
    instructions: z.string().max(4000).optional().describe('Rules shown to students before starting.'),
    durationMinutes: z.number().int().min(1).max(600).default(60).describe('Time limit in minutes.'),
    totalMarks: z
      .number()
      .int()
      .min(1)
      .optional()
      .describe('Total marks. If omitted and questions are provided, defaults to sum of question marks (or 100).'),
    passingMarks: z.number().int().min(0).optional().describe('Minimum marks to pass (default: 40% of totalMarks).'),
    startDate: z.string().datetime().optional().describe('Optional ISO-8601 availability start timestamp.'),
    endDate: z.string().datetime().optional().describe('Optional ISO-8601 availability end timestamp.'),
    randomizeQuestions: z.boolean().default(false).describe('Shuffle question order per attempt.'),
    randomizeOptions: z.boolean().default(false).describe('Shuffle option order.'),
    allowReview: z.boolean().default(true).describe('Allow students to review answers/explanations after submission.'),
    autoSubmit: z.boolean().default(true).describe('Automatically submit attempt when timer expires.'),
    focusLossThreshold: z
      .number()
      .int()
      .min(1)
      .max(50)
      .default(3)
      .describe('Proctoring threshold for tab/window focus-loss warnings.'),
    publishImmediately: z
      .boolean()
      .default(false)
      .describe('Set true to publish immediately (requires at least 1 valid question).'),
    questions: z.array(QuestionInputSchema).default([]).describe('Initial questions to include in the exam.')
  })
  .strict();

export const AddQuestionsInputSchema = z
  .object({
    examId: z.string().min(1).describe('Target examination UUID.'),
    questions: z
      .array(QuestionInputSchema)
      .min(1, 'At least one question is required.')
      .max(50)
      .describe('Questions to append to the examination.'),
    recalculateTotalMarks: z
      .boolean()
      .default(true)
      .describe('Recalculate Exam.totalMarks as the sum of all question marks (default: true).')
  })
  .strict();

export const SetPublishStatusInputSchema = z
  .object({
    examId: z.string().min(1).describe('Examination UUID.'),
    isPublished: z.boolean().describe('True to publish (validates exam readiness), false to unpublish to draft.')
  })
  .strict();

export const DuplicateExamInputSchema = z
  .object({
    examId: z.string().min(1).describe('Source examination UUID to clone.'),
    newTitle: z
      .string()
      .min(2)
      .max(200)
      .optional()
      .describe('Optional title for the cloned draft (defaults to "<original> (Copy)").')
  })
  .strict();

export const DeleteExamInputSchema = z
  .object({
    examId: z.string().min(1).describe('Examination UUID to permanently delete.'),
    confirm: z
      .boolean()
      .describe('Safety confirmation: must explicitly be true to permanently delete the exam and its attempts.')
  })
  .strict();

export const ListSubmissionsInputSchema = z
  .object({
    examId: z.string().optional().describe('Filter submissions to a specific examination UUID.'),
    studentId: z.string().optional().describe('Filter submissions by user UUID or institutional studentId.'),
    status: z
      .enum(ATTEMPT_STATUSES)
      .default('SUBMITTED')
      .describe('Filter by attempt status (SUBMITTED, IN_PROGRESS, or EXPIRED).'),
    flaggedOnly: z
      .boolean()
      .default(false)
      .describe('If true, return only attempts where focus-loss count >= exam.focusLossThreshold.'),
    limit: z
      .number()
      .int()
      .min(1)
      .max(MAX_PAGE_LIMIT)
      .default(DEFAULT_PAGE_LIMIT)
      .describe('Maximum results to return (1-100).'),
    offset: z.number().int().min(0).default(0).describe('Pagination offset.'),
    response_format: ResponseFormatSchema
  })
  .strict();

export const GetSubmissionAuditInputSchema = z
  .object({
    attemptId: z.string().min(1).describe('UUID of the ExamAttempt to audit.'),
    response_format: ResponseFormatSchema
  })
  .strict();

export const ListPendingGradingInputSchema = z
  .object({
    examId: z.string().optional().describe('Optional exam UUID filter.'),
    limit: z
      .number()
      .int()
      .min(1)
      .max(MAX_PAGE_LIMIT)
      .default(DEFAULT_PAGE_LIMIT)
      .describe('Maximum pending answers to return (1-100).'),
    offset: z.number().int().min(0).default(0).describe('Pagination offset.'),
    response_format: ResponseFormatSchema
  })
  .strict();

export const GradeDescriptiveAnswerInputSchema = z
  .object({
    studentAnswerId: z.string().min(1).describe('UUID of the StudentAnswer record to grade.'),
    marksAwarded: z
      .number()
      .min(0)
      .describe('Marks to award (must be between 0 and question.marks).'),
    isCorrect: z
      .boolean()
      .optional()
      .describe('Explicit correctness flag; if omitted, inferred as marksAwarded >= question.marks / 2.')
  })
  .strict();

export const GetProctoringAlertsInputSchema = z
  .object({
    examId: z.string().optional().describe('Optional exam UUID filter.'),
    onlyExceededThreshold: z
      .boolean()
      .default(true)
      .describe('If true, show only attempts reaching or exceeding exam.focusLossThreshold (default: true).'),
    limit: z
      .number()
      .int()
      .min(1)
      .max(MAX_PAGE_LIMIT)
      .default(DEFAULT_PAGE_LIMIT)
      .describe('Maximum flagged attempts to return (1-100).'),
    response_format: ResponseFormatSchema
  })
  .strict();

export const ExportResultsCsvInputSchema = z
  .object({
    examId: z.string().min(1).describe('Examination UUID to export submitted results for.')
  })
  .strict();

export type QuestionInput = z.infer<typeof QuestionInputSchema>;
