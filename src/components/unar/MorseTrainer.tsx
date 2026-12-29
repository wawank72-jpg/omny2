import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, RefreshCw, Square, Volume2 } from 'lucide-react';
import morseImg from '../../assets/images/unar_morse_station_1798362677095.jpg';
import { MORSE_MAP } from '../../data/unarData';

const QUIZ_CHARS = Object.keys(MORSE_MAP);

function textToMorse(input: string): string {
  return input
    .toUpperCase()
    .split('')
    .map((ch) => (ch === ' ' ? '/' : MORSE_MAP[ch] || ''))
    .filter(Boolean)
    .join(' ');
}

export function MorseTrainer() {
  const [text, setText] = useState('CQ DE YD0ABC K');
  const [wpm, setWpm] = useState(8);
  const [toneHz, setToneHz] = useState(700);
  const [playing, setPlaying] = useState(false);

  // Interactive ear quiz state
  const [quizTarget, setQuizTarget] = useState<string>('A');
  const [quizInput, setQuizInput] = useState('');
  const [quizFeedback, setQuizFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [streak, setStreak] = useState(0);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const stopFlagRef = useRef(false);

  const ensureCtx = () => {
    if (!audioCtxRef.current) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audioCtxRef.current = new AC();
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  };

  const stopPlayback = useCallback(() => {
    stopFlagRef.current = true;
    setPlaying(false);
  }, []);

  useEffect(() => {
    return () => {
      stopFlagRef.current = true;
      audioCtxRef.current?.close().catch(() => {});
    };
  }, []);

  const playMorseString = useCallback(
    async (rawText: string) => {
      stopFlagRef.current = false;
      setPlaying(true);
      const ctx = ensureCtx();
      const unitSec = 1.2 / wpm; // Standard PARIS timing
      let t = ctx.currentTime + 0.05;

      const scheduleTone = (duration: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(toneHz, t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.18, t + 0.005);
        gain.gain.setValueAtTime(0.18, Math.max(t + 0.006, t + duration - 0.005));
        gain.gain.linearRampToValueAtTime(0.0001, t + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + duration + 0.01);
      };

      const upper = rawText.toUpperCase();
      for (let i = 0; i < upper.length; i++) {
        const ch = upper[i];
        if (ch === ' ') {
          t += unitSec * 4;
          continue;
        }
        const code = MORSE_MAP[ch];
        if (!code) continue;
        for (let j = 0; j < code.length; j++) {
          const dur = code[j] === '.' ? unitSec : unitSec * 3;
          scheduleTone(dur);
          t += dur + unitSec;
        }
        t += unitSec * 2;
      }

      const waitMs = Math.max(150, (t - ctx.currentTime) * 1000);
      await new Promise((resolve) => setTimeout(resolve, waitMs));
      if (!stopFlagRef.current) {
        setPlaying(false);
      }
    },
    [toneHz, wpm]
  );

  const playNewQuizChar = () => {
    const pick = QUIZ_CHARS[Math.floor(Math.random() * QUIZ_CHARS.length)];
    setQuizTarget(pick);
    setQuizInput('');
    setQuizFeedback('idle');
    playMorseString(pick);
  };

  const checkQuizAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    const guess = quizInput.trim().toUpperCase();
    if (!guess) return;
    if (guess === quizTarget) {
      setQuizFeedback('correct');
      setStreak((s) => s + 1);
    } else {
      setQuizFeedback('wrong');
      setStreak(0);
    }
  };

  return (
    <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-[1.15fr_0.85fr]">
      {/* Text to CW Audio Player */}
      <div className="rounded-lg border border-slate-200 bg-white p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-3">
          <div>
            <h3 className="font-[family-name:var(--font-display)] text-2xl font-bold text-slate-900">
              Pemutar &amp; Konverter Teks ke Kode Morse (CW)
            </h3>
            <p className="mt-0.5 text-sm text-slate-600">
              Ketik callsign atau panggilan CQ lalu putar audionya dengan standar kecepatan 8 WPM.
            </p>
          </div>
        </div>

        <label className="block">
          <span className="text-xs font-semibold text-slate-700">Teks atau Callsign</span>
          <input
            type="text"
            value={text}
            maxLength={40}
            onChange={(e) => setText(e.target.value.toUpperCase())}
            placeholder="Contoh: CQ DE YB0ABC K"
            className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm font-semibold text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
          />
        </label>

        <div className="mt-3 rounded-md border border-slate-200 bg-slate-50 px-4 py-3 font-mono text-base font-semibold tracking-widest text-sky-800 break-words">
          {textToMorse(text) || '—'}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block">
            <div className="flex justify-between text-xs font-medium text-slate-700">
              <span>Kecepatan (WPM)</span>
              <span className="font-mono font-bold text-slate-900 tabular-nums">{wpm} WPM</span>
            </div>
            <input
              type="range"
              min={5}
              max={20}
              value={wpm}
              onChange={(e) => setWpm(Number(e.target.value))}
              className="mt-2 h-2 w-full cursor-pointer accent-sky-700"
            />
          </label>

          <label className="block">
            <div className="flex justify-between text-xs font-medium text-slate-700">
              <span>Nada Audio (Hz)</span>
              <span className="font-mono font-bold text-slate-900 tabular-nums">{toneHz} Hz</span>
            </div>
            <input
              type="range"
              min={500}
              max={900}
              step={25}
              value={toneHz}
              onChange={(e) => setToneHz(Number(e.target.value))}
              className="mt-2 h-2 w-full cursor-pointer accent-sky-700"
            />
          </label>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={playing || !text.trim()}
            onClick={() => playMorseString(text)}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-md bg-sky-700 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Play className="h-4 w-4" />
            <span>{playing ? 'Sedang Memutar...' : 'Putar Audio CW'}</span>
          </button>
          {playing && (
            <button
              type="button"
              onClick={stopPlayback}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Square className="h-3.5 w-3.5" />
              <span>Hentikan</span>
            </button>
          )}
        </div>

        {/* Ear training mini quiz */}
        <div className="mt-6 border-t border-slate-200 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-semibold text-slate-900">Kuis Pendengaran Huruf / Angka</h4>
            <span className="font-mono text-xs text-slate-600 tabular-nums">
              Benar beruntun: <strong className="text-slate-900">{streak}</strong>
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={playNewQuizChar}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Bunyikan Huruf Baru</span>
            </button>
            <button
              type="button"
              onClick={() => playMorseString(quizTarget)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>Ulangi Bunyi</span>
            </button>
          </div>

          <form onSubmit={checkQuizAnswer} className="mt-3 flex items-center gap-2">
            <input
              type="text"
              maxLength={1}
              value={quizInput}
              onChange={(e) => setQuizInput(e.target.value.toUpperCase())}
              placeholder="Ketik 1 huruf/angka"
              className="w-40 rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm font-bold uppercase text-slate-900 focus:border-sky-600 focus:outline-none"
            />
            <button
              type="submit"
              className="min-h-[40px] rounded-md bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Cek Jawaban
            </button>
          </form>

          {quizFeedback === 'correct' && (
            <p className="mt-2.5 text-xs font-semibold text-emerald-700">
              ● Benar! Huruf tersebut adalah {quizTarget} ({MORSE_MAP[quizTarget]}).
            </p>
          )}
          {quizFeedback === 'wrong' && (
            <p className="mt-2.5 text-xs font-semibold text-rose-700">
              ✖ Belum tepat. Jawaban yang benar adalah {quizTarget} ({MORSE_MAP[quizTarget]}).
            </p>
          )}
        </div>
      </div>

      {/* Visual card */}
      <div className="flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white">
        <img
          src={morseImg}
          alt="Kunci telegraf Kode Morse kuningan klasik untuk latihan CW amatir radio"
          referrerPolicy="no-referrer"
          className="h-56 w-full object-cover lg:h-64"
        />
        <div className="flex flex-1 flex-col justify-between p-5">
          <div>
            <p className="font-mono text-xs font-semibold text-amber-700">
              Persyaratan Tingkat Penegak (Extra)
            </p>
            <h4 className="mt-1.5 font-[family-name:var(--font-display)] text-2xl font-bold text-slate-900">
              Target Latihan 8 WPM
            </h4>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Kecepatan 8 Words Per Minute (WPM) setara durasi 1 titik (dit) sekitar 150 milidetik
              dan 1 garis (dah) 450 milidetik. Fokuslah mendengar irama keseluruhan huruf.
            </p>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-200 pt-4 font-mono text-xs text-slate-700">
            <div>
              <span className="block text-slate-500">CQ</span>
              <strong>-.-. --.-</strong>
            </div>
            <div>
              <span className="block text-slate-500">DE</span>
              <strong>-.. .</strong>
            </div>
            <div>
              <span className="block text-slate-500">73</span>
              <strong>--... ...--</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
