import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Clock, Flag, RotateCcw, X } from 'lucide-react';

const BANK_URL = '/data/bank_soal_unar_audited.json';
const BEST_SCORE_KEY = 'unar_qso_best_scores_v2';
const HISTORY_KEY = 'unar_qso_history_v2';
const PANCASILA_CAT = 'Pancasila & UUD 1945';
const MAX_PANCASILA = 8;
const EXAM_SIZE = 90;
const EXAM_DURATION_SEC = 90 * 60;

type CatLevel = 'siaga' | 'penggalang' | 'penegak';

interface BankQuestion {
  id: string;
  level: CatLevel;
  category: string;
  question: string;
  options: [string, string, string, string];
  answer: number;
  explanation: string;
  diagram?: string;
}

interface LevelRule {
  id: CatLevel;
  name: string;
  prefixes: string;
  passingPct: number;
  minCorrect: number;
  note: string;
}

const LEVEL_RULES: Record<CatLevel, LevelRule> = {
  siaga: {
    id: 'siaga',
    name: 'Siaga',
    prefixes: 'YD / YG',
    passingPct: 60,
    minCorrect: 54,
    note: 'Paket acak 90 soal (maks. 8 Pancasila di awal) sesuai komposisi UNAR Siaga.'
  },
  penggalang: {
    id: 'penggalang',
    name: 'Penggalang',
    prefixes: 'YC / YF',
    passingPct: 65,
    minCorrect: 59,
    note: 'Paket acak 90 soal (maks. 8 Pancasila di awal) sesuai komposisi UNAR Penggalang.'
  },
  penegak: {
    id: 'penegak',
    name: 'Penegak',
    prefixes: 'YB / YE',
    passingPct: 70,
    minCorrect: 63,
    note: 'Bank soal Penegak sedang dalam tahap perbaikan sehingga ujian belum dapat dimulai.'
  }
};

interface CategoryStat {
  category: string;
  correct: number;
  total: number;
  pct: number;
}

interface ExamAttempt {
  id: string;
  level: CatLevel;
  finishedAt: string;
  durationUsedSec: number;
  correct: number;
  total: number;
  scorePct: number;
  passed: boolean;
  categoryStats: CategoryStat[];
  questions: BankQuestion[];
  answers: Record<string, number>;
}

type BestScores = Partial<Record<CatLevel, number>>;
type ReviewFilter = 'semua' | 'salah' | 'benar';

