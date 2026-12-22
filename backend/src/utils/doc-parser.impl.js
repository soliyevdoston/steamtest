const mammoth = require("mammoth");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const SUPER_SUB_MAP = {
  "¹": "^1","²": "^2","³": "^3","⁴": "^4","⁵": "^5","⁶": "^6","⁷": "^7","⁸": "^8","⁹": "^9","⁰": "^0",
  "₁": "_1","₂": "_2","₃": "_3","₄": "_4","₅": "_5","₆": "_6","₇": "_7","₈": "_8","₉": "_9","₀": "_0",
};

const decodeHtmlEntities = (input = "") =>
  String(input || "").replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (full, entity) => {
    const key = String(entity || "").toLowerCase();
    if (key === "nbsp") return " ";
    if (key === "amp") return "&";
    if (key === "lt") return "<";
    if (key === "gt") return ">";
    if (key === "quot") return '"';
    if (key === "apos") return "'";
    if (key.startsWith("#x")) { const code = Number.parseInt(key.slice(2), 16); return Number.isFinite(code) ? String.fromCharCode(code) : full; }
    if (key.startsWith("#")) { const code = Number.parseInt(key.slice(1), 10); return Number.isFinite(code) ? String.fromCharCode(code) : full; }
    return full;
  });

const normalizeMathUnicode = (text = "") =>
  String(text || "").replace(/[¹²³⁴⁵⁶⁷⁸⁹⁰₁₂₃₄₅₆₇₈₉₀]/g, (token) => SUPER_SUB_MAP[token] || token);

const normalizeInputText = (text = "") =>
  normalizeMathUnicode(String(text || "").replace(/ /g, " ").replace(/﻿/g, "").replace(/[\u2028\u2029]/g, "\n").replace(/\r/g, "\n"));

const normalizeWhitespace = (value = "") => String(value || "").replace(/\s+/g, " ").trim();

const ensureUploadsDir = (uploadDir) => {
  const target = String(uploadDir || "").trim() || path.join(process.cwd(), "uploads");
  if (!fs.existsSync(target)) fs.mkdirSync(target, { recursive: true });
  return target;
};

const getImageExtension = (contentType = "") => {
  const n = String(contentType || "").toLowerCase();
  if (n.includes("png")) return "png";
  if (n.includes("jpeg") || n.includes("jpg")) return "jpg";
  if (n.includes("gif")) return "gif";
  if (n.includes("bmp")) return "bmp";
  if (n.includes("webp")) return "webp";
  if (n.includes("svg")) return "svg";
  return "png";
};

const buildImageToken = (src = "") => `[img:${String(src || "").trim()}]`;

// Converts <ol><li> to "1. text", <ul><li> to "• text" so question numbers survive HTML extraction.
const injectListNumbers = (html = "") => {
  const src = String(html || "");
  let result = "";
  let pos = 0;
  const stack = []; // stack of counters: -1 = unordered, >= 0 = ordered
  const tagRe = /<(\/?)(?:ol|ul|li)(\b[^>]*)>/gi;
  let m;
  while ((m = tagRe.exec(src)) !== null) {
    result += src.slice(pos, m.index);
    pos = m.index + m[0].length;
    const closing = m[1] === "/";
    const tag = m[0].replace(/<\/?/,"").split(/[\s>]/)[0].toLowerCase();
    if (!closing && tag === "ol") { stack.push(0); }
    else if (!closing && tag === "ul") { stack.push(-1); }
    else if (closing && (tag === "ol" || tag === "ul")) { stack.pop(); result += "\n"; }
    else if (!closing && tag === "li") {
      if (stack.length > 0 && stack[stack.length - 1] !== -1) {
        stack[stack.length - 1]++;
        result += "\n" + stack[stack.length - 1] + ". ";
      } else {
        result += "\n• ";
      }
    } else if (closing && tag === "li") {
      result += "\n";
    }
  }
  result += src.slice(pos);
  return result;
};

