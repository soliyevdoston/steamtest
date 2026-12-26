import { Injectable, BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { generateId, shuffleArray, pickRandomSubset, normalizeQuestionPayload } from '../common/helpers';

@Injectable()
export class StudentService {
  constructor(private readonly prisma: PrismaService) {}

  // ─── Shared scoring logic ───────────────────────────────────────────────────

  private buildSession(test: any, studentId?: string, studentName?: string) {
    let questions = Array.isArray(test.questions) ? [...test.questions as any[]] : [];
    if (test.randomizeQuestions) questions = shuffleArray(questions);
    if (test.randomizeOptions) {
      questions = questions.map((q: any) => ({ ...q, options: shuffleArray(Array.isArray(q.options) ? [...q.options] : []) }));
    }
    const selected = test.questionsPerAttempt && test.questionsPerAttempt < questions.length
      ? pickRandomSubset(questions, test.questionsPerAttempt) : questions;

    return { questions: selected, questionIds: selected.map((q: any) => Number(q.id)).filter(Number.isFinite) };
  }

  private scoreSession(test: any, session: any, answers: Array<{ questionId: number; optionIndex: number }>) {
    const allQ = Array.isArray(test.questions) ? (test.questions as any[]) : [];
    const sessionQIds = new Set(session.questionIds);
    const sessionQ = allQ.filter((q: any) => sessionQIds.has(Number(q.id)));

    let score = 0, maxScore = 0, correct = 0, wrong = 0;
    const studentAnswers: any[] = [];

    for (const q of sessionQ) {
      const pts = Number(q.points) || 1;
      maxScore += pts;
      const opts = Array.isArray(q.options) ? q.options : [];
      const ans = answers.find((a) => Number(a.questionId) === Number(q.id));
      const chosenIndex = ans ? Number(ans.optionIndex) : -1;
      const chosenOpt = opts[chosenIndex] ?? null;
      const isCorrect = Boolean(chosenOpt?.isCorrect);
      if (isCorrect) { score += pts; correct++; } else wrong++;

      studentAnswers.push({
        questionId: Number(q.id),
        questionText: String(q.text || ''),
        chosenIndex,
        chosenText: chosenOpt?.text || '',
        isCorrect,
        points: isCorrect ? pts : 0,
        options: opts.map((o: any) => ({ text: String(o.text || ''), isCorrect: Boolean(o.isCorrect) })),
      });
    }

    return { score, maxScore, correct, wrong, studentAnswers, percentage: maxScore > 0 ? Math.round((score / maxScore) * 100) : 0 };
  }

  // ─── Public (Umumiy) test flow ──────────────────────────────────────────────

  async publicTestLogin(testLogin: string, testPassword: string, fullName: string) {
    if (!testLogin?.trim()) throw new BadRequestException('Test login kiritilmagan');
    if (!testPassword?.trim()) throw new BadRequestException('Test paroli kiritilmagan');
    if (!fullName?.trim()) throw new BadRequestException('Ism kiritilmagan');

    const test = await this.prisma.test.findFirst({
      where: { testLogin: { equals: testLogin.trim(), mode: 'insensitive' }, isDeleted: false },
    });
    if (!test) throw new BadRequestException('Test topilmadi');
    if (test.testPassword !== testPassword.trim()) throw new BadRequestException('Test paroli xato');
    if (!test.isStarted) throw new BadRequestException('Test hali boshlanmagan');

    const name = fullName.trim();
    const alreadySubmitted = await this.prisma.result.findFirst({
      where: { testId: test.id, studentName: { equals: name, mode: 'insensitive' }, studentId: null, isDeleted: false },
    });
    if (alreadySubmitted) {
      throw new ForbiddenException('Bu ism bilan test allaqachon yechilgan');
    }

    const { questions, questionIds } = this.buildSession(test);
    const session = await this.prisma.testSession.create({
      data: { id: generateId(), testId: test.id, studentId: null, studentName: name, questionIds },
    });

    return {
      sessionId: session.id,
      testId: test.id,
      title: test.title,
      duration: test.duration,
      questions: normalizeQuestionPayload(questions, { includeCorrect: false }),
    };
  }

  async publicTestSubmit(sessionId: string, answers: Array<{ questionId: number; optionIndex: number }>) {
    if (!sessionId) throw new BadRequestException('sessionId majburiy');

    const session = await this.prisma.testSession.findUnique({ where: { id: sessionId } });
    if (!session) throw new NotFoundException('Sessiya topilmadi');
    if (session.isSubmitted) throw new BadRequestException('Bu sessiya allaqachon topshirilgan');

    const test = await this.prisma.test.findUnique({ where: { id: session.testId } });
    if (!test) throw new NotFoundException('Test topilmadi');

    const { score, maxScore, correct, wrong, studentAnswers, percentage } = this.scoreSession(test, session, answers || []);
    await this.prisma.testSession.update({ where: { id: sessionId }, data: { isSubmitted: true } });

    const result = await this.prisma.result.create({
      data: { id: generateId(), testId: test.id, studentId: null, studentName: session.studentName, totalScore: score, maxScore, correctAnswersCount: correct, wrongAnswersCount: wrong, studentAnswers, sessionId },
    });

    return {
      resultId: result.id,
      studentName: session.studentName,
      score,
      maxScore,
      percentage,
      showAnswers: test.showAnswersToStudent,
      answers: test.showAnswersToStudent ? studentAnswers : undefined,
    };
  }

  // ─── Authenticated (Guruh) student test flow ────────────────────────────────

  async getStudentTests(studentId: string) {
    const student = await this.prisma.student.findUnique({ where: { id: studentId } });
    const allGroupIds = [...new Set([student?.groupId, ...(student?.groupIds || [])].filter(Boolean))];

    const where: any = { isStarted: true, isDeleted: false };
    if (allGroupIds.length > 0) {
      where.OR = [{ isPublic: true }, ...allGroupIds.map((gid) => ({ groupIds: { has: gid } }))];
    } else {
      where.isPublic = true;
    }

    const tests = await this.prisma.test.findMany({
      where,
      select: { id: true, title: true, duration: true, questionsPerAttempt: true, questions: true },
      orderBy: { createdAt: 'desc' },
    });

    return Promise.all(tests.map(async (t: any) => {
      const hasResult = !!(await this.prisma.result.findFirst({ where: { testId: t.id, studentId, isDeleted: false } }));
      let retakeStatus: string | null = null;
      if (hasResult) {
        const retake = await this.prisma.retakeRequest.findFirst({ where: { testId: t.id, studentId }, orderBy: { requestedAt: 'desc' } });
        retakeStatus = retake ? retake.status : null;
      }
      return {
        id: t.id,
        title: t.title,
        duration: t.duration,
        questionCount: Array.isArray(t.questions) ? t.questions.length : 0,
        hasResult,
        retakeStatus,
      };
    }));
  }

  async getStudentTestById(testId: string, studentId: string) {
    const student = await this.prisma.student.findUnique({ where: { id: studentId } });
    const allGroupIds = [...new Set([student?.groupId, ...(student?.groupIds || [])].filter(Boolean))];

    const test = await this.prisma.test.findUnique({ where: { id: testId } });
    if (!test || test.isDeleted) throw new NotFoundException('Test topilmadi');
    if (!test.isStarted) throw new BadRequestException('Test hali boshlanmagan');

    // Access check
    const hasAccess = test.isPublic || allGroupIds.some((gid) => test.groupIds.includes(gid));
    if (!hasAccess) throw new ForbiddenException('Bu testga ruxsat yo\'q');

    // Already submitted?
    const existing = await this.prisma.result.findFirst({
      where: { testId, studentId, isDeleted: false },
    });
    if (existing) {
      const retake = await this.prisma.retakeRequest.findFirst({ where: { testId, studentId, status: 'approved' } });
      if (!retake) throw new ForbiddenException('Siz bu testni allaqachon yechdingiz. Qayta yechish so\'rov yuboring.');
    }

    const { questions, questionIds } = this.buildSession(test, studentId);
    const session = await this.prisma.testSession.create({
      data: { id: generateId(), testId: test.id, studentId, studentName: student?.fullName || '', questionIds },
    });

    return {
      sessionId: session.id,
      testId: test.id,
      title: test.title,
      duration: test.duration,
      questions: normalizeQuestionPayload(questions, { includeCorrect: false }),
    };
  }

  async submitStudentTest(testId: string, studentId: string, sessionId: string, answers: Array<{ questionId: number; optionIndex: number }>) {
    if (!sessionId) throw new BadRequestException('sessionId majburiy');

    const session = await this.prisma.testSession.findUnique({ where: { id: sessionId } });
    if (!session) throw new NotFoundException('Sessiya topilmadi');
    if (session.studentId !== studentId) throw new ForbiddenException('Ruxsat yo\'q');
    if (session.isSubmitted) throw new BadRequestException('Bu sessiya allaqachon topshirilgan');

    const test = await this.prisma.test.findUnique({ where: { id: testId } });
    if (!test) throw new NotFoundException('Test topilmadi');

    const { score, maxScore, correct, wrong, studentAnswers, percentage } = this.scoreSession(test, session, answers || []);
    await this.prisma.testSession.update({ where: { id: sessionId }, data: { isSubmitted: true } });

    // Mark approved retake as used
    const retake = await this.prisma.retakeRequest.findFirst({ where: { testId, studentId, status: 'approved' } });
    if (retake) await this.prisma.retakeRequest.update({ where: { id: retake.id }, data: { status: 'used' as any } });

    const result = await this.prisma.result.create({
      data: { id: generateId(), testId, studentId, studentName: session.studentName, totalScore: score, maxScore, correctAnswersCount: correct, wrongAnswersCount: wrong, studentAnswers, sessionId },
    });

    return { resultId: result.id, score, maxScore, percentage };
  }

  // ─── Results ────────────────────────────────────────────────────────────────

  async getMyResults(studentId: string) {
    const results = await this.prisma.result.findMany({
      where: { studentId, isDeleted: false },
      orderBy: { submittedAt: 'desc' },
    });

    return Promise.all(results.map(async (r) => {
      const test = r.testId ? await this.prisma.test.findUnique({ where: { id: r.testId }, select: { id: true, title: true, showAnswersToStudent: true } }) : null;
      return {
        ...r,
        score: r.totalScore,
        percentage: r.maxScore > 0 ? Math.round((r.totalScore / r.maxScore) * 100) : 0,
        createdAt: r.submittedAt,
        testId: r.testId,
        test: test ? { id: test.id, title: test.title } : null,
      };
    }));
  }

  async getResultById(resultId: string, studentId: string) {
    const result = await this.prisma.result.findUnique({ where: { id: resultId } });
    if (!result || result.isDeleted) throw new NotFoundException('Natija topilmadi');
    if (result.studentId && result.studentId !== studentId) throw new ForbiddenException('Ruxsat yo\'q');

    const test = result.testId ? await this.prisma.test.findUnique({ where: { id: result.testId }, select: { id: true, title: true, showAnswersToStudent: true, solutionFileUrl: true } }) : null;

    const answers = Array.isArray(result.studentAnswers) ? result.studentAnswers : [];

    return {
      ...result,
      score: result.totalScore,
      percentage: result.maxScore > 0 ? Math.round((result.totalScore / result.maxScore) * 100) : 0,
      createdAt: result.submittedAt,
      answers: test?.showAnswersToStudent ? answers : [],
      test: test ? { id: test.id, title: test.title, showAnswersToStudent: test.showAnswersToStudent, solutionFileUrl: test.solutionFileUrl || null } : null,
    };
  }

  async requestRetake(studentId: string, testId: string, comment?: string) {
    const existing = await this.prisma.retakeRequest.findFirst({ where: { studentId, testId, status: 'pending' } });
    if (existing) return { ok: true, msg: 'So\'rov allaqachon yuborilgan' };
    await this.prisma.retakeRequest.create({ data: { id: generateId(), studentId, testId, comment: comment?.trim() || '' } });
    return { ok: true, msg: 'Qayta yechish so\'rovi yuborildi' };
  }

  // ─── Profile ────────────────────────────────────────────────────────────────

  async getMe(studentId: string) {
    const student = await this.prisma.student.findUnique({
      where: { id: studentId },
      select: { id: true, fullName: true, username: true, groupId: true, groupIds: true, createdAt: true },
    });
    if (!student) throw new NotFoundException('Student topilmadi');

    const allGroupIds = [...new Set([student.groupId, ...(student.groupIds || [])].filter(Boolean))];

    const groups = await this.prisma.group.findMany({
      where: { id: { in: allGroupIds } },
      select: { id: true, name: true },
    });

    const primaryGroup = groups.find((g) => g.id === student.groupId);
    const resultsCount = await this.prisma.result.count({ where: { studentId, isDeleted: false } });

    return {
      ...student,
      groupName: primaryGroup?.name || '',
      groups,
      resultsCount,
    };
  }

  // ─── Leaderboard ─────────────────────────────────────────────────────────────

  async getLeaderboard(studentId: string) {
    const student = await this.prisma.student.findUnique({ where: { id: studentId } });
    if (!student) throw new NotFoundException('Student topilmadi');

    const groupStudents = await this.prisma.student.findMany({
      where: { groupId: student.groupId },
      select: { id: true, fullName: true },
    });

    const studentIds = groupStudents.map((s) => s.id);

    const results = await this.prisma.result.findMany({
      where: { studentId: { in: studentIds }, isDeleted: false },
      select: { studentId: true, totalScore: true, maxScore: true },
    });

    const map = new Map<string, { fullName: string; totalPct: number; count: number }>();
    for (const s of groupStudents) {
      map.set(s.id, { fullName: s.fullName, totalPct: 0, count: 0 });
    }
    for (const r of results) {
      if (!r.studentId) continue;
      const entry = map.get(r.studentId);
      if (!entry) continue;
      const pct = r.maxScore > 0 ? Math.round((r.totalScore / r.maxScore) * 100) : 0;
      entry.totalPct += pct;
      entry.count += 1;
    }

    return Array.from(map.entries())
      .map(([id, v]) => ({
        studentId: id,
        fullName: v.fullName,
        avgPct: v.count > 0 ? Math.round(v.totalPct / v.count) : 0,
        count: v.count,
        isMe: id === studentId,
      }))
      .sort((a, b) => b.avgPct - a.avgPct || b.count - a.count);
  }
}