function shuffleArray<T>(items: T[]): T[] {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildExamPackage(levelQuestions: BankQuestion[]): BankQuestion[] {
  if (levelQuestions.length === 0) return [];
  const target = Math.min(EXAM_SIZE, levelQuestions.length);

  const byCat = new Map<string, BankQuestion[]>();
  for (const q of levelQuestions) {
    const bucket = byCat.get(q.category) || [];
    bucket.push(q);
    byCat.set(q.category, bucket);
  }

  for (const [cat, list] of byCat) {
    byCat.set(cat, shuffleArray(list));
  }

  const pancasilaPool = byCat.get(PANCASILA_CAT) || [];
  const pancasilaTake = Math.min(MAX_PANCASILA, pancasilaPool.length, target);
  const selectedPancasila = pancasilaPool.slice(0, pancasilaTake);

  const otherCats = Array.from(byCat.keys()).filter((c) => c !== PANCASILA_CAT);
  const otherPicked: BankQuestion[] = [];
  let needed = target - selectedPancasila.length;

  // Round-robin balanced pick across non-Pancasila categories
  const pointers = new Map<string, number>();
  for (const c of otherCats) pointers.set(c, 0);

  while (needed > 0 && otherCats.length > 0) {
    let progressed = false;
    for (const c of otherCats) {
      if (needed <= 0) break;
      const list = byCat.get(c) || [];
      const ptr = pointers.get(c) || 0;
      if (ptr < list.length) {
        otherPicked.push(list[ptr]);
        pointers.set(c, ptr + 1);
        needed -= 1;
        progressed = true;
      }
    }
    if (!progressed) break;
  }

  // Keep Pancasila sorted first, shuffle remaining categories for natural exam flow
  return [...selectedPancasila, ...shuffleArray(otherPicked)];
}

function computeCategoryStats(questions: BankQuestion[], answers: Record<string, number>): CategoryStat[] {
  const map = new Map<string, { correct: number; total: number }>();
  for (const q of questions) {
    const entry = map.get(q.category) || { correct: 0, total: 0 };
    entry.total += 1;
    if (answers[q.id] === q.answer) entry.correct += 1;
    map.set(q.category, entry);
  }
  const order = [PANCASILA_CAT, 'Radio Regulation', 'Teknik Radio', 'Bahasa Inggris / Kode Q'];
  return Array.from(map.entries())
    .map(([category, v]) => ({
      category,
      correct: v.correct,
      total: v.total,
      pct: v.total ? Math.round((v.correct / v.total) * 100) : 0
    }))
    .sort((a, b) => {
      const ia = order.indexOf(a.category);
      const ib = order.indexOf(b.category);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
}

function formatClock(sec: number): string {
  const clamped = Math.max(0, sec);
  const h = Math.floor(clamped / 3600);
  const m = Math.floor((clamped % 3600) / 60);
  const s = clamped % 60;
  if (h > 0) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function loadBestScores(): BestScores {
  try {
    const raw = JSON.parse(localStorage.getItem(BEST_SCORE_KEY) || '{}');
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
}

function loadHistory(): ExamAttempt[] {
  try {
    const raw = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    if (!Array.isArray(raw)) return [];
    return raw.slice(0, 12);
  } catch {
    return [];
  }
}

export function CatSimulator() {
  const [bank, setBank] = useState<BankQuestion[]>([]);
  const [bankLoading, setBankLoading] = useState(true);
  const [bankError, setBankError] = useState<string | null>(null);

  const [level, setLevel] = useState<CatLevel>('siaga');
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [examQuestions, setExamQuestions] = useState<BankQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [remainingSec, setRemainingSec] = useState(EXAM_DURATION_SEC);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('semua');
  const [activeAttempt, setActiveAttempt] = useState<ExamAttempt | null>(null);
  const [bestScores, setBestScores] = useState<BestScores>(() => loadBestScores());
  const [history, setHistory] = useState<ExamAttempt[]>(() => loadHistory());

  const answersRef = useRef<Record<string, number>>({});
  const examQuestionsRef = useRef<BankQuestion[]>([]);
  const remainingRef = useRef<number>(EXAM_DURATION_SEC);
  const levelRef = useRef<CatLevel>('siaga');

  answersRef.current = answers;
  examQuestionsRef.current = examQuestions;
  remainingRef.current = remainingSec;
  levelRef.current = level;

  const fetchBank = useCallback(async () => {
    setBankLoading(true);
    setBankError(null);
    try {
      const res = await fetch(BANK_URL);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!Array.isArray(data)) throw new Error('Format bank soal tidak valid');
      const valid = data.filter(
        (q): q is BankQuestion =>
          q &&
          typeof q.id === 'string' &&
          (q.level === 'siaga' || q.level === 'penggalang' || q.level === 'penegak') &&
          typeof q.category === 'string' &&
          typeof q.question === 'string' &&
          Array.isArray(q.options) &&
          q.options.length === 4 &&
          typeof q.answer === 'number' &&
          q.answer >= 0 &&
          q.answer <= 3
      );
      setBank(valid);
    } catch {
      setBankError('Gagal memuat file bank soal UNAR. Periksa koneksi lalu coba muat ulang.');
    } finally {
      setBankLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchBank();
  }, [fetchBank]);

  const countsByLevel = useMemo(() => {
    const counts: Record<CatLevel, number> = { siaga: 0, penggalang: 0, penegak: 0 };
    for (const q of bank) {
      counts[q.level] += 1;
    }
    return counts;
  }, [bank]);

  const categoryBreakdownForLevel = useMemo(() => {
    const map = new Map<string, number>();
    for (const q of bank) {
      if (q.level !== level) continue;
      map.set(q.category, (map.get(q.category) || 0) + 1);
    }
    const order = [PANCASILA_CAT, 'Radio Regulation', 'Teknik Radio', 'Bahasa Inggris / Kode Q'];
    return Array.from(map.entries()).sort((a, b) => {
      const ia = order.indexOf(a[0]);
      const ib = order.indexOf(b[0]);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
  }, [bank, level]);

  const finalizeExam = useCallback(() => {
    const qs = examQuestionsRef.current;
    const ans = answersRef.current;
    const lv = levelRef.current;
    const rule = LEVEL_RULES[lv];
    const correct = qs.reduce((acc, q) => acc + (ans[q.id] === q.answer ? 1 : 0), 0);
    const total = qs.length;
    const scorePct = total ? Math.round((correct / total) * 100) : 0;
    const passed = total > 0 && correct >= Math.ceil((rule.passingPct / 100) * total);
    const durationUsedSec = Math.max(0, EXAM_DURATION_SEC - remainingRef.current);

    const attempt: ExamAttempt = {
      id: `${lv}-${Date.now()}`,
      level: lv,
      finishedAt: new Date().toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }),
      durationUsedSec,
      correct,
      total,
      scorePct,
      passed,
      categoryStats: computeCategoryStats(qs, ans),
      questions: qs,
      answers: { ...ans }
    };

    setActiveAttempt(attempt);
    setConfirmFinish(false);
    setReviewFilter('semua');
    setFinished(true);

    setBestScores((prev) => {
      const prevBest = prev[lv] ?? -1;
      if (scorePct <= prevBest) return prev;
      const next = { ...prev, [lv]: scorePct };
      try {
        localStorage.setItem(BEST_SCORE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });

    setHistory((prev) => {
      const next = [attempt, ...prev].slice(0, 12);
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  useEffect(() => {
    if (!started || finished) return;
    const timer = window.setInterval(() => {
      setRemainingSec((s) => {
        if (s <= 1) {
          window.clearInterval(timer);
          finalizeExam();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [started, finished, finalizeExam]);

  // Keyboard shortcuts during active exam
  useEffect(() => {
    if (!started || finished || confirmFinish) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const qs = examQuestionsRef.current;
      const q = qs[currentIdx];
      if (!q) return;

      const key = e.key.toLowerCase();
      if (key === 'arrowright') {
        e.preventDefault();
        setCurrentIdx((i) => Math.min(qs.length - 1, i + 1));
      } else if (key === 'arrowleft') {
        e.preventDefault();
        setCurrentIdx((i) => Math.max(0, i - 1));
      } else if (key === 'a' || key === '1') {
        setAnswers((prev) => ({ ...prev, [q.id]: 0 }));
      } else if (key === 'b' || key === '2') {
        setAnswers((prev) => ({ ...prev, [q.id]: 1 }));
      } else if (key === 'c' || key === '3') {
        setAnswers((prev) => ({ ...prev, [q.id]: 2 }));
      } else if (key === 'd' || key === '4') {
        setAnswers((prev) => ({ ...prev, [q.id]: 3 }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [started, finished, confirmFinish, currentIdx]);

  const handleStart = (nextLevel: CatLevel = level) => {
    const levelPool = bank.filter((q) => q.level === nextLevel);
    if (levelPool.length === 0) return;
    const pkg = buildExamPackage(levelPool);
    setLevel(nextLevel);
    setExamQuestions(pkg);
    setAnswers({});
    setFlagged({});
    setCurrentIdx(0);
    setRemainingSec(EXAM_DURATION_SEC);
    setConfirmFinish(false);
    setActiveAttempt(null);
    setFinished(false);
    setStarted(true);
  };

  const handleSwitchLevel = (nextLevel: CatLevel) => {
    setLevel(nextLevel);
    setStarted(false);
    setFinished(false);
    setConfirmFinish(false);
    setActiveAttempt(null);
  };

  const handleRequestFinish = () => {
    const unanswered = examQuestions.length - answeredCount;
    if (unanswered > 0) {
      setConfirmFinish(true);
    } else {
      finalizeExam();
    }
  };

  const handleOpenHistoryAttempt = (attempt: ExamAttempt) => {
    setLevel(attempt.level);
    setActiveAttempt(attempt);
    setExamQuestions(attempt.questions);
    setAnswers(attempt.answers);
    setReviewFilter('semua');
    setStarted(true);
    setFinished(true);
    setConfirmFinish(false);
  };

  const handleClearHistory = () => {
    setHistory([]);
    try {
      localStorage.removeItem(HISTORY_KEY);
    } catch {}
  };

  const activeRule = LEVEL_RULES[level];
  const levelTotal = countsByLevel[level];
  const activeQ = examQuestions[currentIdx] || examQuestions[0];

  const answeredCount = useMemo(
    () => examQuestions.reduce((acc, q) => acc + (answers[q.id] !== undefined ? 1 : 0), 0),
    [answers, examQuestions]
  );
  const flaggedCount = useMemo(
    () => examQuestions.reduce((acc, q) => acc + (flagged[q.id] ? 1 : 0), 0),
    [flagged, examQuestions]
  );

  const reviewItems = useMemo(() => {
    if (!activeAttempt) return [];
    return activeAttempt.questions
      .map((q, idx) => ({ q, idx, userAns: activeAttempt.answers[q.id] }))
      .filter((item) => {
        const isRight = item.userAns === item.q.answer;
        if (reviewFilter === 'salah') return !isRight;
        if (reviewFilter === 'benar') return isRight;
        return true;
      });
  }, [activeAttempt, reviewFilter]);

  return (
    <div className="rounded-lg border border-slate-200 bg-white">
      {/* Control Header */}
      <div className="flex flex-col gap-4 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1">
          {(['siaga', 'penggalang', 'penegak'] as CatLevel[]).map((lv) => {
            const active = level === lv;
            const count = countsByLevel[lv];
            return (
              <button
                key={lv}
                type="button"
                onClick={() => handleSwitchLevel(lv)}
                className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {LEVEL_RULES[lv].name}{' '}
                <span className="font-mono font-normal tabular-nums text-slate-500">
                  ({bankLoading ? '…' : count})
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
          {bestScores[level] !== undefined && (
            <span className="font-mono tabular-nums">
              Rekor {activeRule.name}: <strong className="text-slate-900">{bestScores[level]}%</strong>
            </span>
          )}
          {started && !finished && (
            <span
              className={`inline-flex items-center gap-1.5 font-mono text-sm font-bold tabular-nums ${
                remainingSec <= 300 ? 'text-rose-700' : 'text-slate-900'
              }`}
            >
              <Clock className="h-4 w-4" />
              {formatClock(remainingSec)}
            </span>
          )}
        </div>
      </div>

      {/* Loading / Error states */}
      {bankLoading && (
        <div className="p-8 text-center text-sm text-slate-600">
          Memuat bank soal UNAR (779 butir soal Siaga &amp; Penggalang)…
        </div>
      )}

      {!bankLoading && bankError && (
        <div className="p-8 text-center">
          <p className="text-sm text-rose-700">{bankError}</p>
          <button
            type="button"
            onClick={() => void fetchBank()}
            className="mt-4 inline-flex min-h-[40px] items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            Muat Ulang Bank Soal
          </button>
        </div>
      )}

      {/* State 1: Intro before start */}
      {!bankLoading && !bankError && !started && (
        <div className="p-6 sm:p-8">
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.18fr_0.82fr]">
            <div>
              <p className="font-mono text-xs font-semibold text-sky-700">
                Tingkat {activeRule.name} ({activeRule.prefixes}) · Batas Lulus{' '}
                {activeRule.passingPct}% (min. {activeRule.minCorrect}/90 benar)
              </p>
              <h3 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-slate-900">
                Simulasi CAT UNAR Tingkat {activeRule.name}
              </h3>
              <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-slate-600">
                {activeRule.note}
              </p>

              {levelTotal > 0 ? (
                <>
                  <div className="mt-4 grid grid-cols-1 gap-x-6 gap-y-1.5 text-xs text-slate-600 sm:grid-cols-2">
                    {categoryBreakdownForLevel.map(([cat, count]) => (
                      <div
                        key={cat}
                        className="flex items-center justify-between border-b border-slate-100 py-1"
                      >
                        <span>{cat}</span>
                        <span className="font-mono font-semibold text-slate-900 tabular-nums">
                          {count} soal
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleStart(level)}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-sky-700 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2"
                    >
                      Mulai Ujian 90 Soal
                    </button>
                    <span className="text-xs text-slate-500">
                      Pintasan keyboard: A–D pilih jawaban, panah kiri/kanan pindah soal.
                    </span>
                  </div>
                </>
              ) : (
                <div className="mt-5 rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                  <p className="font-semibold">Bank soal Penegak sementara dikosongkan (0 soal)</p>
                  <p className="mt-1 text-xs leading-relaxed text-amber-800">
                    Soal tingkat Penegak sedang ditinjau ulang agar sesuai kisi-kisi terbaru.
                    Silakan pilih tingkat Siaga (356 soal) atau Penggalang (423 soal) untuk mulai
                    latihan.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleSwitchLevel('siaga')}
                      className="rounded-md bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 border border-amber-300 hover:bg-amber-100/60"
                    >
                      Buka Siaga
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSwitchLevel('penggalang')}
                      className="rounded-md bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 border border-amber-300 hover:bg-amber-100/60"
                    >
                      Buka Penggalang
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200">
              <div className="bg-slate-50 p-4">
                <p className="text-xs text-slate-500">Bank Soal</p>
                <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                  {levelTotal}
                </p>
              </div>
              <div className="bg-slate-50 p-4">
                <p className="text-xs text-slate-500">Per Paket Ujian</p>
                <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                  {levelTotal > 0 ? Math.min(EXAM_SIZE, levelTotal) : 0}
                </p>
              </div>
              <div className="bg-slate-50 p-4">
                <p className="text-xs text-slate-500">Durasi</p>
                <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                  90 mnt
                </p>
              </div>
              <div className="bg-slate-50 p-4">
                <p className="text-xs text-slate-500">Batas Lulus</p>
                <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                  {activeRule.passingPct}%
                </p>
              </div>
            </div>
          </div>

          {/* Local exam history */}
          {history.length > 0 && (
            <div className="mt-8 border-t border-slate-200 pt-5">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-semibold text-slate-900">
                  Riwayat Latihan Terakhir (Tersimpan di Browser)
                </h4>
                <button
                  type="button"
                  onClick={handleClearHistory}
                  className="text-xs text-slate-500 hover:text-rose-700 hover:underline"
                >
                  Hapus riwayat
                </button>
              </div>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[540px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-3 font-medium">Waktu</th>
                      <th className="py-2 pr-3 font-medium">Tingkat</th>
                      <th className="py-2 pr-3 font-medium">Benar</th>
                      <th className="py-2 pr-3 font-medium">Nilai</th>
                      <th className="py-2 pr-3 font-medium">Status</th>
                      <th className="py-2 text-right font-medium">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {history.slice(0, 6).map((item) => (
                      <tr key={item.id}>
                        <td className="py-2.5 pr-3 font-mono tabular-nums">{item.finishedAt}</td>
                        <td className="py-2.5 pr-3 font-medium text-slate-900">
                          {LEVEL_RULES[item.level].name}
                        </td>
                        <td className="py-2.5 pr-3 font-mono tabular-nums">
                          {item.correct}/{item.total}
                        </td>
                        <td className="py-2.5 pr-3 font-mono font-semibold tabular-nums text-slate-900">
                          {item.scorePct}%
                        </td>
                        <td
                          className={`py-2.5 pr-3 font-mono font-semibold ${
                            item.passed ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {item.passed ? 'LULUS' : 'BELUM LULUS'}
                        </td>
                        <td className="py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleOpenHistoryAttempt(item)}
                            className="font-semibold text-sky-700 hover:underline"
                          >
                            Pembahasan
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* State 2: Active exam */}
      {!bankLoading && !bankError && started && !finished && activeQ && (
        <div className="grid grid-cols-1 divide-y divide-slate-200 lg:grid-cols-[1fr_296px] lg:divide-x lg:divide-y-0">
          <div className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span className="font-mono font-semibold tabular-nums text-sky-700">
                Soal {currentIdx + 1} dari {examQuestions.length}
              </span>
              <span>
                {activeQ.category} · {LEVEL_RULES[activeQ.level].name}
              </span>
            </div>

            <h3 className="mt-3 text-lg font-semibold leading-snug text-slate-900">
              {activeQ.question}
            </h3>

            <div className="mt-5 space-y-2.5">
              {activeQ.options.map((opt, idx) => {
                const selected = answers[activeQ.id] === idx;
                const letter = String.fromCharCode(65 + idx);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setAnswers((prev) => ({ ...prev, [activeQ.id]: idx }))}
                    className={`flex min-h-[48px] w-full items-start gap-3 rounded-md border px-4 py-3 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 ${
                      selected
                        ? 'border-sky-700 bg-sky-50 text-slate-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border font-mono text-xs font-bold ${
                        selected
                          ? 'border-sky-700 bg-sky-700 text-white'
                          : 'border-slate-300 bg-slate-50 text-slate-600'
                      }`}
                    >
                      {letter}
                    </span>
                    <span className="leading-relaxed">{opt}</span>
                  </button>
                );
              })}
            </div>

            {confirmFinish && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950">
                <span>
                  Masih ada <strong className="font-mono tabular-nums">{examQuestions.length - answeredCount}</strong> soal
                  belum dijawab. Yakin ingin mengakhiri ujian sekarang?
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmFinish(false)}
                    className="rounded border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Lanjutkan
                  </button>
                  <button
                    type="button"
                    onClick={finalizeExam}
                    className="rounded bg-slate-900 px-3 py-1.5 font-semibold text-white hover:bg-slate-800"
                  >
                    Ya, Selesaikan
                  </button>
                </div>
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="min-h-[40px] rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Sebelumnya
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setFlagged((prev) => ({ ...prev, [activeQ.id]: !prev[activeQ.id] }))
                  }
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-md border px-3.5 py-2 text-xs font-semibold transition-colors ${
                    flagged[activeQ.id]
                      ? 'border-amber-600 bg-amber-50 text-amber-800'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Flag className="h-3.5 w-3.5" />
                  {flagged[activeQ.id] ? 'Ditandai Ragu' : 'Ragu-Ragu'}
                </button>
                <button
                  type="button"
                  disabled={currentIdx >= examQuestions.length - 1}
                  onClick={() => setCurrentIdx((i) => Math.min(examQuestions.length - 1, i + 1))}
                  className="min-h-[40px] rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Berikutnya
                </button>
              </div>

              <button
                type="button"
                onClick={handleRequestFinish}
                className="min-h-[40px] rounded-md bg-slate-900 px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
              >
                Selesai ({answeredCount}/{examQuestions.length})
              </button>
            </div>
          </div>

          <aside className="bg-slate-50 p-4 sm:p-5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700">Navigasi Nomor</span>
              <span className="font-mono text-[11px] tabular-nums text-slate-500">
                {answeredCount}/{examQuestions.length} terjawab
              </span>
            </div>

            <div className="mt-3 grid max-h-[360px] grid-cols-10 gap-1 overflow-y-auto pr-0.5 lg:grid-cols-9">
              {examQuestions.map((q, idx) => {
                const isCur = idx === currentIdx;
                const isFlagged = Boolean(flagged[q.id]);
                const isAnswered = answers[q.id] !== undefined;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    title={
                      isFlagged
                        ? `Soal ${idx + 1} (Ragu-ragu)`
                        : isAnswered
                          ? `Soal ${idx + 1} (Terjawab)`
                          : `Soal ${idx + 1} (Belum dijawab)`
                    }
                    className={`h-7 rounded border font-mono text-[11px] font-semibold tabular-nums transition-colors ${
                      isCur
                        ? 'border-sky-700 bg-sky-700 text-white'
                        : isFlagged
                          ? 'border-amber-500 bg-amber-100 text-amber-900'
                          : isAnswered
                            ? 'border-slate-400 bg-slate-200 text-slate-900'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-1.5 border-t border-slate-200 pt-3 text-[11px] text-slate-600">
              <span>
                <strong className="font-mono text-slate-900 tabular-nums">{answeredCount}</strong> dijawab
              </span>
              <span>
                <strong className="font-mono text-amber-800 tabular-nums">{flaggedCount}</strong> ragu-ragu
              </span>
              <span>
                <strong className="font-mono text-slate-900 tabular-nums">
                  {examQuestions.length - answeredCount}
                </strong>{' '}
                kosong
              </span>
              <span>
                <strong className="font-mono text-sky-700 tabular-nums">
                  {LEVEL_RULES[level].passingPct}%
                </strong>{' '}
                lulus
              </span>
            </div>
          </aside>
        </div>
      )}

      {/* State 3: Results & review */}
      {!bankLoading && !bankError && started && finished && activeAttempt && (
        <div className="p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 rounded-lg border border-slate-200 bg-slate-50 p-5 sm:flex-row sm:items-center">
            <div>
              <p
                className={`font-mono text-xs font-bold ${
                  activeAttempt.passed ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {activeAttempt.passed ? 'LULUS SIMULASI' : 'BELUM LULUS SIMULASI'} ·{' '}
                {LEVEL_RULES[activeAttempt.level].name.toUpperCase()}
              </p>
              <h3 className="mt-1 font-[family-name:var(--font-display)] text-3xl font-bold text-slate-900 tabular-nums">
                Nilai Akhir: {activeAttempt.scorePct}% ({activeAttempt.correct}/{activeAttempt.total}{' '}
                Benar)
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                Batas lulus {LEVEL_RULES[activeAttempt.level].name}:{' '}
                <strong className="font-mono tabular-nums">
                  {LEVEL_RULES[activeAttempt.level].passingPct}%
                </strong>{' '}
                · Waktu terpakai:{' '}
                <strong className="font-mono tabular-nums">
                  {formatClock(activeAttempt.durationUsedSec)}
                </strong>{' '}
                · {activeAttempt.finishedAt}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleSwitchLevel(activeAttempt.level)}
                className="inline-flex min-h-[40px] items-center rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Kembali
              </button>
              <button
                type="button"
                onClick={() => handleStart(activeAttempt.level)}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-md bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Paket Baru 90 Soal</span>
              </button>
            </div>
          </div>

          {/* Per-category score breakdown */}
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {activeAttempt.categoryStats.map((cs) => (
              <div key={cs.category} className="rounded-md border border-slate-200 bg-white p-3.5">
                <p className="truncate text-xs font-medium text-slate-600" title={cs.category}>
                  {cs.category}
                </p>
                <div className="mt-1 flex items-baseline justify-between gap-2">
                  <span className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                    {cs.pct}%
                  </span>
                  <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                    {cs.correct}/{cs.total} benar
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded bg-slate-100">
                  <div
                    className={`h-full ${
                      cs.pct >= LEVEL_RULES[activeAttempt.level].passingPct
                        ? 'bg-emerald-600'
                        : 'bg-amber-600'
                    }`}
                    style={{ width: `${cs.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Review filter */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
            <h4 className="text-sm font-semibold text-slate-900">Pembahasan Jawaban</h4>
            <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1">
              {(
                [
                  { id: 'semua', label: `Semua (${activeAttempt.total})` },
                  {
                    id: 'salah',
                    label: `Salah (${activeAttempt.total - activeAttempt.correct})`
                  },
                  { id: 'benar', label: `Benar (${activeAttempt.correct})` }
                ] as Array<{ id: ReviewFilter; label: string }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setReviewFilter(tab.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                    reviewFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 max-h-[680px] space-y-3 overflow-y-auto pr-1">
            {reviewItems.map(({ q, idx, userAns }) => {
              const isRight = userAns === q.answer;
              return (
                <div
                  key={q.id}
                  className="rounded-md border border-slate-200 bg-white p-4 text-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] text-slate-500">
                        Soal {idx + 1} · {q.category}
                      </p>
                      <p className="mt-0.5 font-semibold text-slate-900">{q.question}</p>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 font-mono text-xs font-bold ${
                        isRight ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {isRight ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
                      {isRight ? 'Benar' : 'Salah'}
                    </span>
                  </div>
                  <div className="mt-2 space-y-1 text-xs text-slate-600">
                    <p>
                      Jawaban Anda:{' '}
                      <strong className={isRight ? 'text-emerald-700' : 'text-rose-700'}>
                        {userAns !== undefined
                          ? `${String.fromCharCode(65 + userAns)}. ${q.options[userAns]}`
                          : 'Tidak dijawab'}
                      </strong>
                    </p>
                    {!isRight && (
                      <p>
                        Jawaban benar:{' '}
                        <strong className="text-emerald-700">
                          {String.fromCharCode(65 + q.answer)}. {q.options[q.answer]}
                        </strong>
                      </p>
                    )}
                    {q.explanation && (
                      <p className="mt-1.5 border-t border-slate-100 pt-1.5 leading-relaxed text-slate-700">
                        <strong>Pembahasan:</strong> {q.explanation}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
            {reviewItems.length === 0 && (
              <p className="py-6 text-center text-xs text-slate-500">
                Tidak ada soal pada filter ini.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
