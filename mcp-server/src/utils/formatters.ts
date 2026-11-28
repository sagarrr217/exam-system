import { CHARACTER_LIMIT } from '../constants.js';

export type ResponseFormat = 'markdown' | 'json';

export function truncateOutput(text: string, limit: number = CHARACTER_LIMIT): string {
  if (text.length <= limit) {
    return text;
  }
  const notice = `\n\n...[Output truncated at ${limit} characters. Use pagination (limit/offset) or narrower filters to view remaining data.]`;
  return text.slice(0, Math.max(0, limit - notice.length)) + notice;
}

export function toolSuccess(text: string, structuredContent?: Record<string, unknown>) {
  return {
    content: [{ type: 'text' as const, text: truncateOutput(text) }],
    ...(structuredContent ? { structuredContent } : {})
  };
}

export function toolError(message: string, hint?: string) {
  const fullText = hint ? `Error: ${message}\n\nNext step: ${hint}` : `Error: ${message}`;
  return {
    content: [{ type: 'text' as const, text: fullText }],
    isError: true
  };
}

export function formatErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}

/**
 * RFC 4180 compliant CSV cell escaping.
 */
export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) {
    return '';
  }
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function formatDateIso(date: Date | string | null | undefined): string {
  if (!date) return 'N/A';
  const d = typeof date === 'string' ? new Date(date) : date;
  return Number.isNaN(d.getTime()) ? 'N/A' : d.toISOString();
}
