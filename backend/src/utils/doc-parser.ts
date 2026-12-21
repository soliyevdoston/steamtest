// eslint-disable-next-line @typescript-eslint/no-require-imports
const impl = require('./doc-parser.impl.js');

export const parseRawText: (text: string) => { questions: any[]; readingText: string | null } = impl.parseRawText;
export const parseDocxV2: (filePath: string, options?: { baseUrl?: string; uploadDir?: string; imageMode?: string }) => Promise<{ questions: any[]; readingText: string | null; warnings: string[] }> = impl.parseDocxV2;
