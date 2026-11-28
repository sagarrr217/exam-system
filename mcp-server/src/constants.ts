export const SERVER_NAME = 'exam-system-mcp-server';
export const SERVER_VERSION = '1.0.0';
export const CHARACTER_LIMIT = 25_000;
export const DEFAULT_PAGE_LIMIT = 20;
export const MAX_PAGE_LIMIT = 100;

export const QUESTION_TYPES = [
  'MCQ',
  'MULTIPLE_SELECT',
  'TRUE_FALSE',
  'FILL_BLANK',
  'NUMERICAL',
  'SHORT_ANSWER',
  'LONG_ANSWER'
] as const;

export type QuestionType = (typeof QUESTION_TYPES)[number];

export const ATTEMPT_STATUSES = ['IN_PROGRESS', 'SUBMITTED', 'EXPIRED'] as const;
export type AttemptStatus = (typeof ATTEMPT_STATUSES)[number];

export const QUESTION_TYPE_SPECIFICATION = {
  overview:
    'Dual-Interface Examination System supports 7 question formats across Prisma Question/Option/StudentAnswer models.',
  types: [
    {
      type: 'MCQ',
      label: 'Multiple Choice (Single)',
      optionsRequirement: 'At least 2 options; exactly 1 option should have isCorrect: true.',
      studentAnswerField: 'selectedOptionId',
      gradingRule: 'Full marks if selectedOptionId matches the Option with isCorrect: true.'
    },
    {
      type: 'MULTIPLE_SELECT',
      label: 'Multi-Select Checkboxes',
      optionsRequirement: 'At least 2 options; 1 or more options marked isCorrect: true.',
      studentAnswerField: 'textAnswer (JSON array of selected option IDs or comma-separated IDs)',
      gradingRule: 'Full marks on exact set equality with all isCorrect: true option IDs.'
    },
    {
      type: 'TRUE_FALSE',
      label: 'True / False',
      optionsRequirement: '2 options ("True" and "False"); 1 marked isCorrect: true.',
      studentAnswerField: 'selectedOptionId',
      gradingRule: 'Full marks if selectedOptionId matches the correct True/False option.'
    },
    {
      type: 'FILL_BLANK',
      label: 'Fill in the Blank',
      optionsRequirement: '1 or more options with isCorrect: true storing accepted exact answers.',
      studentAnswerField: 'textAnswer',
      gradingRule: 'Case-insensitive, whitespace-trimmed match against any accepted option text.'
    },
    {
      type: 'NUMERICAL',
      label: 'Numerical Solution',
      optionsRequirement: '1 option with isCorrect: true whose text parses as a valid number.',
      studentAnswerField: 'textAnswer',
      gradingRule: 'Numeric comparison within floating-point tolerance of ±0.001.'
    },
    {
      type: 'SHORT_ANSWER',
      label: 'Short Descriptive Answer',
      optionsRequirement:
        'Optional keyword options (isCorrect: true) for automated keyword scoring; if omitted, awaits instructor grading (isCorrect: null).',
      studentAnswerField: 'textAnswer',
      gradingRule: 'Keyword matching if keywords defined; otherwise manual instructor review.'
    },
    {
      type: 'LONG_ANSWER',
      label: 'Detailed Essay / 5-Marker',
      optionsRequirement:
        'Optional rubric/keyword options (isCorrect: true); typically left empty for manual instructor review (isCorrect: null).',
      studentAnswerField: 'textAnswer',
      gradingRule: 'Keyword matching if keywords defined; otherwise manual instructor review.'
    }
  ]
};
