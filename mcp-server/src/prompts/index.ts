import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

export function registerPrompts(server: McpServer): void {
  server.registerPrompt(
    'author_exam_from_topic',
    {
      title: 'Author Balanced Exam from Topic',
      description:
        'Design and persist a multi-format exam across MCQ, MULTIPLE_SELECT, TRUE_FALSE, FILL_BLANK, NUMERICAL, and SHORT_ANSWER types.',
      argsSchema: {
        subject: z.string().describe('Academic subject (e.g., Operating Systems)'),
        topic: z.string().describe('Specific syllabus topic (e.g., CPU Scheduling & Deadlocks)'),
        difficulty: z
          .enum(['easy', 'medium', 'hard'])
          .optional()
          .describe('Target difficulty level (default: medium)'),
        questionCount: z
          .string()
          .optional()
          .describe('Approximate number of questions to generate (e.g., "8")')
      }
    },
    async ({ subject, topic, difficulty = 'medium', questionCount = '6' }) => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text:
              `Create a ${difficulty}-difficulty examination for "${subject}" focusing on "${topic}" with roughly ${questionCount} questions.\n\n` +
              `Workflow:\n` +
              `1. Read the resource \`exam://schema/question-types\` so every question follows the exact Prisma option/grading rules.\n` +
              `2. Mix question formats (MCQ, MULTIPLE_SELECT, TRUE_FALSE, FILL_BLANK, NUMERICAL, SHORT_ANSWER) with clear explanations and balanced marks.\n` +
              `3. Call \`exam_create_exam\` as a draft (publishImmediately: false) and summarize the created exam ID and question breakdown.`
          }
        }
      ]
    })
  );

  server.registerPrompt(
    'audit_exam_integrity',
    {
      title: 'Audit Proctoring & Exam Integrity',
      description:
        'Review focus-loss proctoring violations and inspect flagged candidate submissions.',
      argsSchema: {
        examId: z
          .string()
          .optional()
          .describe('Optional exam UUID to scope the integrity audit')
      }
    },
    async ({ examId }) => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text:
              `Conduct a proctoring integrity audit${examId ? ` for exam \`${examId}\`` : ' across all exams'}.\n\n` +
              `Workflow:\n` +
              `1. Call \`exam_get_proctoring_alerts\` (onlyExceededThreshold: true).\n` +
              `2. For the highest-risk attempts, call \`exam_get_submission_audit\` to inspect the chronological focus-loss timeline alongside score and answered count.\n` +
              `3. Present an objective incident summary without making unverified accusations.`
          }
        }
      ]
    })
  );

  server.registerPrompt(
    'grade_descriptive_submissions',
    {
      title: 'Review & Grade Pending Descriptive Answers',
      description:
        'Inspect pending SHORT_ANSWER and LONG_ANSWER responses and assist the instructor with rubric-aligned grading.',
      argsSchema: {
        examId: z
          .string()
          .optional()
          .describe('Optional exam UUID to filter pending descriptive answers')
      }
    },
    async ({ examId }) => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text:
              `Help me review descriptive answers awaiting manual grading${examId ? ` for exam \`${examId}\`` : ''}.\n\n` +
              `Workflow:\n` +
              `1. Call \`exam_list_pending_grading\`${examId ? ` with examId="${examId}"` : ''}.\n` +
              `2. Evaluate each student response against the question prompt, max marks, and any reference explanation.\n` +
              `3. Propose marks and ask for confirmation before calling \`exam_grade_descriptive_answer\`.`
          }
        }
      ]
    })
  );
}
