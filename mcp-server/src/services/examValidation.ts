import type { Prisma } from '@prisma/client';
import type { QuestionInput } from '../schemas/index.js';

export interface ValidatableQuestion {
  text: string;
  type: string;
  options: { text: string; isCorrect: boolean }[];
}

/**
 * Validates question structure against the rules of the Dual-Interface Examination System.
 * Returns an array of actionable error messages (empty if valid).
 */
export function validateQuestionsList(questions: QuestionInput[] | ValidatableQuestion[]): string[] {
  const errors: string[] = [];

  questions.forEach((q, idx) => {
    const label = `Question ${idx + 1} ("${q.text.slice(0, 40)}${q.text.length > 40 ? '...' : ''}")`;
    const type = (q.type || 'MCQ').toUpperCase();
    const correctCount = q.options.filter((o) => o.isCorrect).length;

    switch (type) {
      case 'MCQ':
      case 'TRUE_FALSE': {
        if (q.options.length < 2) {
          errors.push(`${label} [${type}] must have at least 2 options.`);
        } else if (correctCount !== 1) {
          errors.push(
            `${label} [${type}] must have exactly 1 option marked isCorrect: true (found ${correctCount}).`
          );
        }
        break;
      }
      case 'MULTIPLE_SELECT': {
        if (q.options.length < 2) {
          errors.push(`${label} [MULTIPLE_SELECT] must have at least 2 options.`);
        } else if (correctCount < 1) {
          errors.push(`${label} [MULTIPLE_SELECT] must have at least 1 option marked isCorrect: true.`);
        }
        break;
      }
      case 'FILL_BLANK': {
        if (correctCount < 1) {
          errors.push(
            `${label} [FILL_BLANK] requires at least 1 option with isCorrect: true storing the accepted answer.`
          );
        }
        break;
      }
      case 'NUMERICAL': {
        const correctOpt = q.options.find((o) => o.isCorrect);
        if (!correctOpt) {
          errors.push(
            `${label} [NUMERICAL] requires 1 option with isCorrect: true storing the numeric target.`
          );
        } else if (Number.isNaN(parseFloat(correctOpt.text.trim()))) {
          errors.push(
            `${label} [NUMERICAL] target "${correctOpt.text}" must parse as a valid number.`
          );
        }
        break;
      }
      case 'SHORT_ANSWER':
      case 'LONG_ANSWER':
        // Keywords in options are optional; empty options leave answers for instructor grading.
        break;
      default:
        errors.push(`${label} has unsupported question type "${q.type}".`);
    }
  });

  return errors;
}

/**
 * Validates whether an existing exam with questions is ready for publication.
 */
export function validateExamPublishReadiness(exam: {
  durationMinutes: number;
  questions: ValidatableQuestion[];
}): string | null {
  if (exam.questions.length === 0) {
    return 'Cannot publish an examination with no questions. Add questions with exam_add_questions first.';
  }
  if (exam.durationMinutes <= 0) {
    return 'Exam durationMinutes must be greater than zero.';
  }
  const qErrors = validateQuestionsList(exam.questions);
  if (qErrors.length > 0) {
    return `Publish validation failed:\n- ${qErrors.join('\n- ')}`;
  }
  return null;
}

/**
 * Inserts ordered questions and their nested options inside an active Prisma transaction.
 */
export async function createQuestionsInTx(
  tx: Prisma.TransactionClient,
  examId: string,
  questions: QuestionInput[],
  startingOrderIndex: number = 0
): Promise<number> {
  for (let idx = 0; idx < questions.length; idx++) {
    const q = questions[idx];
    const createdQuestion = await tx.question.create({
      data: {
        examId,
        text: q.text,
        type: q.type,
        orderIndex: startingOrderIndex + idx,
        marks: q.marks,
        isRequired: q.isRequired,
        imageUrl: q.imageUrl ?? null,
        explanation: q.explanation ?? null
      }
    });

    for (let optIdx = 0; optIdx < q.options.length; optIdx++) {
      const opt = q.options[optIdx];
      await tx.option.create({
        data: {
          questionId: createdQuestion.id,
          text: opt.text,
          isCorrect: opt.isCorrect,
          orderIndex: optIdx
        }
      });
    }
  }

  return questions.length;
}

/**
 * Recomputes total score, percentage, and pass status for an ExamAttempt after manual grading.
 */
export async function recalculateAttemptScore(
  tx: Prisma.TransactionClient,
  attemptId: string
): Promise<{ score: number; totalPossibleMarks: number; percentage: number; passed: boolean }> {
  const attempt = await tx.examAttempt.findUniqueOrThrow({
    where: { id: attemptId },
    include: {
      exam: {
        include: {
          questions: { select: { marks: true } }
        }
      },
      answers: {
        select: { marksAwarded: true }
      }
    }
  });

  const score = attempt.answers.reduce((sum, ans) => sum + (ans.marksAwarded || 0), 0);
  const sumQuestionMarks = attempt.exam.questions.reduce((sum, q) => sum + q.marks, 0);
  const totalPossibleMarks = attempt.exam.totalMarks || sumQuestionMarks || 1;
  const percentage = Math.min(100, Math.max(0, (score / totalPossibleMarks) * 100));
  const passed = score >= attempt.exam.passingMarks;

  await tx.examAttempt.update({
    where: { id: attemptId },
    data: { score, percentage, passed }
  });

  return { score, totalPossibleMarks, percentage, passed };
}
