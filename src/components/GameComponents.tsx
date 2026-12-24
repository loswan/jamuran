import React from 'react';
import {
  Volume2,
  VolumeX,
  HelpCircle,
  RotateCcw,
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Target,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Timer,
  Zap
} from 'lucide-react';
import { Button, Panel, Modal, Badge } from './ui';
import {
  RoomState,
  MathQuestion,
  RichMathQuestion,
  SPEED_BONUS_WINDOW_FAST,
  SPEED_BONUS_WINDOW_MEDIUM
} from '../types/game';
import { playUIClick } from '../audio/uiSound';
import { QuestionCardRenderer } from './QuestionCardRenderer';

// Re-export standard UI library components for unified convenience
export { Button, Panel, Modal, Badge };
export { PrimaryButton, SecondaryButton } from './common/Buttons';
export { ModalContainer } from './common/ModalContainer';
export { StatusBadge, GamePanel } from './common/GamePanel';
export { ResponsiveLandscapeWrapper } from './layout/ResponsiveLandscapeWrapper';
export type { ResponsiveLandscapeWrapperProps } from './layout/ResponsiveLandscapeWrapper';

/* ========================================================================= */
/* 1. GAME CONTAINER (Enforces box-sizing: border-box & standard Flex shell)  */
/* ========================================================================= */
export interface GameContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export const GameContainer: React.FC<GameContainerProps> = ({
  children,
  className = '',
  ...props
}) => {
  return (
    <div
      className={`w-full h-full flex flex-col flex-1 min-h-0 min-w-0 relative overflow-hidden select-none bg-[#112925] box-border ${className}`}
      style={{ boxSizing: 'border-box' }}
      {...props}
    >
      {children}
    </div>
  );
};

/* ========================================================================= */
/* 2. GAME HEADER HUD (Top Compact Bar for Landscape Gameplay)               */
/* ========================================================================= */
export interface GameHeaderProps {
  roomCode?: string;
  isGroupMode: boolean;
  roundNumber: number;
  score: number;
  isMuted: boolean;
  isFullscreen?: boolean;
  isPaused?: boolean;
  currentLyric?: string;
  isSingingPhase: boolean;
  onHomeClick: () => void;
  onScoreboardToggle: () => void;
  onToggleMute: () => void;
  onToggleFullscreen?: () => void;
  onTogglePause?: () => void;
  onOpenHelp: () => void;
}

