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

  private async extractQImageMap(filePath: string): Promise<Record<string, string>> {
    try {
      const script = path.join(__dirname, '../utils/pdf-render.py');
      const uploadsDir = path.join(process.cwd(), 'uploads');
      const baseUrl = process.env.BASE_URL || 'https://api.steamtest.uz';
      const raw = await this.runPython([script, 'map_images', filePath, uploadsDir, baseUrl]);
      const map = JSON.parse(raw.trim());
      console.log(`[PDF] map_images: ${Object.keys(map).length} ta savol-rasm juftligi topildi`);
      return map;
    } catch (e: any) {
      console.warn('[PDF] map_images xato:', e.message);
      return {};
    }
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

  private aiChunkPrompt(pageFrom: number, pageTo: number, pageImgUrls: string[][] = [], startFrom = 1): string {
    const range = pageFrom === pageTo ? `${pageFrom}-sahifa` : `${pageFrom}–${pageTo}-sahifalar`;

    // Build per-page image URL description
    const imgLines: string[] = [];
    pageImgUrls.forEach((imgs, ci) => {
      if (imgs.length > 0) {
        imgs.forEach((url, j) => {
          imgLines.push(`  Sahifa ${pageFrom + ci}, chizma${j + 1}: "${url}"`);
        });
      }
    });
    const totalImgs = pageImgUrls.flat().length;
    const imgSection = totalImgs > 0
      ? `\n\nSkrinshotlardan keyin ${totalImgs} ta ajratilgan chizma/grafik/diagramma rasmi yuborildi. Har bir chizma qaysi sahifaga tegishli ekanini yuqorida ko'rsatildi. Qaysi savol shu chizmaga tegishli bo'lsa, uning imageUrl maydoniga tegishli URL'ni yoz:\n${imgLines.join('\n')}`
      : '';

    return `${range} dan BARCHA test savollarini topib JSON qaytargin.${imgSection}

QOIDALAR:
1. id ni ${startFrom} dan boshlagan holda ketma-ket raqamla (${startFrom}, ${startFrom + 1}, ...)
2. text (savol matni), imageUrl (chizma URL yoki ""), options massivi
3. options: letter (A/B/C/D...), text, imageUrl ("")
4. isCorrect — BARCHA variantlarda false. To'g'ri javobni aniqlamaysan, kalit alohida kiritiladi
5. Faqat savol matni va variantlar matnini ko'chirib ol, chizma matni emas
6. "Quyidagi jadval/grafik/diagrammada..." degan savollar uchun ALBATTA imageUrl ni to'ldir
7. Faqat JSON qaytargin — boshqa matn yozma

FORMAT:
{"questions":[{"id":${startFrom},"text":"...","imageUrl":"","options":[{"letter":"A","text":"...","imageUrl":"","isCorrect":false},{"letter":"B","text":"...","imageUrl":"","isCorrect":false},{"letter":"C","text":"...","imageUrl":"","isCorrect":false},{"letter":"D","text":"...","imageUrl":"","isCorrect":false}]}]}`;
  }

  private parseAiJsonResponse(text: string): any[] {
    // Try markdown code block first, then bare JSON object
    const m = text.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/) ||
              text.match(/(\{[\s\S]*"questions"[\s\S]*\})/s);
    if (!m) return [];
    try { return JSON.parse(m[1] || m[0]).questions || []; } catch { return []; }
  }

  // AI on FULL extracted TEXT — best for text-based PDFs (no page-boundary issues)
  private async parseTextWithAI(rawText: string): Promise<any[]> {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) return [];
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Anthropic = require('@anthropic-ai/sdk');
    const client = new Anthropic.default({ apiKey });

    // Trim to ~120K chars to stay within token limits
    const text = rawText.length > 120000 ? rawText.slice(0, 120000) : rawText;

    const prompt = `Quyidagi matndan BARCHA test savollarini topib JSON qaytargin.

QOIDALAR:
1. id ni 1 dan ketma-ket raqamla
2. text (savol matni), imageUrl:"", options massivi
3. options: letter (A/B/C/D...), text, imageUrl:""
4. isCorrect — BARCHA variantlarda false qilib yoz. To'g'ri javobni aniqlamaysan, kalit alohida kiritiladi
5. Faqat savol matni va variantlar matnini ko'chirib ol
6. BARCHA savollarni topgin, hech birini o'tkazib yubora
7. Faqat JSON qaytargin — boshqa matn yozma

MATN:
${text}

FORMAT:
{"questions":[{"id":1,"text":"...","imageUrl":"","options":[{"letter":"A","text":"...","imageUrl":"","isCorrect":false},{"letter":"B","text":"...","imageUrl":"","isCorrect":false},{"letter":"C","text":"...","imageUrl":"","isCorrect":false},{"letter":"D","text":"...","imageUrl":"","isCorrect":false}]}]}`;

    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 16000,
      messages: [{ role: 'user', content: prompt }],
    });

    const qs = this.parseAiJsonResponse((response.content[0] as any).text);
    const sanitized = this.sanitizeAiQuestions(qs);
    console.log(`[AI-text] ${sanitized.length} ta savol topildi`);
    return sanitized;
  }

  // AI on PAGE IMAGES — fallback for scanned/image-only PDFs
  private async extractPdfWithAI(filePath: string): Promise<{ questions: any[]; readingText: null }> {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new Error('ANTHROPIC_API_KEY topilmadi');

    const script = path.join(__dirname, '../utils/pdf-render.py');
    const uploadsDir = path.join(process.cwd(), 'uploads');
    const baseUrl = process.env.BASE_URL || 'https://api.steamtest.uz';

    const [rawPages, rawImgs] = await Promise.all([
      this.runPython([script, 'render', filePath]),
      this.runPython([script, 'extract_images', filePath, uploadsDir, baseUrl]).catch(() => '[]'),
    ]);

    const pages: string[] = JSON.parse(rawPages.trim());
    let pageImgUrls: string[][] = [];
    try { pageImgUrls = JSON.parse(rawImgs.trim()); } catch {}
    console.log(`[AI-img] ${pages.length} sahifa render, ${pageImgUrls.flat().length} ta rasm ajratildi`);

    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Anthropic = require('@anthropic-ai/sdk');
    const client = new Anthropic.default({ apiKey });

    const CHUNK = 4;
    const all: any[] = [];

    for (let i = 0; i < pages.length; i += CHUNK) {
      const chunk = pages.slice(i, i + CHUNK);
      const pFrom = i + 1;
      const pTo   = Math.min(i + CHUNK, pages.length);
      const chunkImgUrls = pageImgUrls.slice(i, i + CHUNK);
      const startFrom = all.length + 1;

      // Page screenshots (layout context)
      const imageBlocks: any[] = chunk.map((b64) => ({
        type: 'image',
        source: { type: 'base64', media_type: 'image/png', data: b64 },
      }));

      // Also send the actual extracted images so AI can see them directly
      for (const pageUrls of chunkImgUrls) {
        for (const imgUrl of pageUrls) {
          try {
            const fileName = imgUrl.split('/').pop() || '';
            const filePath = path.join(uploadsDir, fileName);
            if (fs.existsSync(filePath)) {
              const imgData = fs.readFileSync(filePath).toString('base64');
              const isJpeg = /\.(jpg|jpeg)$/i.test(fileName);
              imageBlocks.push({
                type: 'image',
                source: { type: 'base64', media_type: isJpeg ? 'image/jpeg' : 'image/png', data: imgData },
              });
            }
          } catch {}
        }
      }

      const response = await client.messages.create({
        model: 'claude-sonnet-4-6',
        max_tokens: 8000,
        messages: [{
          role: 'user',
          content: [...imageBlocks, { type: 'text', text: this.aiChunkPrompt(pFrom, pTo, chunkImgUrls, startFrom) }],
        }],
      });

      const qs = this.parseAiJsonResponse((response.content[0] as any).text);
      const withImg = qs.filter((q: any) => q.imageUrl).length;
      all.push(...qs);
      console.log(`[AI-img] ${pFrom}–${pTo}-sahifa (from ${startFrom}): ${qs.length} ta savol, ${withImg} ta rasmli → jami ${all.length}`);
    }

    // Re-number sequentially (IDs per chunk are now continuous, just ensure clean sequence)
    const sanitized = this.sanitizeAiQuestions(
      all.map((q, i) => ({ ...q, id: i + 1 }))
    );
    const withAnswer = sanitized.filter((q: any) => q.options?.some((o: any) => o.isCorrect)).length;
    const withImg = sanitized.filter((q: any) => q.imageUrl).length;
    console.log(`[AI-img] JAMI: ${sanitized.length} ta savol, ${withImg} ta rasmli (${withAnswer} ta to'g'ri javobli)`);
    return { questions: sanitized, readingText: null };
  }

  // Shared: PDF → questions
  // Strategy: if readable text exists → parseTextWithAI + positional image map (fast, accurate)
  //           if scanned/no text → extractPdfWithAI with page screenshots (slow fallback)
  private async parsePdfFile(filePath: string): Promise<{ questions: any[]; readingText: string | null; warnings: string[] }> {
    const apiKey = process.env.ANTHROPIC_API_KEY;

    // 1) Extract raw text AND check for embedded images in parallel
    const [rawText, hasPdfImages] = await Promise.all([
      this.extractPdfText(filePath).catch(() => ''),
      this.pdfHasImages(filePath).catch(() => false),
    ]);

    console.log(`[PDF] Matn: ${rawText.trim().length} belgi, embedded rasmlar: ${hasPdfImages}`);

    if (rawText.trim().length > 200) {
      // 2) Has readable text — use fast text AI path regardless of images
      if (apiKey) {
        const aiQs = await this.parseTextWithAI(rawText);
        if (aiQs.length >= 3) {
          // 3) If PDF has images, map them to questions by page position (no AI guessing)
          if (hasPdfImages) {
            const imageMap = await this.extractQImageMap(filePath);
            if (Object.keys(imageMap).length > 0) {
              let assigned = 0;
              aiQs.forEach((q: any) => {
                const url = imageMap[String(q.id)];
                if (url) { q.imageUrl = url; assigned++; }
              });
              console.log(`[PDF] ${assigned} ta savol rasmi pozitsiya bo'yicha biriktirildi`);
            }
          }
          return { questions: aiQs, readingText: null, warnings: [] };
        }
        console.log(`[PDF] AI-text ${aiQs.length} ta topdi, JS parser bilan ham urinib ko'ramiz`);
      }

      // 4) JS text parser fallback
      const { parseRawText } = await import('../utils/doc-parser');
      const parsed = parseRawText(rawText);
      if ((parsed.questions?.length || 0) >= 3) {
        console.log(`[PDF] JS parser: ${parsed.questions.length} ta savol`);
        return { questions: parsed.questions, readingText: parsed.readingText || null, warnings: apiKey ? [] : ['ANTHROPIC_API_KEY yo\'q'] };
      }
    }

    // 5) No readable text — scanned PDF → page screenshots AI (last resort)
    if (!apiKey) {
      if (rawText.trim()) {
        const { parseRawText } = await import('../utils/doc-parser');
        const parsed = parseRawText(rawText);
        return { questions: parsed.questions || [], readingText: parsed.readingText || null, warnings: ['Savollar topilmadi, ANTHROPIC_API_KEY kerak'] };
      }
      throw new BadRequestException('Skanerlangan PDF uchun ANTHROPIC_API_KEY kerak');
    }

    console.log(`[PDF] Matn kam — skanerlangan PDF, sahifa skrinshotlari AI ga o'tamiz`);
    const result = await this.extractPdfWithAI(filePath);
    return { questions: result.questions, readingText: null, warnings: [] };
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

  private buildBaseUrl(_req?: any): string {
    // Always use BASE_URL env var in production — avoids http:// mixed-content issues behind reverse proxy
    return (process.env.BASE_URL || 'https://api.steamtest.uz').replace(/\/+$/, '');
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
        showAnswersToStudent: true, solutionFileUrl: true, createdAt: true, questions: true,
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
        const parsedData = await this.parsePdfFile(uploadedPath);
        if (!parsedData.questions?.length) { this.cleanupFile(uploadedPath); throw new BadRequestException('Savollar topilmadi. PDF fayl formatini tekshiring.'); }
        questions = parsedData.questions;
        readingText = parsedData.readingText || null;
        warnings = parsedData.warnings || [];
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
        const parsedData = await this.parsePdfFile(uploadedPath);
        this.cleanupFile(uploadedPath);
        if (!parsedData.questions?.length) throw new BadRequestException('PDF fayldan savollar topilmadi.');
        return { questions: parsedData.questions, readingText: parsedData.readingText, warnings: parsedData.warnings || [] };
      }
      const { parseDocxV2 } = await import('../utils/doc-parser');
      const parsedData = await parseDocxV2(uploadedPath, { baseUrl: this.buildBaseUrl(req), uploadDir: path.join(process.cwd(), 'uploads'), imageMode: 'public_url' });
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

  async uploadSolution(testId: string, file: Express.Multer.File) {
    const existing = await this.prisma.test.findUnique({ where: { id: testId } });
    if (!existing || existing.isDeleted) throw new NotFoundException('Test topilmadi');
    if (existing.solutionFileUrl) {
      const oldFilename = existing.solutionFileUrl.split('/uploads/').pop();
      if (oldFilename) this.cleanupFile(path.join(process.cwd(), 'uploads', oldFilename));
    }
    const baseUrl = (process.env.BASE_URL || 'https://api.steamtest.uz').replace(/\/+$/, '');
    const url = `${baseUrl}/uploads/${file.filename}`;
    await this.prisma.test.update({ where: { id: testId }, data: { solutionFileUrl: url } });
    return { url };
  }

  async removeSolution(testId: string) {
    const existing = await this.prisma.test.findUnique({ where: { id: testId } });
    if (!existing || existing.isDeleted) throw new NotFoundException('Test topilmadi');
    if (existing.solutionFileUrl) {
      const oldFilename = existing.solutionFileUrl.split('/uploads/').pop();
      if (oldFilename) this.cleanupFile(path.join(process.cwd(), 'uploads', oldFilename));
    }
    await this.prisma.test.update({ where: { id: testId }, data: { solutionFileUrl: null } });
    return { ok: true };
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