// IMPROVEMENT 1: Bold/italic option markers from Word formatting.
// <strong>A) text</strong> or <em>B) text</em> → mark as correct with * prefix.
const htmlToPlainWithMedia = (html = "") => {
  let value = String(html || "");
  value = value.replace(/<style[\s\S]*?<\/style>/gi, " ");
  value = value.replace(/<script[\s\S]*?<\/script>/gi, " ");
  value = value.replace(/<img\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>/gi, (_, src) => ` ${buildImageToken(src)} `);
  value = injectListNumbers(value);

  // Bold/italic wrapping the entire option (letter + text) → mark as correct
  value = value.replace(
    /<(?:strong|b)\b[^>]*>\s*([+*#]?[A-Za-zА-Яа-яЁё])\s*[\)\.\:\-]\s*([\s\S]*?)<\/(?:strong|b)>/gi,
    (_, letter, rest) => ` *${letter}) ${rest.replace(/<[^>]+>/g, " ")} `
  );
  value = value.replace(
    /<(?:em|i)\b[^>]*>\s*([+*#]?[A-Za-zА-Яа-яЁё])\s*[\)\.\:\-]\s*([\s\S]*?)<\/(?:em|i)>/gi,
    (_, letter, rest) => ` *${letter}) ${rest.replace(/<[^>]+>/g, " ")} `
  );
  // Bold/italic on option text only: A) <strong>text</strong> → trailing marker
  value = value.replace(
    /([A-Za-zА-Яа-яЁё])\s*[\)\.\:\-]\s*<(?:strong|b|em|i)\b[^>]*>([^<]+)<\/(?:strong|b|em|i)>/gi,
    (_, letter, text) => ` ${letter}) ${normalizeWhitespace(text)}* `
  );
  // Strip remaining formatting tags (content kept)
  value = value.replace(/<\/?(strong|em|b|i|u|s|mark|span)\b[^>]*>/gi, " ");

  value = value.replace(/<\s*br\s*\/?\s*>/gi, "\n");
  value = value.replace(/<\s*\/\s*(p|div|li|h\d|tr|table|ul|ol)\s*>/gi, "\n");
  value = value.replace(/<[^>]+>/g, " ");
  value = decodeHtmlEntities(value);
  return value.split(/\n+/).map((line) => normalizeWhitespace(line)).filter(Boolean).join("\n");
};

const saveDocxImage = async (image, options = {}) => {
  const mode = String(options.imageMode || "public_url").toLowerCase();
  const base64 = await image.read("base64");
  if (mode === "data_uri") { const contentType = String(image.contentType || "image/png"); return `data:${contentType};base64,${base64}`; }
  const uploadDir = ensureUploadsDir(options.uploadDir);
  const ext = getImageExtension(image.contentType || "");
  const fileName = `docx-${Date.now().toString(36)}-${crypto.randomBytes(5).toString("hex")}.${ext}`;
  const absPath = path.join(uploadDir, fileName);
  fs.writeFileSync(absPath, Buffer.from(base64, "base64"));
  const publicPath = `/uploads/${fileName}`;
  const baseUrl = String(options.baseUrl || "").replace(/\/+$/, "");
  return baseUrl ? `${baseUrl}${publicPath}` : publicPath;
};

const CYRILLIC_OPTION_TO_LATIN = { А:"A",Б:"B",В:"C",Г:"D",Д:"E",Е:"F",Ж:"G",З:"H",И:"I",К:"K",Л:"L",М:"M",Н:"N",О:"O",П:"P",Р:"R",С:"S",Т:"T",У:"U",Ф:"F",Х:"X",Ч:"CH" };

const normalizeOptionLabel = (value = "") => {
  const token = normalizeWhitespace(value).replace(/^[+*#\(\[\{<\s]+/, "").replace(/[)\]\}>.,;:!?\s]+$/g, "").toUpperCase();
  if (!token) return "";
  if (CYRILLIC_OPTION_TO_LATIN[token]) return CYRILLIC_OPTION_TO_LATIN[token];
  if (/^\d+$/.test(token)) { const index = Number.parseInt(token, 10) - 1; if (Number.isFinite(index) && index >= 0 && index < 26) return String.fromCharCode(65 + index); }
  return token;
};

// IMPROVEMENT 2: Extended answer key pair detection.
// Handles: 1-A, 1=A, 1:A, 1.A, 1/A, 1(A), 1[A], (1)A, [1]A, 1 A
const parseAnswerPairsFromText = (text = "", answerMap = new Map()) => {
  const source = normalizeInputText(text).replace(/[–—−]/g, "-").replace(/[''ʼ`]/g, "'");
  let pairsCount = 0;
  const registerPair = (qNumberRaw, optionRaw) => {
    const qNum = Number.parseInt(String(qNumberRaw || "").trim(), 10);
    const normalizedOption = normalizeOptionLabel(optionRaw);
    if (!Number.isFinite(qNum) || !normalizedOption) return;
    if (!answerMap.has(qNum)) { answerMap.set(qNum, normalizedOption); pairsCount += 1; }
  };

  // 1-A  1=A  1:A  1.A  1/A
  for (const m of source.matchAll(/(^|[\s,;|(])(\d{1,3})\s*[-=:\.\/]\s*([A-Za-zА-Яа-яЁё])/g))
    registerPair(m[2], m[3]);
  // 1(A)  1[A]
  for (const m of source.matchAll(/(^|[\s,;|])(\d{1,3})\s*[\(\[]\s*([A-Za-zА-Яа-яЁё])\s*[\)\]]/g))
    registerPair(m[2], m[3]);
  // (1)A  [1]A
  for (const m of source.matchAll(/(^|[\s,;|])[\(\[]\s*(\d{1,3})\s*[\)\]]\s*([A-Za-zА-Яа-яЁё])/g))
    registerPair(m[2], m[3]);

  if (pairsCount > 0) return pairsCount;

  // Loose: 1 A (space-separated)
  for (const m of source.matchAll(/(^|[\s,;|])(\d{1,3})\s+([A-Za-zА-Яа-яЁё])(?=$|[\s,;|])/g))
    registerPair(m[2], m[3]);

  return pairsCount;
};

// IMPROVEMENT 3: Compact answer sequence "ABCDBACDA..." (all letters in a row).
// Used in some Uzbek test formats: a line of only A/B/C/D letters = answers for Q1,Q2,...
const parseCompactAnswerSequence = (text = "", answerMap = new Map()) => {
  const clean = normalizeWhitespace(text).toUpperCase().replace(/\s+/g, "");
  if (clean.length < 3) return 0;
  // Must be purely option letters (Latin A-D or Cyrillic А-Г or digits 1-4)
  if (!/^[ABCDАБВГ1234]+$/.test(clean)) return 0;
  let count = 0;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const letter = CYRILLIC_OPTION_TO_LATIN[ch] || ch;
    const mapped = /^\d$/.test(letter) ? String.fromCharCode(64 + Number(letter)) : letter;
    if (/^[A-D]$/.test(mapped) && !answerMap.has(i + 1)) {
      answerMap.set(i + 1, mapped);
      count++;
    }
  }
  return count >= 3 ? count : 0;
};

const splitLineByInlineOptions = (line = "") => {
  const source = normalizeWhitespace(line);
  if (!source) return [];
  const optionPrefixRegex = /(^|\s)([+*#]?[A-Za-zА-Яа-яЁё])\s*[\)\.\:\-]\s*/g;
  const starts = [];
  let match = optionPrefixRegex.exec(source);
  while (match) { const start = Number(match.index || 0) + String(match[1] || "").length; starts.push(start); match = optionPrefixRegex.exec(source); }
  const uniqueStarts = Array.from(new Set(starts)).sort((a, b) => a - b);
  if (uniqueStarts.length === 0) return [source];
  if (uniqueStarts.length === 1 && uniqueStarts[0] === 0) return [source];
  const parts = [];
  const head = normalizeWhitespace(source.slice(0, uniqueStarts[0]));
  if (head && !/^[•●▪▫◦·\-–—]+$/.test(head)) parts.push(head);
  for (let i = 0; i < uniqueStarts.length; i += 1) {
    const start = uniqueStarts[i];
    const end = i + 1 < uniqueStarts.length ? uniqueStarts[i + 1] : source.length;
    const segment = normalizeWhitespace(source.slice(start, end));
    if (segment) parts.push(segment);
  }
  return parts.length ? parts : [source];
};

const expandCompoundQuestionLines = (lines = []) =>
  (Array.isArray(lines) ? lines : []).flatMap((line) => splitLineByInlineOptions(line)).map((line) => normalizeWhitespace(line)).filter(Boolean);

// IMPROVEMENT 4: Extended answer table header detection.
// Recognizes many Uzbek/Russian/English header variants and compact sequences.
const collectAnswerMap = (linesForQuestions = []) => {
  const answerMap = new Map();
  const tableHeaders = [
    "SAVOL №","SAVOL NO","TO'G'RI JAVOB","JAVOBLAR","KALITLAR","ANSWERS","KEYS",
    "JAVOB KALITI","TEST KALITI","TO'G'RI JAVOBLAR","TEST JAVOBLARI",
    "JAVOBLAR JADVALI","KALITLAR JADVALI","JAVOB VARIANTLARI",
    "KALIT","JAVOB","ANSWER KEY","ANSWER KEYS","ПРАВИЛЬНЫЕ ОТВЕТЫ","ОТВЕТЫ",
  ];
  let tableSelectedIndex = -1;

  for (let i = linesForQuestions.length - 1; i >= 0; i -= 1) {
    const raw = String(linesForQuestions[i] || "");
    const line = raw.toUpperCase().replace(/[''ʼ`]/g, "'").replace(/[:;]/g, "").trim();
    const isLikelyHeader = (
      (
        (line.includes("SAVOL") && (line.includes("№") || line.includes("NO") || line.includes("JAVOB"))) ||
        (line.includes("TO'G'RI") && line.includes("JAVOB")) ||
        (line.includes("TOG'RI") && line.includes("JAVOB")) ||
        (line.includes("TOGRI") && line.includes("JAVOB")) ||
        line.includes("KALITI") ||
        line.includes("KALIT") ||
        tableHeaders.some((h) => line === h) ||
        ["JAVOBLAR","KALITLAR","ANSWERS","KEYS","JAVOB","KALIT","ANSWER"].some(
          (h) => line.startsWith(h) && line.length < 32
        )
      ) && line.length < 70
    );
    if (!isLikelyHeader) continue;
    tableSelectedIndex = i;
    while (i > 0) {
      const prevLine = String(linesForQuestions[i - 1] || "").toUpperCase().replace(/[''ʼ`]/g, "'").replace(/[:;]/g, "").trim();
      const isCont =
        (prevLine.includes("SAVOL") && (prevLine.includes("№") || prevLine.includes("NO"))) ||
        (prevLine.includes("TO'G'RI") && prevLine.includes("JAVOB")) ||
        (prevLine.includes("TOG'RI") && prevLine.includes("JAVOB")) ||
        (prevLine.includes("TOGRI") && prevLine.includes("JAVOB"));
      if (!isCont) break;
      i -= 1; tableSelectedIndex = i;
    }
    break;
  }

  if (tableSelectedIndex !== -1) {
    parseAnswerPairsFromText(String(linesForQuestions[tableSelectedIndex] || ""), answerMap);
    for (let i = tableSelectedIndex + 1; i < linesForQuestions.length; i += 1) {
      const line = String(linesForQuestions[i] || "");
      if (line.toLowerCase().includes("testni yakunlash")) break;
      // Try pair parsing first, then compact sequence
      if (parseAnswerPairsFromText(line, answerMap) === 0) {
        parseCompactAnswerSequence(line, answerMap);
      }
    }
    if (answerMap.size === 0) return { tableSelectedIndex: -1, answerMap };
    return { tableSelectedIndex, answerMap };
  }

  // No header found — scan tail (last 12 lines) for loose answer pairs or compact sequence
  const tailStart = Math.max(linesForQuestions.length - 12, 0);
  const tailMap = new Map();
  let parsedPairs = 0;
  for (let i = tailStart; i < linesForQuestions.length; i += 1) {
    const line = String(linesForQuestions[i] || "");
    const got = parseAnswerPairsFromText(line, tailMap);
    if (got === 0) parseCompactAnswerSequence(line, tailMap);
    parsedPairs += tailMap.size;
  }
  if (tailMap.size >= 3) return { tableSelectedIndex: tailStart, answerMap: tailMap };
  return { tableSelectedIndex, answerMap };
};

const cleanupQuestions = (questions = []) =>
  questions.map((question, index) => {
    const extractImageMeta = (value = "") => {
      const source = String(value || "");
      const match = source.match(/\[img:([^\]]+)\]/i);
      if (!match) return { text: normalizeWhitespace(source), imageUrl: "" };
      return { text: normalizeWhitespace(source.replace(match[0], "")), imageUrl: normalizeWhitespace(match[1]) };
    };
    const questionMedia = extractImageMeta(question?.text || "");
    const cleanedQuestionText = normalizeWhitespace(String(questionMedia.text || "").replace(/^(?:Savol\s*\d+\s*[:\.\)\-]\s*|Q\s*\d+\s*[:\.\)\-]\s*|#\s*\d+\s*[:\.\)\-]?\s*|\d+\s*[\)\.\-:]\s*)/i, ""));
    const cleanedOptions = (Array.isArray(question?.options) ? question.options : []).map((option) => {
      const optionMedia = extractImageMeta(option?.text || "");
      return { text: normalizeWhitespace(optionMedia.text || ""), imageUrl: normalizeWhitespace(optionMedia.imageUrl || ""), isCorrect: Boolean(option?.isCorrect), letter: normalizeWhitespace(option?.letter || "") };
    }).filter((option) => option.text || option.imageUrl);
    const correctedOptions = cleanedOptions.map((option) => ({ text: option.text || (option.imageUrl ? buildImageToken(option.imageUrl) : ""), imageUrl: option.imageUrl || "", isCorrect: option.isCorrect }));
    const hasCorrect = correctedOptions.some((option) => option.isCorrect);
    if (!hasCorrect && correctedOptions.length) correctedOptions[0].isCorrect = true;
    return { id: Number.isFinite(Number(question?.id)) ? Number(question.id) : index + 1, text: cleanedQuestionText || (questionMedia.imageUrl ? buildImageToken(questionMedia.imageUrl) : ""), imageUrl: questionMedia.imageUrl || "", points: Number.isFinite(Number(question?.points)) ? Number(question.points) : 2, section: question?.section === "reading" ? "reading" : "general", options: correctedOptions };
  }).filter((question) => (question.text || question.imageUrl) && question.options.length >= 2);

const scoreParsedData = (parsed = {}) => {
  const questions = Array.isArray(parsed?.questions) ? parsed.questions : [];
  const imageCount = questions.reduce((sum, question) => { const qi = (String(question?.text || "").match(/\[img:/gi) || []).length; const oi = (question.options || []).reduce((os, option) => os + (String(option?.text || "").match(/\[img:/gi) || []).length, 0); return sum + qi + oi; }, 0);
  const optionCount = questions.reduce((sum, question) => sum + (Array.isArray(question.options) ? question.options.length : 0), 0);
  return questions.length * 100 + imageCount * 15 + optionCount;
};

const coreUniversalParser = (rawText, initialReadingText = null) => {
  const garbageHeaders = ["宣","OSONTESTOL.UZ","ASOSIY","TESTLAR","SOZLAMALAR","SINOV","STUDENT","CHIQISH","QIDIRUV","O'QUVCHI PANELI","TESTNI YAKUNLASH"];
  const rawLines = normalizeInputText(rawText).split("\n").map((line) => normalizeWhitespace(line));
  let readingText = initialReadingText;
  const linesForQuestions = [];
  let isReading = false;
  for (const line of rawLines) {
    if (!line) continue;
    const upper = line.toUpperCase();
    if (upper.includes("READING TEXT")) { isReading = true; continue; }
    if (isReading) {
      const looksLikeQuestionStart = /^(\d+)[\.\)\-:\s]/.test(line) || line.startsWith("#") || upper.startsWith("SAVOL") || /^Q\s*\d+/i.test(line);
      if (!looksLikeQuestionStart) { readingText = `${readingText ? `${readingText} ` : ""}${line}`.trim(); continue; }
      isReading = false;
    }
    if (garbageHeaders.some((header) => upper === header || (line.length < 20 && upper.includes(header)))) continue;
    linesForQuestions.push(line);
  }

  const { tableSelectedIndex, answerMap } = collectAnswerMap(linesForQuestions);
  const candidateLines = tableSelectedIndex === -1 ? linesForQuestions : linesForQuestions.slice(0, tableSelectedIndex);
  const parsingLines = expandCompoundQuestionLines(candidateLines);

  const questionMarkers = [
    { kind: "hash", explicit: true, regex: /^\s*#\s*(.+)/, textIdx: 1 },
    { kind: "q", explicit: true, regex: /^\s*Q\s*(\d+)\s*[:\.\)\-]?\s*(.*)/i, idIdx: 1, textIdx: 2 },
    { kind: "savol", explicit: true, regex: /^\s*Savol\s*(\d+)\s*[:\.\)\-]?\s*(.*)/i, idIdx: 1, textIdx: 2 },
    { kind: "num-savol", explicit: true, regex: /^\s*(\d+)\s*[-–—]?\s*Savol\s*[:\.\)\-]?\s*(.*)/i, idIdx: 1, textIdx: 2 },
    { kind: "numeric", explicit: false, regex: /^\s*(\d+)\s*[\.\)\-:]\s*(.*)/, idIdx: 1, textIdx: 2 },
    { kind: "numeric-only", explicit: false, regex: /^\s*(\d+)$/, idIdx: 1, textIdx: null },
  ];

  // Option prefixes: A) A. A: A- *A) +A) А) Б) В) Г) •A) with optional bullet
  const optionPrefixRegex = /^\s*(?:[•●▪▫◦·\-–—]\s*)?[\(\[]?([+*#]?[A-Za-zА-Яа-яЁё])[\)\]]?(?:\s*[\.\:\-]\s*|\s+)(.*)$/;

  // IMPROVEMENT 5: Inline answer marker regex.
  // Matches: "Javob: B", "To'g'ri javob: C", "Javob=A", "Ans: D"
  const inlineAnswerRegex = /^(?:to['']?g['']?ri\s+)?(?:javob|answer|ans)\s*[:=\-\.]\s*([A-Za-zА-Яа-яЁё1-4])/i;

  const pointsRegex = /^\s*(?:\d+\s*)?(?:ball(?:lar)?|bal(?:lar)?|point(?:s)?)\b/i;

  const questions = [];
  let currentQuestion = null;
  let currentOption = null;
  let isCollectingOptions = false;

  for (let index = 0; index < parsingLines.length; index += 1) {
    const line = parsingLines[index];
    if (pointsRegex.test(line)) { isCollectingOptions = true; continue; }

    // IMPROVEMENT 5: Inline answer marker after options are collected
    if (currentQuestion && currentQuestion.options.length > 0) {
      const inlineAns = line.match(inlineAnswerRegex);
      if (inlineAns) {
        const correctLetter = normalizeOptionLabel(inlineAns[1]);
        if (correctLetter) {
          currentQuestion.options.forEach((opt) => { opt.isCorrect = opt.letter === correctLetter; });
        }
        continue;
      }
    }

    let matchedQuestion = null;
    for (const marker of questionMarkers) { const match = line.match(marker.regex); if (match) { matchedQuestion = { marker, match }; break; } }

    if (matchedQuestion) {
      const { marker, match } = matchedQuestion;
      const parsedQuestionId = marker.idIdx ? Number.parseInt(match[marker.idIdx], 10) : NaN;
      const questionId = Number.isFinite(parsedQuestionId) ? parsedQuestionId : questions.length + 1;
      const markerText = marker.textIdx ? normalizeWhitespace(match[marker.textIdx] || "") : "";
      const currentQuestionId = Number.isFinite(Number(currentQuestion?.id)) ? Number(currentQuestion?.id) : NaN;
      const expectedNextId = Number.isFinite(currentQuestionId) ? currentQuestionId + 1 : NaN;
      const isValidNumericTransition = Number.isFinite(expectedNextId) && questionId === expectedNextId;
      const looksLikeStandaloneQuestionLine = marker.explicit || marker.kind === "numeric-only" || markerText.length >= 6 || /[?؟]/.test(markerText) || /\b(qaysi|nima|kim|qancha|necha|which|what|who|how)\b/i.test(markerText);
      // Section-header fix: "22. Topic title" (no options) followed by real Q1..Q10 → restart
      const isBackwardRestart = currentQuestion && currentQuestion.options.length === 0 && Number.isFinite(questionId) && Number.isFinite(currentQuestionId) && questionId < currentQuestionId && currentQuestionId - questionId >= 5;
      const canStartNewQuestion = !currentQuestion || marker.explicit || isBackwardRestart || (currentQuestion.options.length >= 2 && questionId > currentQuestionId) || (currentQuestion.options.length === 0 && isValidNumericTransition && looksLikeStandaloneQuestionLine);

      // IMPROVEMENT 6: Numbered options guard.
      // If we're inside a question with no options yet and see a small number that
      // matches the next expected option index (1 for first), it's a numbered option, not a new question.
      // Skip guard on backward restart (section header followed by real Q1).
      if (matchedQuestion && marker.kind === "numeric" && currentQuestion && currentQuestion.options.length < 10 && !isBackwardRestart) {
        const optIdx = Number.parseInt(match[marker.idIdx], 10);
        if (optIdx >= 1 && optIdx <= 10 && optIdx === currentQuestion.options.length + 1) {
          const letter = String.fromCharCode(64 + optIdx);
          const optText = normalizeWhitespace(match[marker.textIdx] || "");
          // Don't treat as numbered option if it looks like a standalone question
          const looksLikeQuestion = optText.length >= 20 || /[?؟]/.test(optText) || /\b(qaysi|nima|kim|qancha|necha|which|what|who|how)\b/i.test(optText);
          if (optText.length > 0 && !looksLikeQuestion) {
            const isCorrect = answerMap.has(currentQuestion.id)
              ? letter === normalizeOptionLabel(answerMap.get(currentQuestion.id))
              : false;
            currentOption = { text: optText, isCorrect, letter };
            currentQuestion.options.push(currentOption);
            continue;
          }
        }
      }

      if (currentQuestion && !canStartNewQuestion && !isCollectingOptions) { currentQuestion.text = normalizeWhitespace(`${currentQuestion.text} ${line}`); continue; }
      if (currentQuestion) questions.push(currentQuestion);
      currentQuestion = { id: questionId, text: marker.textIdx ? normalizeWhitespace(match[marker.textIdx] || "") : "", options: [], points: 2, section: readingText ? "reading" : "general" };
      currentOption = null; isCollectingOptions = false; continue;
    }

    const optionMatch = line.match(optionPrefixRegex);
    if (optionMatch && currentQuestion) {
      const letterToken = optionMatch[1];
      const bareLetter = normalizeOptionLabel(letterToken);
      const hasCorrectMarker = /[+*]/.test(letterToken);
      let optionTextRaw = normalizeWhitespace(optionMatch[2] || "");
      // Detect embedded next-question number inside option text: "89 4. Question text..."
      let embeddedNextQuestion = null;
      if (Number.isFinite(currentQuestion.id)) {
        const nextQNum = currentQuestion.id + 1;
        const embRe = new RegExp('^(.+?)\\s+' + nextQNum + '\\.\\s+(.{10,})$');
        const embMatch = optionTextRaw.match(embRe);
        if (embMatch && normalizeWhitespace(embMatch[1])) {
          optionTextRaw = normalizeWhitespace(embMatch[1]);
          embeddedNextQuestion = { id: nextQNum, text: normalizeWhitespace(embMatch[2]) };
        }
      }
      const trailingCorrectMarkerMatch = optionTextRaw.match(/^(.*?)(?:\s*([*+]))$/);
      const hasTrailingCorrectMarker = Boolean(trailingCorrectMarkerMatch && trailingCorrectMarkerMatch[2]);
      const optionText = normalizeWhitespace(hasTrailingCorrectMarker ? trailingCorrectMarkerMatch[1] || "" : optionTextRaw);
      if (!bareLetter && currentQuestion.options.length === 0 && line.length > 10 && !isCollectingOptions) { currentQuestion.text = normalizeWhitespace(`${currentQuestion.text} ${line}`); continue; }
      let isCorrect = hasCorrectMarker || hasTrailingCorrectMarker;
      if (answerMap.has(currentQuestion.id)) isCorrect = bareLetter === normalizeOptionLabel(answerMap.get(currentQuestion.id));
      currentOption = { text: optionText, isCorrect, letter: bareLetter };
      currentQuestion.options.push(currentOption);
      if (embeddedNextQuestion) {
        questions.push(currentQuestion);
        currentQuestion = { id: embeddedNextQuestion.id, text: embeddedNextQuestion.text, options: [], points: 2, section: readingText ? "reading" : "general" };
        currentOption = null; isCollectingOptions = false;
      }
      continue;
    }

    // IMPROVEMENT 6: Numbered options fallback (1. var  2. var  3. var  4. var)
    // Only activates if inside a question and number is sequential to existing options
    if (currentQuestion && !isCollectingOptions) {
      const numOptMatch = line.match(/^\s*(\d{1,2})\s*[\)\.\-]\s*(.+)/);
      if (numOptMatch) {
        const optIdx = Number.parseInt(numOptMatch[1], 10);
        if (optIdx >= 1 && optIdx <= 10 && optIdx === currentQuestion.options.length + 1) {
          const letter = String.fromCharCode(64 + optIdx);
          const optText = normalizeWhitespace(numOptMatch[2]);
          const isCorrect = answerMap.has(currentQuestion.id)
            ? letter === normalizeOptionLabel(answerMap.get(currentQuestion.id))
            : false;
          currentOption = { text: optText, isCorrect, letter };
          currentQuestion.options.push(currentOption);
          continue;
        }
      }
    }

    if (!currentQuestion) continue;
    if (!currentQuestion.text) { currentQuestion.text = line; continue; }
    if (isCollectingOptions && currentQuestion.options.length < 4) {
      const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
      const letter = letters[currentQuestion.options.length];
      const byMap = answerMap.has(currentQuestion.id) && letter === normalizeOptionLabel(answerMap.get(currentQuestion.id));
      currentOption = { text: line, isCorrect: Boolean(byMap), letter };
      currentQuestion.options.push(currentOption); continue;
    }
    if (currentOption) { currentOption.text = normalizeWhitespace(`${currentOption.text} ${line}`); continue; }
    currentQuestion.text = normalizeWhitespace(`${currentQuestion.text} ${line}`);
  }
  if (currentQuestion) questions.push(currentQuestion);
  return { questions: cleanupQuestions(questions), readingText: readingText ? normalizeWhitespace(readingText) : null };
};

const preprocessMarkdown = (text = "") => {
  let v = String(text || "");
  // Unescape markdown escaped chars: \) \( \. \- \* \[ \] etc.
  v = v.replace(/\\([)\(.:\-*\[\]_#])/g, "$1");
  // Remove markdown bold/italic markers (**, __, *, _) around option letters/numbers
  v = v.replace(/\*{1,2}([A-Za-zА-Яа-яЁё0-9])\*{1,2}\s*([)\.\:\-])/g, "$1$2");
  v = v.replace(/_{1,2}([A-Za-zА-Яа-яЁё0-9])_{1,2}\s*([)\.\:\-])/g, "$1$2");
  // Remove bold/italic around question numbers: **1.** or **1)** → "1."
  v = v.replace(/\*{1,2}(\d+)\*{1,2}\s*([)\.\:\-])/g, "$1$2");
  // Strip remaining ** / __ bold markers (keep text)
  v = v.replace(/\*{1,3}([^*\n]+)\*{1,3}/g, "$1");
  v = v.replace(/_{1,3}([^_\n]+)_{1,3}/g, "$1");
  // Markdown headers "# text" or "## text" → "text"
  v = v.replace(/^#{1,6}\s+/gm, "");
  // Markdown table separators |---|---| → remove
  v = v.replace(/^\|?[\s\-:|]+\|[\s\-:|]*\|?$/gm, "");
  // Markdown table rows: "| cell1 | cell2 |" → "cell1\ncell2"
  v = v.replace(/^\|(.+)\|$/gm, (_, inner) => inner.split("|").map((c) => c.trim()).filter(Boolean).join("\n"));
  // Markdown code fences
  v = v.replace(/^```[^\n]*\n?/gm, "").replace(/^```$/gm, "");
  return v;
};

exports.parseRawText = (text = "") => coreUniversalParser(preprocessMarkdown(text));

exports.parseDocxV2 = async (filePath, options = {}) => {
  let extractedRaw = ""; let convertedHtml = ""; const warnings = [];
  try { const rawResult = await mammoth.extractRawText({ path: filePath }); extractedRaw = normalizeInputText(rawResult?.value || ""); (rawResult?.messages || []).forEach((msg) => warnings.push(String(msg?.message || ""))); } catch (error) { warnings.push(`extractRawText failed: ${error.message}`); }
  try {
    const htmlResult = await mammoth.convertToHtml({ path: filePath }, { convertImage: mammoth.images.imgElement((image) => saveDocxImage(image, { uploadDir: options.uploadDir, baseUrl: options.baseUrl, imageMode: options.imageMode || "public_url" }).then((src) => ({ src }))) });
    convertedHtml = htmlToPlainWithMedia(htmlResult?.value || "");
    (htmlResult?.messages || []).forEach((msg) => warnings.push(String(msg?.message || "")));
  } catch (error) { warnings.push(`convertToHtml failed: ${error.message}`); }
  if (!extractedRaw && !convertedHtml) throw new Error("Word faylni o'qib bo'lmadi. Faylni qayta saqlab yuklang.");
  const parsedFromRaw = extractedRaw ? coreUniversalParser(extractedRaw) : { questions: [], readingText: null };
  const parsedFromHtml = convertedHtml ? coreUniversalParser(convertedHtml) : { questions: [], readingText: null };
  const scoreRaw = scoreParsedData(parsedFromRaw); const scoreHtml = scoreParsedData(parsedFromHtml);
  const selected = scoreHtml > scoreRaw ? parsedFromHtml : parsedFromRaw;
  if (!Array.isArray(selected.questions) || selected.questions.length === 0) throw new Error("Word fayl ichidan savollar topilmadi.");
  return { questions: cleanupQuestions(selected.questions), readingText: selected.readingText || null, warnings };
};
