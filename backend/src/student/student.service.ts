import { Injectable, BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { generateId, shuffleArray, pickRandomSubset, normalizeQuestionPayload } from '../common/helpers';

@Injectable()
export class StudentService {
  constructor(private readonly prisma: PrismaService) {}

  async getAvailableTests(studentId?: string, groupId?: string) {
    const where: any = { isDeleted: false };
    if (groupId) {
      where.OR = [{ isPublic: true }, { groupIds: { has: groupId } }];
    } else {
      where.isPublic = true;
    }
    return this.prisma.test.findMany({
      where,
      select: { id: true, title: true, testLogin: true, duration: true, isStarted: true, questionsPerAttempt: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async publicTestLogin(login: string, password: string, studentName: string, studentId?: string) {
    if (!login || !password) throw new BadRequestException('Test login va parol kiritilmagan');
    if (!studentName?.trim()) throw new BadRequestException('Ism kiritilmagan');

    const test = await this.prisma.test.findFirst({
      where: { testLogin: { equals: login, mode: 'insensitive' }, isDeleted: false },
    });
    if (!test) throw new BadRequestException('Test topilmadi. Login tekshiring.');
    if (test.testPassword !== password) throw new BadRequestException('Test paroli xato.');

    const name = studentName.trim();
    const sid = studentId || null;

    if (sid) {
      const alreadySubmitted = await this.prisma.result.findFirst({
        where: { testId: test.id, studentId: sid, isDeleted: false },
      });
      if (alreadySubmitted) {
        const retake = await this.prisma.retakeRequest.findFirst({
          where: { testId: test.id, studentId: sid, status: 'approved' },
        });
        if (!retake) throw new ForbiddenException('Siz bu testni allaqachon yechdingiz. Qayta yechish uchun so\'rov yuboring.');
      }
    } else {
      const alreadyByName = await this.prisma.result.findFirst({
        where: { testId: test.id, studentName: { equals: name, mode: 'insensitive' }, studentId: null, isDeleted: false },
      });
      if (alreadyByName) throw new ForbiddenException('Bu ism bilan test allaqachon yechilgan.');
    }

    let questions = Array.isArray(test.questions) ? [...test.questions as any[]] : [];
    if (test.randomizeQuestions) questions = shuffleArray(questions);
    if (test.randomizeOptions) {
      questions = questions.map((q: any) => ({ ...q, options: shuffleArray(Array.isArray(q.options) ? q.options : []) }));
    }

    const selectedQuestions = test.questionsPerAttempt && test.questionsPerAttempt < questions.length
      ? pickRandomSubset(questions, test.questionsPerAttempt)
      : questions;

    const questionIds = selectedQuestions.map((q: any) => Number(q.id)).filter((id) => Number.isFinite(id));

    const session = await this.prisma.testSession.create({
      data: { id: generateId(), testId: test.id, studentId: sid, studentName: name, questionIds },
    });

    const sanitized = normalizeQuestionPayload(selectedQuestions, { includeCorrect: false });
    return {
      sessionId: session.id,
      testId: test.id,
      title: test.title,
      duration: test.duration,
      readingText: test.readingText,
      questions: sanitized,
    };
  }

  async submitTest(data: {
    testId: string; studentName: string; answers: any[];
    studentId?: string; sessionId: string;
  }) {
    const { testId, studentName, answers, studentId, sessionId } = data;
    if (!testId || !sessionId) throw new BadRequestException('testId va sessionId majburiy');

    const session = await this.prisma.testSession.findUnique({ where: { id: sessionId } });
    if (!session) throw new NotFoundException('Sessiya topilmadi');
    if (session.isSubmitted) throw new BadRequestException('Bu sessiya allaqachon topshirilgan');

    const test = await this.prisma.test.findUnique({ where: { id: testId } });
    if (!test) throw new NotFoundException('Test topilmadi');

    const allQuestions = Array.isArray(test.questions) ? (test.questions as any[]) : [];
    const sessionQuestionIds = new Set(session.questionIds);
    const sessionQuestions = allQuestions.filter((q: any) => sessionQuestionIds.has(Number(q.id)));

    const studentAnswers: any[] = [];
    let totalScore = 0;
    let maxScore = 0;
    let correctCount = 0;
    let wrongCount = 0;

    for (const q of sessionQuestions) {
      const qPoints = Number(q.points) || 1;
      maxScore += qPoints;
      const correctOpt = Array.isArray(q.options) ? q.options.find((o: any) => o.isCorrect) : null;
      const correctText = correctOpt?.text || '';
      const studentAnswer = Array.isArray(answers) ? answers.find((a: any) => Number(a.questionId) === Number(q.id)) : null;
      const selectedText = studentAnswer?.selectedOption || '';
      const isCorrect = Boolean(correctText && selectedText && correctText === selectedText);
      if (isCorrect) { totalScore += qPoints; correctCount++; } else wrongCount++;

      studentAnswers.push({
        questionId: Number(q.id),
        questionText: String(q.text || ''),
        selectedOption: selectedText,
        correctOption: correctText,
        isCorrect,
        points: qPoints,
      });
    }

    await this.prisma.testSession.update({ where: { id: sessionId }, data: { isSubmitted: true } });

    if (studentId) {
      const retake = await this.prisma.retakeRequest.findFirst({ where: { testId, studentId, status: 'approved' } });
      if (retake) await this.prisma.retakeRequest.update({ where: { id: retake.id }, data: { status: 'used' } as any });
    }

    const result = await this.prisma.result.create({
      data: {
        id: generateId(),
        testId,
        studentId: studentId || null,
        studentName: studentName?.trim() || session.studentName,
        totalScore,
        maxScore,
        correctAnswersCount: correctCount,
        wrongAnswersCount: wrongCount,
        studentAnswers,
        sessionId,
      },
    });

    return {
      resultId: result.id,
      score: totalScore,
      maxScore,
      correctCount,
      wrongCount,
      percentage: maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0,
      showAnswers: test.showAnswersToStudent,
      studentAnswers: test.showAnswersToStudent ? studentAnswers : undefined,
    };
  }

  async getMyResults(studentId: string) {
    const results = await this.prisma.result.findMany({
      where: { studentId, isDeleted: false },
      orderBy: { submittedAt: 'desc' },
    });
    const enriched = await Promise.all(
      results.map(async (r) => {
        const test = r.testId ? await this.prisma.test.findUnique({ where: { id: r.testId }, select: { title: true, showAnswersToStudent: true } }) : null;
        return { ...r, testTitle: test?.title || '', showAnswersToStudent: test?.showAnswersToStudent ?? false };
      }),
    );
    return enriched;
  }

  async getResultById(resultId: string, studentId: string) {
    const result = await this.prisma.result.findUnique({ where: { id: resultId } });
    if (!result || result.isDeleted) throw new NotFoundException('Natija topilmadi');
    if (result.studentId && result.studentId !== studentId) throw new ForbiddenException('Ruxsat yo\'q');
    const test = result.testId ? await this.prisma.test.findUnique({ where: { id: result.testId }, select: { title: true, questions: true, showAnswersToStudent: true } }) : null;
    return { ...result, testTitle: test?.title || '', showAnswersToStudent: test?.showAnswersToStudent ?? false, questions: test?.showAnswersToStudent ? test.questions : undefined };
  }

  async requestRetake(studentId: string, testId: string) {
    const existing = await this.prisma.retakeRequest.findFirst({ where: { studentId, testId, status: 'pending' } });
    if (existing) return { ok: true, msg: 'So\'rov allaqachon yuborilgan', request: existing };
    const req = await this.prisma.retakeRequest.create({
      data: { id: generateId(), studentId, testId },
    });
    return { ok: true, msg: 'Qayta yechish so\'rovi yuborildi', request: req };
  }
}
