import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AppGateway } from '../gateway/app.gateway';
import { generateId, normalizeTestLogin, normalizeQuestionLimit, parseBooleanFlag } from '../common/helpers';
import * as path from 'path';
import * as fs from 'fs';
import { spawn } from 'child_process';

@Injectable()
export class TestsService {
  constructor(private readonly prisma: PrismaService, private readonly gateway: AppGateway) {}

  private cleanupFile(filePath?: string) {
    if (filePath && fs.existsSync(filePath)) try { fs.unlinkSync(filePath); } catch {}
  }

  private isDocxFile(file: Express.Multer.File) {
    const name = (file.originalname || '').toLowerCase();
    return name.endsWith('.docx') || name.endsWith('.docm');
  }

  private isPdfFile(file: Express.Multer.File) {
    const name = (file.originalname || '').toLowerCase();
    return name.endsWith('.pdf');
  }

  private extractWithPyMuPDF(filePath: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const script = path.join(__dirname, '../utils/pdf-extract.py');
      const proc = spawn('python3', [script, filePath]);
      let out = '';
      let err = '';
      proc.stdout.on('data', (d) => { out += d.toString(); });
      proc.stderr.on('data', (d) => { err += d.toString(); });
      proc.on('close', (code) => {
        if (code === 0 && out.trim()) resolve(out);
        else reject(new Error(err || `exit code ${code}`));
      });
      proc.on('error', reject);
      setTimeout(() => { proc.kill(); reject(new Error('pdf-extract timeout')); }, 30000);
    });
  }

  private runPython(args: string[]): Promise<string> {
    return new Promise((resolve, reject) => {
      const proc = spawn('python3', args);
      let out = ''; let err = '';
      proc.stdout.on('data', (d) => { out += d.toString(); });
      proc.stderr.on('data', (d) => { err += d.toString(); });
      proc.on('close', (code) => { code === 0 ? resolve(out) : reject(new Error(err || `exit ${code}`)); });
      proc.on('error', reject);
      setTimeout(() => { proc.kill(); reject(new Error('python timeout')); }, 60000);
    });
  }

  private async pdfHasImages(filePath: string): Promise<boolean> {
    try {
      const script = path.join(__dirname, '../utils/pdf-render.py');
      const out = await this.runPython([script, 'has_images', filePath]);
      return JSON.parse(out.trim())?.has_images === true;
    } catch { return false; }
  }

  private sanitizeAiQuestions(questions: any[]): any[] {
    return questions.map((q, idx) => {
      const opts = Array.isArray(q.options) ? q.options : [];
      const correctCount = opts.filter((o: any) => o.isCorrect === true).length;

      // Agar 0 yoki 1 to'g'ri javob — hammasi yaxshi
      if (correctCount <= 1) return { ...q, id: q.id ?? idx + 1, options: opts };

      // Agar 2+ to'g'ri belgilangan — AI xato qilgan, hammasini false qilamiz
      console.warn(`[AI] Q${idx + 1}: ${correctCount} ta variant isCorrect:true — hammasini false qildik`);
      return {
        ...q,
        id: q.id ?? idx + 1,
        options: opts.map((o: any) => ({ ...o, isCorrect: false })),
      };
    });
  }

  private async extractPdfWithAI(filePath: string): Promise<{ questions: any[]; readingText: null }> {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new Error('ANTHROPIC_API_KEY topilmadi');

    const script = path.join(__dirname, '../utils/pdf-render.py');
    console.log('[AI] Rendering PDF pages...');
    const raw = await this.runPython([script, 'render', filePath]);
    const pages: string[] = JSON.parse(raw.trim());
    console.log(`[AI] ${pages.length} sahifa render qilindi`);

    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Anthropic = require('@anthropic-ai/sdk');
    const client = new Anthropic.default({ apiKey });

    const imageBlocks = pages.map((b64) => ({
      type: 'image',
      source: { type: 'base64', media_type: 'image/png', data: b64 },
    }));

    const prompt = `Bu test savollari bilan PDF. BARCHA savollarni topib JSON formatda qaytarginchi.

MUHIM QOIDALAR:
1. Har bir savol uchun: id (tartib raqam, 1 dan boshlangan), text, options massivi
2. options ichida: letter (A/B/C/D...), text, isCorrect (true yoki false)
3. isCorrect FAQAT BITTA variantda true bo'lishi MUMKIN — to'g'ri javob aniq belgilangan bo'lsa (yulduzcha *, qalin yozuv, rang, belgi)
4. Agar to'g'ri javob ANIQ belgilanmagan bo'lsa — BARCHA variantlarni isCorrect: false qil
5. HECH QACHON bir savolda ikki yoki undan ko'p variantni true qilma
6. Ko'p sahifalarda davom etgan savollarni ham to'liq yig'ib ol
7. Faqat JSON qaytargin — boshqa matn yozma

FORMAT:
{"questions":[{"id":1,"text":"Savol matni?","options":[{"letter":"A","text":"Variant A","isCorrect":false},{"letter":"B","text":"Variant B","isCorrect":true},{"letter":"C","text":"Variant C","isCorrect":false},{"letter":"D","text":"Variant D","isCorrect":false}]}]}`;

    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 16000,
      messages: [{ role: 'user', content: [...imageBlocks, { type: 'text', text: prompt }] }],
    });

    const text = (response.content[0] as any).text as string;
    // JSON ni izlash — markdown code block ichida ham bo'lishi mumkin
    const jsonMatch = text.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/) ||
                      text.match(/(\{[\s\S]*"questions"[\s\S]*\})/);
    if (!jsonMatch) throw new Error('AI JSON qaytarmadi');
    const parsed = JSON.parse(jsonMatch[1] || jsonMatch[0]);
    const rawQuestions = parsed.questions || [];
    const sanitized = this.sanitizeAiQuestions(rawQuestions);
    console.log(`[AI] ${sanitized.length} ta savol topildi (${sanitized.filter((q: any) => q.options?.some((o: any) => o.isCorrect)).length} ta javobli)`);
    return { questions: sanitized, readingText: null };
  }

  private async extractPdfText(filePath: string): Promise<string> {
    // PyMuPDF — layout-aware, ko'p ustunli PDF larni to'g'ri o'qiydi
    try {
      const text = await this.extractWithPyMuPDF(filePath);
      if (text.trim()) {
        console.log('[PDF] PyMuPDF extracted, first 3000 chars:\n', text.slice(0, 3000));
        return text;
      }
    } catch (e: any) {
      console.warn('[PDF] PyMuPDF failed:', e.message);
    }
    // Fallback: pdf-parse
    console.log('[PDF] Falling back to pdf-parse');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const pdfParse = require('pdf-parse');
    const buffer = fs.readFileSync(filePath);
    const data = await pdfParse(buffer);
    console.log('[PDF] pdf-parse extracted, first 500 chars:\n', (data.text || '').slice(0, 500));
    return data.text || '';
  }

  private buildBaseUrl(req: any): string {
    const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'http').split(',')[0].trim();
    const host = String(req.headers['x-forwarded-host'] || req.get?.('host') || '').split(',')[0].trim();
    return host ? `${proto}://${host}` : '';
  }

  async ensureTestLoginAvailable(login: string, excludeTestId?: string) {
    const normalized = normalizeTestLogin(login);
    if (!normalized) return { ok: false, normalized, reason: 'Test login majburiy' };
    const existing = await this.prisma.test.findFirst({ where: { testLogin: { equals: normalized, mode: 'insensitive' } } });
    if (existing && existing.id !== excludeTestId) return { ok: false, normalized, reason: 'Bu test login band. Boshqa login tanlang.' };
    return { ok: true, normalized };
  }

  private async createTestRow(args: any) {
    try { return await this.prisma.test.create(args); }
    catch (e: any) {
      if (e?.code === 'P2002') throw new BadRequestException('Bu test login allaqachon band. Boshqa login tanlang.');
      throw e;
    }
  }

  async buildUniqueTestLogin(seedLogin: string) {
    const base = normalizeTestLogin(seedLogin) || `test_${Date.now()}`;
    const exists = await this.prisma.test.findFirst({ where: { testLogin: { equals: base, mode: 'insensitive' } } });
    if (!exists) return base;
    for (let i = 2; i <= 9999; i++) {
      const candidate = `${base}_${i}`;
      const found = await this.prisma.test.findFirst({ where: { testLogin: { equals: candidate, mode: 'insensitive' } } });
      if (!found) return candidate;
    }
    return `${base}_${Date.now()}`;
  }

  async getAll() {
    const tests = await this.prisma.test.findMany({
      where: { isDeleted: false },
      select: {
        id: true, testLogin: true, testPassword: true, title: true, description: true,
        duration: true, isPublic: true, groupIds: true, isStarted: true,
        questionsPerAttempt: true, randomizeQuestions: true, randomizeOptions: true,
        showAnswersToStudent: true, createdAt: true, questions: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    return tests.map((t) => ({
      ...t,
      questionCount: Array.isArray(t.questions) ? (t.questions as any[]).length : 0,
      questions: undefined,
    }));
  }

  async getById(testId: string) {
    const test = await this.prisma.test.findUnique({ where: { id: testId } });
    if (!test || test.isDeleted) throw new NotFoundException('Test topilmadi');
    return test;
  }

  async createManual(data: any) {
    const loginState = await this.ensureTestLoginAvailable(data.testLogin);
    if (!loginState.ok) throw new BadRequestException(loginState.reason);
    if (!data.testPassword) throw new BadRequestException('testPassword majburiy');

    const questions = Array.isArray(data.questions) ? data.questions : [];
    return this.createTestRow({
      data: {
        id: generateId(),
        testLogin: loginState.normalized,
        testPassword: data.testPassword,
        title: data.title || 'Yangi test',
        description: data.description || null,
        duration: Number(data.duration) || 60,
        isPublic: typeof data.isPublic === 'boolean' ? data.isPublic : true,
        groupIds: Array.isArray(data.groupIds) ? data.groupIds : [],
        questions,
        questionsPerAttempt: normalizeQuestionLimit(data.questionsPerAttempt, questions.length),
        randomizeQuestions: String(data.randomizeQuestions) !== 'false',
        randomizeOptions: parseBooleanFlag(data.randomizeOptions, false),
        showAnswersToStudent: parseBooleanFlag(data.showAnswersToStudent, false),
        readingText: data.readingText || null,
        isStarted: false,
      },
    });
  }

  async uploadDocx(body: any, file: Express.Multer.File, req: any) {
    const uploadedPath = file?.path;
    try {
      if (!file) throw new BadRequestException('Fayl tanlanmagan.');
      if (!this.isDocxFile(file) && !this.isPdfFile(file)) {
        this.cleanupFile(uploadedPath);
        throw new BadRequestException('Faqat .docx, .docm yoki .pdf fayl yuklang.');
      }

      const { testLogin, testPassword, title, description, duration, isPublic, groupIds, questionsPerAttempt, randomizeQuestions, randomizeOptions, showAnswersToStudent } = body;
      if (!testLogin || !testPassword) { this.cleanupFile(uploadedPath); throw new BadRequestException('testLogin va testPassword majburiy.'); }

      const loginState = await this.ensureTestLoginAvailable(testLogin);
      if (!loginState.ok) { this.cleanupFile(uploadedPath); throw new BadRequestException(loginState.reason); }

      let questions: any[];
      let readingText: string | null = null;
      let warnings: string[] = [];

      if (this.isPdfFile(file)) {
        const hasImg = process.env.ANTHROPIC_API_KEY && await this.pdfHasImages(uploadedPath);
        let parsedData: any;
        if (hasImg) {
          console.log('[PDF] Rasmlar aniqlandi — AI orqali o\'qilmoqda...');
          parsedData = await this.extractPdfWithAI(uploadedPath);
        } else {
          const rawText = await this.extractPdfText(uploadedPath);
          if (!rawText.trim()) { this.cleanupFile(uploadedPath); throw new BadRequestException('PDF fayldan matn topilmadi. Fayl skanerlangan bo\'lishi mumkin.'); }
          const { parseRawText } = await import('../utils/doc-parser');
          parsedData = parseRawText(rawText);
          console.log('[PDF] Parser result: found', parsedData.questions?.length, 'questions, IDs:', parsedData.questions?.map((q: any) => q.id).join(','));
        }
        if (!parsedData.questions?.length) { this.cleanupFile(uploadedPath); throw new BadRequestException('Savollar topilmadi. PDF fayl formatini tekshiring.'); }
        questions = parsedData.questions;
        readingText = parsedData.readingText || null;
      } else {
        const { parseDocxV2 } = await import('../utils/doc-parser');
        const baseUrl = this.buildBaseUrl(req);
        const parsedData = await parseDocxV2(uploadedPath, { baseUrl, uploadDir: path.join(process.cwd(), 'uploads'), imageMode: 'public_url' });
        if (!parsedData.questions?.length) { this.cleanupFile(uploadedPath); throw new BadRequestException('Savollar topilmadi. Word fayl formatini tekshiring.'); }
        questions = parsedData.questions;
        readingText = parsedData.readingText || null;
        warnings = parsedData.warnings || [];
      }

      const test = await this.createTestRow({
        data: {
          id: generateId(),
          testLogin: loginState.normalized,
          testPassword,
          title: title || file.originalname.replace(/\.(docx|docm|pdf)$/i, ''),
          description: description || null,
          duration: duration != null ? Number(duration) || 60 : 60,
          isPublic: isPublic === 'false' ? false : true,
          groupIds: Array.isArray(groupIds) ? groupIds : (groupIds ? [groupIds] : []),
          questions,
          questionsPerAttempt: normalizeQuestionLimit(questionsPerAttempt, questions.length),
          randomizeQuestions: String(randomizeQuestions) !== 'false',
          randomizeOptions: parseBooleanFlag(randomizeOptions, false),
          showAnswersToStudent: parseBooleanFlag(showAnswersToStudent, false),
          readingText,
          isStarted: false,
        },
      });
      this.cleanupFile(uploadedPath);
      return { msg: 'Test yaratildi', count: questions.length, testId: test.id, hasReading: !!readingText, warnings };
    } catch (e: any) {
      this.cleanupFile(uploadedPath);
      if (e instanceof BadRequestException || e instanceof NotFoundException) throw e;
      throw new BadRequestException(e?.message || 'Faylni qayta ishlashda xato.');
    }
  }

  async uploadPreview(file: Express.Multer.File, req: any) {
    const uploadedPath = file?.path;
    try {
      if (!file) throw new BadRequestException('Fayl tanlanmagan.');
      if (!this.isDocxFile(file) && !this.isPdfFile(file)) {
        this.cleanupFile(uploadedPath);
        throw new BadRequestException('Faqat .docx, .docm yoki .pdf fayl yuklang.');
      }
      if (this.isPdfFile(file)) {
        const rawText = await this.extractPdfText(uploadedPath);
        this.cleanupFile(uploadedPath);
        if (!rawText.trim()) throw new BadRequestException('PDF fayldan matn topilmadi. Fayl skanerlangan bo\'lishi mumkin.');
        const { parseRawText } = await import('../utils/doc-parser');
        const parsedData = parseRawText(rawText);
        if (!parsedData.questions?.length) throw new BadRequestException('PDF fayldan savollar topilmadi.');
        return { ...parsedData, warnings: [] };
      }
      const { parseDocxV2 } = await import('../utils/doc-parser');
      const parsedData = await parseDocxV2(uploadedPath, { baseUrl: this.buildBaseUrl(req), uploadDir: path.join(process.cwd(), 'uploads'), imageMode: 'data_uri' });
      this.cleanupFile(uploadedPath);
      if (!parsedData.questions?.length) throw new BadRequestException('Word fayldan savollar topilmadi.');
      return parsedData;
    } catch (e: any) {
      this.cleanupFile(uploadedPath);
      if (e instanceof BadRequestException || e instanceof NotFoundException) throw e;
      throw new BadRequestException(e?.message || 'Faylni qayta ishlashda xato.');
    }
  }

  async parseText(body: any) {
    const { text, testLogin, testPassword, title, description, duration, isPublic, groupIds, questionsPerAttempt, randomizeQuestions, randomizeOptions, showAnswersToStudent } = body;
    if (!text) throw new BadRequestException('Matn yuborilmadi');
    if (!testLogin || !testPassword) throw new BadRequestException('testLogin va testPassword majburiy.');

    const loginState = await this.ensureTestLoginAvailable(testLogin);
    if (!loginState.ok) throw new BadRequestException(loginState.reason);

    const { parseRawText } = await import('../utils/doc-parser');
    const parsedData = parseRawText(text);
    if (!parsedData.questions?.length) throw new BadRequestException('Savollar topilmadi!');

    const questions = parsedData.questions;
    const test = await this.createTestRow({
      data: {
        id: generateId(), testLogin: loginState.normalized, testPassword,
        title: title || 'Yangi test', description: description || null,
        duration: Number(duration) || 60, isPublic: typeof isPublic === 'boolean' ? isPublic : true,
        groupIds: Array.isArray(groupIds) ? groupIds : [],
        questions, questionsPerAttempt: normalizeQuestionLimit(questionsPerAttempt, questions.length),
        randomizeQuestions: String(randomizeQuestions) !== 'false',
        randomizeOptions: parseBooleanFlag(randomizeOptions, false),
        showAnswersToStudent: parseBooleanFlag(showAnswersToStudent, false),
        readingText: parsedData.readingText || null, isStarted: false,
      },
    });
    return { msg: 'Test yaratildi', count: questions.length, testId: test.id };
  }

  async parsePreview(text: string) {
    if (!text) throw new BadRequestException('Matn yuborilmadi');
    const { parseRawText } = await import('../utils/doc-parser');
    return parseRawText(text);
  }

  async duplicate(testId: string) {
    const original = await this.prisma.test.findUnique({ where: { id: testId } });
    if (!original) throw new NotFoundException('Test topilmadi');
    const newLogin = await this.buildUniqueTestLogin(`${original.testLogin}_copy`);
    return this.createTestRow({
      data: {
        id: generateId(), testLogin: newLogin, testPassword: original.testPassword,
        title: `${original.title} (Nusxa)`, description: original.description,
        duration: original.duration, isPublic: original.isPublic,
        groupIds: Array.isArray(original.groupIds) ? original.groupIds : [],
        questions: original.questions as any, questionsPerAttempt: original.questionsPerAttempt,
        randomizeQuestions: original.randomizeQuestions, randomizeOptions: original.randomizeOptions,
        showAnswersToStudent: original.showAnswersToStudent,
        readingText: original.readingText, isStarted: false,
      },
    });
  }

  async update(testId: string, body: any) {
    const existing = await this.prisma.test.findUnique({ where: { id: testId } });
    if (!existing || existing.isDeleted) throw new NotFoundException('Test topilmadi');

    const incomingLogin = typeof body.testLogin === 'string' ? body.testLogin : existing.testLogin;
    const loginState = await this.ensureTestLoginAvailable(incomingLogin, existing.id);
    if (!loginState.ok) throw new BadRequestException(loginState.reason);

    const questions = Array.isArray(body.questions) ? body.questions : existing.questions;
    return this.prisma.test.update({
      where: { id: testId },
      data: {
        testLogin: loginState.normalized,
        testPassword: body.testPassword ?? existing.testPassword,
        title: body.title ?? existing.title,
        description: body.description !== undefined ? body.description : existing.description,
        duration: body.duration != null ? Number(body.duration) : existing.duration,
        isPublic: body.isPublic !== undefined ? Boolean(body.isPublic) : existing.isPublic,
        groupIds: Array.isArray(body.groupIds) ? body.groupIds : existing.groupIds,
        questions,
        questionsPerAttempt: body.questionsPerAttempt !== undefined ? normalizeQuestionLimit(body.questionsPerAttempt, Array.isArray(questions) ? questions.length : null) : existing.questionsPerAttempt,
        randomizeQuestions: body.randomizeQuestions !== undefined ? parseBooleanFlag(body.randomizeQuestions, true) : existing.randomizeQuestions,
        randomizeOptions: body.randomizeOptions !== undefined ? parseBooleanFlag(body.randomizeOptions, false) : existing.randomizeOptions,
        showAnswersToStudent: body.showAnswersToStudent !== undefined ? parseBooleanFlag(body.showAnswersToStudent, false) : existing.showAnswersToStudent,
        readingText: body.readingText !== undefined ? body.readingText : existing.readingText,
      },
    });
  }

  async delete(testId: string) {
    const existing = await this.prisma.test.findUnique({ where: { id: testId } });
    if (!existing || existing.isDeleted) throw new NotFoundException('Test topilmadi');
    await this.prisma.test.update({ where: { id: testId }, data: { isDeleted: true, deletedAt: new Date() } });
    return { ok: true };
  }

  async startTest(testId: string) {
    const test = await this.prisma.test.findUnique({ where: { id: testId } });
    if (!test || test.isDeleted) throw new NotFoundException('Test topilmadi');
    await this.prisma.test.update({ where: { id: testId }, data: { isStarted: true } });
    this.gateway.emitStartTest(test.testLogin);
    return { ok: true, msg: 'Test boshlandi' };
  }

  async stopTest(testId: string) {
    const test = await this.prisma.test.findUnique({ where: { id: testId } });
    if (!test || test.isDeleted) throw new NotFoundException('Test topilmadi');
    await this.prisma.test.update({ where: { id: testId }, data: { isStarted: false } });
    this.gateway.emitStopTest(test.testLogin);
    return { ok: true, msg: 'Test to\'xtatildi' };
  }

  async getTestStats(testId: string) {
    const test = await this.prisma.test.findUnique({ where: { id: testId } });
    if (!test) throw new NotFoundException('Test topilmadi');

    const results = await this.prisma.result.findMany({
      where: { testId, isDeleted: false },
      select: { totalScore: true, maxScore: true, studentAnswers: true, submittedAt: true },
    });

    const totalAttempts = results.length;
    if (totalAttempts === 0) {
      return {
        testId, title: test.title, totalAttempts: 0,
        avgScore: 0, passRate: 0, questions: [],
      };
    }

    const avgScore = Math.round(
      results.reduce((sum, r) => sum + (r.maxScore > 0 ? (r.totalScore / r.maxScore) * 100 : 0), 0) / totalAttempts,
    );
    const passRate = Math.round(
      (results.filter((r) => r.maxScore > 0 && (r.totalScore / r.maxScore) >= 0.6).length / totalAttempts) * 100,
    );

    // Per-question aggregation
    const qMap = new Map<string, { text: string; total: number; correct: number }>();
    for (const r of results) {
      const answers = Array.isArray(r.studentAnswers) ? r.studentAnswers : [];
      for (const a of answers as any[]) {
        const key = String(a.questionId ?? a.questionText ?? '');
        const text = String(a.questionText || '');
        const cur = qMap.get(key) ?? { text, total: 0, correct: 0 };
        cur.total += 1;
        if (a.isCorrect) cur.correct += 1;
        qMap.set(key, cur);
      }
    }

    const questions = Array.from(qMap.entries()).map(([key, v], idx) => ({
      key,
      index: idx + 1,
      text: v.text,
      total: v.total,
      correct: v.correct,
      incorrect: v.total - v.correct,
      correctPct: v.total > 0 ? Math.round((v.correct / v.total) * 100) : 0,
      difficulty: v.total > 0 ? Math.round(((v.total - v.correct) / v.total) * 100) : 0,
    }));

    // Sort by difficulty desc (hardest first)
    questions.sort((a, b) => b.difficulty - a.difficulty);

    return { testId, title: test.title, totalAttempts, avgScore, passRate, questions };
  }

  async getResults(testId: string) {
    const test = await this.prisma.test.findUnique({ where: { id: testId }, select: { id: true, title: true } });
    if (!test) throw new NotFoundException('Test topilmadi');
    const results = await this.prisma.result.findMany({
      where: { testId, isDeleted: false },
      orderBy: { submittedAt: 'desc' },
    });

    const enriched = await Promise.all(results.map(async (r) => {
      let student: any = null;
      if (r.studentId) {
        const s = await this.prisma.student.findUnique({ where: { id: r.studentId }, select: { fullName: true, username: true } });
        student = s || null;
      }
      return {
        ...r,
        score: r.totalScore,
        percentage: r.maxScore > 0 ? Math.round((r.totalScore / r.maxScore) * 100) : 0,
        createdAt: r.submittedAt,
        student,
      };
    }));

    return enriched;
  }

  async getResultAnalysis(resultId: string) {
    const result = await this.prisma.result.findUnique({ where: { id: resultId } });
    if (!result || result.isDeleted) throw new NotFoundException('Natija topilmadi');

    const test = result.testId ? await this.prisma.test.findUnique({ where: { id: result.testId }, select: { id: true, title: true, showAnswersToStudent: true } }) : null;
    let student: any = null;
    if (result.studentId) {
      student = await this.prisma.student.findUnique({ where: { id: result.studentId }, select: { fullName: true, username: true } }) || null;
    }

    const answers = Array.isArray(result.studentAnswers) ? result.studentAnswers : [];

    return {
      ...result,
      score: result.totalScore,
      percentage: result.maxScore > 0 ? Math.round((result.totalScore / result.maxScore) * 100) : 0,
      createdAt: result.submittedAt,
      answers,
      test: test ? { id: test.id, title: test.title } : null,
      student,
    };
  }

  async deleteResult(resultId: string) {
    const existing = await this.prisma.result.findUnique({ where: { id: resultId } });
    if (!existing || existing.isDeleted) throw new NotFoundException('Natija topilmadi');
    await this.prisma.result.update({ where: { id: resultId }, data: { isDeleted: true } });
    return { ok: true };
  }

  async updateResultNote(resultId: string, note: string) {
    const existing = await this.prisma.result.findUnique({ where: { id: resultId } });
    if (!existing || existing.isDeleted) throw new NotFoundException('Natija topilmadi');
    return this.prisma.result.update({ where: { id: resultId }, data: { note: String(note || '') } });
  }
}
