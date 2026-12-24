import React from 'react';
import { Award, CheckCircle2, Flame, Sparkles, Trophy } from 'lucide-react';
import { MathQuestion, RichMathQuestion, ScoreBreakdown } from '../types/game';

interface MathSuccessTransitionProps {
  question: MathQuestion;
  richQuestion?: RichMathQuestion | null;
  feedbackText?: string | null;
  isGroupMode: boolean;
  scoreEarned: number;
  totalScore?: number;
  scoreBreakdown?: ScoreBreakdown | null;
  streak?: number;
  groupName?: string;
  durationSeconds?: number;
  countdownSeconds?: number | null;
}

export const MathSuccessTransition: React.FC<MathSuccessTransitionProps> = ({
  question,
  richQuestion = null,
  feedbackText = null,
  isGroupMode,
  scoreEarned,
  totalScore,
  scoreBreakdown = null,
  streak = 1,
  groupName,
  durationSeconds = 3,
  countdownSeconds = null
}) => {
  const formattedElapsed = scoreBreakdown
    ? scoreBreakdown.elapsedSeconds.toFixed(1).replace('.', ',')
    : null;
  const speedTierLabel =
    scoreBreakdown?.speedTier === 'KILAT'
      ? 'Kilat'
      : scoreBreakdown?.speedTier === 'CEPAT'
        ? 'Cepat'
        : null;
  const isRichDisplay = Boolean(richQuestion && richQuestion.format !== 'NUMBER_LINE');
  const displayExplanation = isRichDisplay
    ? feedbackText || richQuestion?.feedbackCorrect || question.explanation
    : question.explanation;
  const gainedPoints = scoreBreakdown ? scoreBreakdown.totalAwarded : scoreEarned;

  return (
    <div className="fixed inset-x-0 bottom-0 top-[40px] sm:top-[46px] z-30 flex items-center justify-center p-2 sm:p-4 pointer-events-none overflow-hidden animate-transition-curtain">
      {/* Background radial atmosphere */}
      <div className="absolute inset-0 bg-radial from-[#183d38]/85 via-[#0f2824]/92 to-[#091715]/96 backdrop-blur-sm" />

      {/* Decorative Golden Rays / Starburst Shimmer */}
      <div className="absolute inset-0 opacity-20 pointer-events-none flex items-center justify-center">
        <div className="w-[120vw] h-[120vw] max-w-[900px] max-h-[900px] rounded-full bg-[radial-gradient(circle,#ffd166_0%,transparent_65%)] animate-pulse-gold" />
      </div>

      {/* Main Slide-in Celebration Card - Compact for Mobile Landscape */}
      <div
        className="relative z-10 w-full max-w-lg max-h-full bg-gradient-to-b from-[#1f4a43] to-[#14332e] border-2 border-[#ffd166] rounded-[16px] px-3.5 py-2.5 sm:px-5 sm:py-3.5 mt-4 sm:mt-5 shadow-[0_0_50px_rgba(255,209,102,0.35)] text-slate-100 animate-transition-slide flex flex-col items-center pointer-events-auto"
        style={{
          boxShadow: '0 12px 48px -8px rgba(0, 0, 0, 0.75), 0 0 24px rgba(255, 209, 102, 0.3)'
        }}
      >
        {/* Top Floating Victory Seal */}
        <div className="relative -mt-7 sm:-mt-9 mb-1 sm:mb-1.5 flex items-center justify-center shrink-0">
          <div className="relative flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-[#d95d39] border-2 border-[#ffd166] shadow-xl text-[#fff1c7] animate-badge-bounce">
            <CheckCircle2 className="w-6 h-6 sm:w-7 sm:h-7 text-[#fff1c7] drop-shadow-md" />
            <div className="absolute -top-1 -right-1 text-amber-300">
              <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin text-[#ffd166]" style={{ animationDuration: '4s' }} />
            </div>
          </div>
        </div>

        {/* Title & Badge */}
        <div className="text-center w-full shrink-0">
          <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[6px] bg-[#ffd166]/15 border border-[#ffd166]/40 text-[#ffd166] text-[9.5px] sm:text-[11px] font-bold tracking-wide uppercase mb-0.5">
            <Award className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            {isRichDisplay && richQuestion
              ? `Level ${richQuestion.level} · ${richQuestion.levelName}`
              : 'Tantangan Selesai'}
          </div>

          <h2 className="text-base sm:text-xl font-black text-[#fff1c7] tracking-wide font-serif drop-shadow-sm leading-tight">
            JAWABAN TEPAT!
          </h2>
          {!isRichDisplay && (
            <p className="text-[10px] sm:text-xs text-[#b5d48c]">
              Langkah di garis bilangan berhenti pada angka target yang benar.
            </p>
          )}
        </div>

        {/* Math Equation / Rich Answer Highlight Card */}
        <div className="w-full my-1.5 sm:my-2.5 py-1.5 px-3 sm:py-2 sm:px-4 bg-[#0d221f]/90 border border-[#79b85b]/40 rounded-[12px] text-center shadow-inner overflow-y-auto max-h-[96px] sm:max-h-[112px]">
          {isRichDisplay ? (
            <>
              <div className="inline-flex items-center justify-center gap-1.5 mb-0.5">
                <span className="px-2 py-0.5 rounded-[6px] bg-[#79b85b] text-[#112925] text-[10px] sm:text-[11px] font-black tracking-wider uppercase shadow">
                  ✓ BENAR! (+{gainedPoints})
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-[#e2f3d8] leading-snug break-words">
                {displayExplanation}
              </p>
            </>
          ) : (
            <>
              <div className="flex items-center justify-center gap-2">
                <span className="text-lg sm:text-2xl font-extrabold text-[#ffd166] font-mono tracking-wider tabular-nums">
                  {question.operation} = {question.answer}
                </span>
                <span className="px-2 py-0.5 rounded-[6px] bg-[#79b85b] text-[#112925] text-[10px] sm:text-xs font-black tracking-wider uppercase shadow">
                  BENAR
                </span>
              </div>
              <p className="text-[10.5px] sm:text-xs text-[#e2f3d8] mt-0.5 leading-snug italic">
                {displayExplanation}
              </p>
            </>
          )}
        </div>

        {/* Score & Streak / Team Reward Bar */}
        <div className="flex flex-col items-center gap-1 w-full text-xs shrink-0">
          <div className="flex items-center justify-center flex-wrap gap-1.5 sm:gap-2.5 w-full">
            <div className="flex items-center gap-1.5 px-2.5 py-0.5 sm:py-1 bg-[#143a34] rounded-[10px] border border-[#f4d7a1]/30 text-[#fff1c7]">
              <Trophy className="w-3.5 h-3.5 text-[#ffd166]" />
              <span className="font-extrabold text-[#79b85b] tabular-nums text-[11px] sm:text-xs">
                +{gainedPoints} Poin
              </span>
              {totalScore !== undefined && (
                <span className="text-[#f4d7a1]/80 text-[10px] sm:text-[11px] font-semibold tabular-nums border-l border-[#f4d7a1]/25 pl-1.5">
                  Total: {totalScore}
                </span>
              )}
            </div>

            {isGroupMode && groupName ? (
              <div className="flex items-center gap-1 px-2.5 py-0.5 sm:py-1 bg-[#143a34] rounded-[10px] border border-[#79b85b]/40 text-[#ffd166] text-[10px] sm:text-xs font-bold">
                <span>{groupName}</span>
              </div>
            ) : (
              streak > 1 && (
                <div className="flex items-center gap-1 px-2.5 py-0.5 sm:py-1 bg-[#d95d39]/30 rounded-[10px] border border-[#d95d39]/50 text-amber-300 text-[10px] sm:text-xs font-bold">
                  <Flame className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                  <span>Streak {streak}x!</span>
                </div>
              )
            )}
          </div>

          {scoreBreakdown && (
            <div className="text-[10px] sm:text-[11px] font-semibold text-[#ffd166] text-center tabular-nums">
              {scoreBreakdown.speedBonus > 0 && speedTierLabel
                ? `+${scoreBreakdown.basePoints} Soal + ${scoreBreakdown.speedBonus} Bonus ${speedTierLabel} (${formattedElapsed} dtk) = +${scoreBreakdown.totalAwarded}!`
                : `+${scoreBreakdown.basePoints} Soal (${formattedElapsed} dtk) = +${scoreBreakdown.totalAwarded}!`}
            </div>
          )}
        </div>

        {/* Dynamic Transition Countdown / Progress Bar */}
        <div className="w-full mt-2 pt-1.5 border-t border-[#f4d7a1]/20 shrink-0">
          <div className="flex items-center justify-between text-[10px] sm:text-[11px] text-[#f4d7a1]/90 mb-1">
            <span className="flex items-center gap-1 truncate">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#ffd166] animate-ping shrink-0" />
              {countdownSeconds !== null
                ? countdownSeconds > 0
                  ? `Lanjut otomatis dalam ${countdownSeconds}d`
                  : 'Melanjutkan...'
                : 'Beralih ke lingkaran lagu Jamuran...'}
            </span>
            <span className="font-semibold text-slate-300 shrink-0 ml-2">Babak Berikutnya</span>
          </div>

          {/* Progress track */}
          <div className="relative w-full h-1.5 sm:h-2 bg-[#091715] rounded-full overflow-hidden border border-[#ffd166]/30">
            <div
              className="absolute top-0 left-0 bottom-0 bg-gradient-to-r from-[#79b85b] via-[#ffd166] to-[#79b85b] rounded-full"
              style={{
                width: '100%',
                animation: `fillProgressBar ${durationSeconds}s linear forwards`
              }}
            >
              {/* Shimmer light effect inside progress bar */}
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent w-full h-full animate-shimmer" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