export const GameHeader: React.FC<GameHeaderProps> = ({
  roomCode,
  isGroupMode,
  roundNumber,
  score,
  isMuted,
  isFullscreen = false,
  isPaused = false,
  currentLyric,
  isSingingPhase,
  onHomeClick,
  onScoreboardToggle,
  onToggleMute,
  onToggleFullscreen,
  onTogglePause,
  onOpenHelp
}) => {
  return (
    <header className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-safe py-1 sm:py-1.5 bg-[#183d38]/95 backdrop-blur-md border-b border-[#f4d7a1]/25 text-slate-100 box-border">
      {/* Brand & Mode Tag */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => {
            playUIClick();
            onHomeClick();
          }}
          className="flex items-center gap-1.5 group cursor-pointer"
          title="Kembali ke Menu Utama"
        >
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-[10px] bg-[#d95d39] border border-[#f4d7a1] flex items-center justify-center font-black text-[#fff1c7] text-xs sm:text-sm shadow">
            J
          </div>
          <span className="font-extrabold text-sm sm:text-base text-[#fff1c7] tracking-wider font-serif">
            JAMATH
          </span>
        </button>

        <Badge variant="gold" size="sm">
          {isGroupMode ? `Room ${roomCode || ''}` : 'Individu'}
        </Badge>
      </div>

      {/* Center: Live Lyrics ticker in circle singing phase */}
      {isSingingPhase && currentLyric && (
        <div className="flex items-center gap-1.5 px-3 py-1 bg-[#0f2824]/90 rounded-[10px] border border-[#79b85b]/40 text-[#ffd166] text-[11px] sm:text-xs font-semibold animate-pulse box-border">
          <span>♫</span>
          <span className="truncate max-w-[200px] sm:max-w-[320px]">{currentLyric}</span>
        </div>
      )}

      {/* Right Controls & Scores */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        <button
          onClick={() => {
            playUIClick();
            onScoreboardToggle();
          }}
          className="flex items-center gap-1.5 text-xs cursor-pointer hover:opacity-90 active:scale-95 transition-all box-border"
          title="Lihat Papan Skor"
        >
          <div className="px-2 py-1 bg-[#0f2824] rounded-[10px] border border-[#f4d7a1]/30 box-border">
            <span className="text-slate-400 mr-1 text-[10px]">Babak:</span>
            <span className="font-bold text-[#ffd166]">{roundNumber}</span>
          </div>

          <div className="px-2 py-0.5 sm:py-1 bg-[#0f2824] hover:bg-[#1b433b] rounded-[10px] border border-[#f4d7a1]/40 flex items-center gap-1 box-border">
            <span className="text-slate-400 mr-0.5 text-[10px]">Skor:</span>
            <span className="font-bold text-[#b5d48c] tabular-nums">{score}</span>
            <span className="text-[9px] text-[#ffd166] ml-0.5">▼</span>
          </div>
        </button>

        {/* Sound Toggle */}
        <button
          onClick={() => {
            playUIClick();
            onToggleMute();
          }}
          className="w-8 h-8 rounded-[10px] bg-[#0f2824] hover:bg-[#24564b] border border-[#f4d7a1]/30 flex items-center justify-center text-[#fff1c7] transition-all cursor-pointer active:scale-95"
          title={isMuted ? 'Nyalakan Suara Gamelan' : 'Bisukan Suara'}
        >
          {isMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-[#ffd166]" />}
        </button>

        {/* Dedicated Pause Button */}
        {onTogglePause && (
          <button
            onClick={() => {
              playUIClick();
              onTogglePause();
            }}
            className={`w-8 h-8 rounded-[10px] border flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation ${
              isPaused
                ? 'bg-[#d95d39] border-[#ffd166] text-[#fff1c7] shadow-lg animate-pulse'
                : 'bg-[#0f2824] hover:bg-[#24564b] border-[#f4d7a1]/30 text-[#fff1c7]'
            }`}
            title={isPaused ? 'Lanjutkan Permainan (Resume) [P/Esc]' : 'Jeda Permainan (Pause) [P/Esc]'}
            aria-label={isPaused ? 'Lanjutkan' : 'Jeda'}
          >
            {isPaused ? (
              <Play className="w-3.5 h-3.5 fill-current text-[#ffd166]" />
            ) : (
              <Pause className="w-3.5 h-3.5 text-[#ffd166]" />
            )}
          </button>
        )}

        {/* Fullscreen Toggle */}
        {onToggleFullscreen && (
          <button
            onClick={() => {
              playUIClick();
              onToggleFullscreen();
            }}
            className="w-8 h-8 rounded-[10px] bg-[#0f2824] hover:bg-[#24564b] border border-[#f4d7a1]/30 flex items-center justify-center text-[#fff1c7] transition-all cursor-pointer active:scale-95 touch-manipulation"
            title={isFullscreen ? 'Keluar dari Layar Penuh' : 'Mode Layar Penuh (Fullscreen)'}
            aria-label={isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh'}
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5 text-[#ffd166]" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5 text-[#ffd166]" />
            )}
          </button>
        )}

        {/* Help Button */}
        <button
          onClick={() => {
            playUIClick();
            onOpenHelp();
          }}
          className="w-8 h-8 rounded-[10px] bg-[#0f2824] hover:bg-[#24564b] border border-[#f4d7a1]/30 flex items-center justify-center text-[#fff1c7] transition-all cursor-pointer active:scale-95"
          title="Panduan Bermain"
        >
          <HelpCircle className="w-3.5 h-3.5 text-[#ffd166]" />
        </button>
      </div>
    </header>
  );
};

/* ========================================================================= */
/* 3. ROTATION PADDLES (Dedicated Thumb-Zone Controls for Circle Phase)       */
/* ========================================================================= */
export interface RotationPaddlesProps {
  onRotateLeftStart: () => void;
  onRotateLeftEnd: () => void;
  onRotateRightStart: () => void;
  onRotateRightEnd: () => void;
}

export const RotationPaddles: React.FC<RotationPaddlesProps> = ({
  onRotateLeftStart,
  onRotateLeftEnd,
  onRotateRightStart,
  onRotateRightEnd
}) => {
  return (
    <>
      {/* Left Thumb: Putar Kiri */}
      <div className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 z-20 pointer-events-auto box-border">
        <button
          onPointerDown={() => {
            playUIClick();
            onRotateLeftStart();
          }}
          onPointerUp={onRotateLeftEnd}
          onPointerLeave={onRotateLeftEnd}
          className="min-h-[44px] flex items-center gap-1.5 px-4 py-2.5 bg-[#183d38]/95 active:bg-[#79b85b] rounded-[10px] text-xs sm:text-sm font-bold text-[#fff1c7] border-2 border-[#b5d48c] shadow-2xl backdrop-blur-md transition-transform active:scale-90 cursor-pointer select-none"
        >
          <ChevronLeft className="w-5 h-5 text-[#ffd166]" /> Putar Kiri
        </button>
      </div>

      {/* Right Thumb: Putar Kanan */}
      <div className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 z-20 pointer-events-auto box-border">
        <button
          onPointerDown={() => {
            playUIClick();
            onRotateRightStart();
          }}
          onPointerUp={onRotateRightEnd}
          onPointerLeave={onRotateRightEnd}
          className="min-h-[44px] flex items-center gap-1.5 px-4 py-2.5 bg-[#183d38]/95 active:bg-[#79b85b] rounded-[10px] text-xs sm:text-sm font-bold text-[#fff1c7] border-2 border-[#b5d48c] shadow-2xl backdrop-blur-md transition-transform active:scale-90 cursor-pointer select-none"
        >
          Putar Kanan <ChevronRight className="w-5 h-5 text-[#ffd166]" />
        </button>
      </div>
    </>
  );
};

/* ========================================================================= */
/* 4. MATH QUESTION PANEL (Landscape Left Column: Question & Guidance Card)  */
/* ========================================================================= */
export interface MathQuestionPanelProps {
  question: MathQuestion | null;
  isGroupMode?: boolean;
  targetGroupName?: string;
  richQuestion?: RichMathQuestion | null;
  disabled?: boolean;
  onSubmitRichAnswer?: (answerPayload: unknown) => void;
  feedbackStatus?: 'correct' | 'wrong' | null;
  feedbackCorrect?: string;
  feedbackWrong?: string;
  elapsedSeconds?: number;
  turnTimeRemaining?: number;
  maxTurnTime?: number;
  isChallengeActive?: boolean;
  hasSubmitted?: boolean;
  submittedGroupCount?: number;
  totalEligibleGroups?: number;
  pointsEarned?: number;
  autoAdvanceSeconds?: number | null;
  winnerLabel?: string;
}

const SpeedTimerStrip: React.FC<{
  elapsedSeconds: number;
  turnTimeRemaining: number;
  maxTurnTime: number;
  isGroupMode: boolean;
  hasSubmitted: boolean;
  submittedGroupCount: number;
  totalEligibleGroups: number;
}> = ({
  elapsedSeconds,
  turnTimeRemaining,
  maxTurnTime,
  isGroupMode,
  hasSubmitted,
  submittedGroupCount,
  totalEligibleGroups
}) => {
  const isFastZone = elapsedSeconds <= SPEED_BONUS_WINDOW_FAST;
  const isMediumZone = !isFastZone && elapsedSeconds <= SPEED_BONUS_WINDOW_MEDIUM;
  const fastRemaining = Math.max(0, Math.ceil(SPEED_BONUS_WINDOW_FAST - elapsedSeconds));
  const progressPct = Math.max(0, Math.min(100, (turnTimeRemaining / Math.max(1, maxTurnTime)) * 100));

  return (
    <div className="flex flex-col gap-0.5 shrink-0">
      <div
        className={`flex items-center justify-between gap-1.5 px-2 py-0.5 rounded-[7px] border text-[10px] sm:text-[11px] font-bold transition-colors ${
          isFastZone
            ? 'bg-[#ffd166]/20 border-[#ffd166] text-[#ffd166]'
            : isMediumZone
              ? 'bg-[#24564b]/80 border-[#79b85b]/60 text-[#b5d48c]'
              : 'bg-[#0f2824]/90 border-[#f4d7a1]/30 text-[#fff1c7]'
        }`}
      >
        <span className="flex items-center gap-1 min-w-0 truncate">
          {isFastZone ? (
            <>
              <Zap className="w-3.5 h-3.5 shrink-0 fill-current" />
              <span className="truncate">⚡ 5 Detik Pertama (Poin Tertinggi!)</span>
            </>
          ) : (
            <>
              <Timer className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {isMediumZone ? 'Bonus Cepat Aktif' : 'Waktu Menjawab'}
              </span>
            </>
          )}
        </span>
        <span className="font-mono font-extrabold tabular-nums whitespace-nowrap shrink-0">
          {isFastZone ? `${fastRemaining}d` : `Sisa: ${turnTimeRemaining}d`}
        </span>
      </div>

      {/* Slim countdown bar */}
      <div className="w-full h-1 bg-[#0d221e] rounded-full overflow-hidden">
        <div
          className={`h-full transition-all duration-200 ${
            isFastZone ? 'bg-[#ffd166]' : turnTimeRemaining <= 10 ? 'bg-[#d95d39]' : 'bg-[#79b85b]'
          }`}
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {isGroupMode && totalEligibleGroups > 0 && (
        <div className="flex items-center justify-between text-[10px] text-[#b5d48c] px-0.5">
          <span className="tabular-nums">
            {submittedGroupCount}/{totalEligibleGroups} kelompok menjawab
          </span>
          {hasSubmitted && (
            <span className="text-[#ffd166] font-bold">Menunggu kelompok lain...</span>
          )}
        </div>
      )}
    </div>
  );
};

export const MathQuestionPanel: React.FC<MathQuestionPanelProps> = ({
  question,
  isGroupMode = false,
  targetGroupName,
  richQuestion = null,
  disabled = false,
  onSubmitRichAnswer,
  feedbackStatus = null,
  feedbackCorrect,
  feedbackWrong,
  elapsedSeconds = 0,
  turnTimeRemaining = 45,
  maxTurnTime = 45,
  isChallengeActive = false,
  hasSubmitted = false,
  submittedGroupCount = 0,
  totalEligibleGroups = 0,
  pointsEarned,
  autoAdvanceSeconds = null,
  winnerLabel
}) => {
  if (!richQuestion && !question) return null;

  const phaseBadge = feedbackStatus
    ? 'Pembahasan'
    : isGroupMode
      ? 'Tantangan Kelompok'
      : 'Tantangan Soal';

  const contextLabel = isGroupMode
    ? targetGroupName || 'Semua Kelompok'
    : 'Mode Individu';

  const timerSlot = isChallengeActive ? (
    <SpeedTimerStrip
      elapsedSeconds={elapsedSeconds}
      turnTimeRemaining={turnTimeRemaining}
      maxTurnTime={maxTurnTime}
      isGroupMode={isGroupMode}
      hasSubmitted={hasSubmitted}
      submittedGroupCount={submittedGroupCount}
      totalEligibleGroups={totalEligibleGroups}
    />
  ) : undefined;

  return (
    <div
      className={`w-full ${
        feedbackStatus ? 'max-w-5xl' : 'max-w-4xl'
      } mx-auto max-h-full flex flex-col justify-between gap-1 p-2 sm:px-3.5 sm:py-2.5 bg-[#183d38]/95 backdrop-blur-md rounded-[14px] border-[1.5px] ${
        feedbackStatus === 'wrong'
          ? 'border-[#d95d39]/90 animate-wrong-feedback'
          : 'border-[#f4d7a1]/60'
      } shadow-2xl overflow-y-auto box-border text-[#fff1c7]`}
    >
      <QuestionCardRenderer
        question={richQuestion}
        legacyQuestion={question}
        contextLabel={contextLabel}
        phaseBadge={phaseBadge}
        timerSlot={timerSlot}
        disabled={disabled}
        onSubmitAnswer={(payload) => onSubmitRichAnswer?.(payload)}
        feedbackStatus={feedbackStatus}
        feedbackCorrect={feedbackCorrect}
        feedbackWrong={feedbackWrong}
        pointsEarned={pointsEarned}
        autoAdvanceSeconds={autoAdvanceSeconds}
        winnerLabel={winnerLabel}
      />
    </div>
  );
};

/* ========================================================================= */
/* 5. MATH CONTROL DOCK (Landscape Bottom Dock with Non-Colliding Controls)  */
/* ========================================================================= */
export interface MathControlDockProps {
  currentValue: number;
  isMyTurn: boolean;
  minVal?: number;
  maxVal?: number;
  onStepLeft: () => void;
  onStepRight: () => void;
  onDirectSelect: (val: number) => void;
  onSubmit: () => void;
}

export const MathControlDock: React.FC<MathControlDockProps> = ({
  currentValue,
  isMyTurn,
  minVal = -5,
  maxVal = 5,
  onStepLeft,
  onStepRight,
  onDirectSelect,
  onSubmit
}) => {
  const numbers = [];
  for (let i = minVal; i <= maxVal; i++) {
    numbers.push(i);
  }

  return (
    <div className="w-full flex justify-center items-center py-1 sm:py-1.5 px-2 px-safe bg-[#0f2824]/95 border-t border-[#f4d7a1]/25 box-border flex-shrink-0 z-20">
      <div className="w-full max-w-4xl flex items-center justify-between sm:justify-center gap-1 sm:gap-2 px-2 py-1 bg-[#183d38]/95 backdrop-blur-md rounded-[12px] sm:rounded-[16px] border border-[#f4d7a1]/70 shadow-lg box-border overflow-x-auto">
        {/* Step -1 Button */}
        <button
          onClick={() => {
            playUIClick();
            onStepLeft();
          }}
          disabled={!isMyTurn}
          className="h-8 sm:h-9 px-2 sm:px-3 flex items-center gap-1 bg-[#24564b] hover:bg-[#1b433b] active:scale-95 disabled:opacity-40 rounded-[10px] font-bold text-xs sm:text-sm text-[#fff1c7] border border-[#b5d48c]/40 shrink-0 shadow transition-transform cursor-pointer"
          title="Geser -1 ke kiri"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span className="hidden xs:inline">-1</span>
        </button>

        {/* Direct Number Buttons (-5 to +5) */}
        <div className="flex items-center gap-0.5 sm:gap-1 shrink-0 py-0.5">
          {numbers.map((val) => (
            <button
              key={val}
              onClick={() => {
                playUIClick();
                onDirectSelect(val);
              }}
              disabled={!isMyTurn}
              className={`w-6 h-7 sm:w-7 sm:h-8 md:w-8 md:h-8 rounded-[8px] sm:rounded-[10px] text-[11px] sm:text-xs font-bold transition-all cursor-pointer flex items-center justify-center shrink-0 ${
                currentValue === val
                  ? 'bg-[#ffd166] text-[#2b1506] ring-2 ring-white scale-105 shadow font-extrabold'
                  : 'bg-[#0d221e] text-slate-200 hover:bg-[#24564b] disabled:opacity-40'
              }`}
            >
              {val}
            </button>
          ))}
        </div>

        {/* Step +1 Button */}
        <button
          onClick={() => {
            playUIClick();
            onStepRight();
          }}
          disabled={!isMyTurn}
          className="h-8 sm:h-9 px-2 sm:px-3 flex items-center gap-1 bg-[#24564b] hover:bg-[#1b433b] active:scale-95 disabled:opacity-40 rounded-[10px] font-bold text-xs sm:text-sm text-[#fff1c7] border border-[#b5d48c]/40 shrink-0 shadow transition-transform cursor-pointer"
          title="Geser +1 ke kanan"
        >
          <span className="hidden xs:inline">+1</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>

        {/* Submit Button */}
        <button
          onClick={() => {
            playUIClick();
            onSubmit();
          }}
          disabled={!isMyTurn}
          className="h-8 sm:h-9 px-3 sm:px-5 bg-[#d95d39] hover:bg-[#c04a28] active:scale-95 disabled:opacity-40 text-[#fff1c7] font-black rounded-[10px] border border-[#f4d7a1] shadow text-xs sm:text-sm shrink-0 transition-transform cursor-pointer flex items-center justify-center"
        >
          {isMyTurn ? 'JAWAB' : 'MENUNGGU'}
        </button>
      </div>
    </div>
  );
};

/* ========================================================================= */
/* 6. RETRY BANNER (Singleplayer Prompt for Incorrect Answers)               */
/* ========================================================================= */
export interface RetryBannerProps {
  message?: string;
  onRetry: () => void;
}

export const RetryBanner: React.FC<RetryBannerProps> = ({
  message = 'Perhatikan pembahasan di atas, lalu coba lagi!',
  onRetry
}) => {
  return (
    <div className="w-full max-w-5xl mx-auto mt-1.5 sm:mt-2 shrink-0 flex items-center justify-between gap-2 sm:gap-3 px-3 py-1.5 sm:px-4 sm:py-2 bg-[#3c1910]/95 backdrop-blur-md rounded-[12px] border-[1.5px] border-[#d95d39]/85 shadow-xl box-border">
      <div className="flex items-center gap-2 min-w-0">
        <span className="px-1.5 py-0.5 rounded-[5px] bg-[#d95d39] text-[#fff1c7] text-[10px] font-black uppercase tracking-wider shrink-0">
          ✗ Salah
        </span>
        <span className="text-[11px] sm:text-xs text-[#ffe5dc] font-semibold leading-snug truncate">
          {message}
        </span>
      </div>
      <button
        type="button"
        onClick={() => {
          playUIClick();
          onRetry();
        }}
        className="min-h-[34px] sm:min-h-[36px] px-3.5 sm:px-4 bg-[#d95d39] hover:bg-[#e56e4b] active:scale-95 text-[#fff1c7] font-extrabold rounded-[10px] border border-[#ffd166]/80 shadow text-xs flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap transition-all"
      >
        <RotateCcw className="w-3.5 h-3.5" /> Coba Lagi
      </button>
    </div>
  );
};

/* ========================================================================= */
/* 6. TURN NOMINATION MODAL (6-Group Grid for Multiplayer Class Play)         */
/* ========================================================================= */
export interface TurnNominationModalProps {
  serverRoomState: RoomState;
  isMyGroupTurn: boolean;
  onNominateGroup: (groupId: string) => void;
}

export const TurnNominationModal: React.FC<TurnNominationModalProps> = ({
  serverRoomState,
  isMyGroupTurn,
  onNominateGroup
}) => {
  return (
    <Modal
      isOpen={true}
      title="PENUNJUKAN KELOMPOK PENJAWAB"
      subtitle="Kelompok penunjuk berhak memilih kelompok lawan yang harus menjawab soal!"
      icon={<Target className="w-5 h-5 text-[#ffd166]" />}
      badge={<Badge variant="terracotta" size="sm">GILIRAN</Badge>}
      maxWidthClass="max-w-2xl"
    >
      <div className="box-border">
        {isMyGroupTurn ? (
          <div>
            <p className="text-xs sm:text-sm font-bold text-[#fff1c7] text-center mb-2.5">
              Giliran Kelompokmu! Ketuk salah satu kelompok lawan untuk menunjuk mereka:
            </p>
            {/* 3 Columns Grid in Landscape */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {Object.values(serverRoomState.groups)
                .filter((g) => g.id !== serverRoomState.activeSelectorGroupId && g.memberIds.length > 0)
                .map((group) => {
                  const isPancer = group.isPancer;
                  return (
                    <button
                      key={group.id}
                      onClick={() => {
                        playUIClick();
                        onNominateGroup(group.id);
                      }}
                      className={`p-2.5 sm:p-3 rounded-[16px] border-2 text-left transition-all active:scale-95 cursor-pointer box-border ${
                        isPancer
                          ? 'bg-[#14312c] border-amber-500/40 opacity-75'
                          : 'bg-[#0f2824] hover:bg-[#24564b] border-[#79b85b]/40 hover:border-[#ffd166] shadow'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs sm:text-sm text-[#fff1c7] truncate">{group.name}</span>
                        {isPancer && <Badge variant="gold" size="sm">Pancer</Badge>}
                      </div>
                      <p className="text-[10px] text-[#b5d48c] mt-0.5">
                        {group.memberIds.length} Siswa • Skor: {group.score}
                      </p>
                    </button>
                  );
                })}
            </div>
          </div>
        ) : (
          <div className="text-center py-4">
            <div className="text-sm sm:text-base font-bold text-[#ffd166] font-serif">
              {serverRoomState.groups[serverRoomState.activeSelectorGroupId || '']?.name || 'Kelompok Penunjuk'} sedang berdiskusi...
            </div>
            <p className="text-xs text-slate-300 mt-1">
              Mereka sedang memilih kelompok mana yang akan menerima tantangan soal berikutnya.
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
};
