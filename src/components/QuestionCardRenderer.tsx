import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  Send,
  X,
  XCircle,
} from 'lucide-react';
import { MathQuestion, RichMathQuestion } from '../types/game';

export interface QuestionCardRendererProps {
  question?: RichMathQuestion | null;
  legacyQuestion?: MathQuestion | null;
  contextLabel?: string;
  phaseBadge?: string;
  pointsBadge?: number;
  timerSlot?: React.ReactNode;
  disabled?: boolean;
  onSubmitAnswer: (answerPayload: unknown) => void;
  feedbackStatus?: 'correct' | 'wrong' | null;
  feedbackCorrect?: string;
  feedbackWrong?: string;
  pointsEarned?: number;
  autoAdvanceSeconds?: number | null;
  winnerLabel?: string;
}

const MATCH_COLORS = [
  'border-[#ffd166] bg-[#ffd166]/15 text-[#ffd166]',
  'border-[#79b85b] bg-[#79b85b]/15 text-[#b5d48c]',
  'border-[#f4a261] bg-[#f4a261]/15 text-[#f4d7a1]',
  'border-[#6ec1e4] bg-[#6ec1e4]/15 text-[#cfeefa]',
];

function deterministicRightOrder<T extends { rightId: string }>(
  pairs: T[]
): T[] {
  return [...pairs].sort((a, b) => a.rightId.localeCompare(b.rightId));
}

export const QuestionCardRenderer: React.FC<QuestionCardRendererProps> = ({
  question = null,
  legacyQuestion = null,
  contextLabel,
  phaseBadge,
  pointsBadge,
  timerSlot,
  disabled = false,
  onSubmitAnswer,
  feedbackStatus = null,
  feedbackCorrect,
  feedbackWrong,
  pointsEarned,
  autoAdvanceSeconds = null,
  winnerLabel,
}) => {
  const isLegacyMode = !question || question.format === 'NUMBER_LINE';
  const activeId = question?.id ?? legacyQuestion?.id ?? 0;

  // MULTIPLE_CHOICE / TRUE_FALSE highlight
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);

  // MATCHING state: leftId -> rightId
  const [activeLeftId, setActiveLeftId] = useState<string | null>(null);
  const [matches, setMatches] = useState<Record<string, string>>({});

  // GROUPING state: categoryId -> itemId[]
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [groupedItems, setGroupedItems] = useState<Record<string, string[]>>({});

  // SHORT_ANSWER / NUMBER_LINE fallback state
  const [shortInput, setShortInput] = useState('');

  // MULTI_BLANK state
  const [blankInputs, setBlankInputs] = useState<string[]>([]);

  useEffect(() => {
    setSelectedChoice(null);
    setMatches({});
    setActiveLeftId(question?.pairs?.[0]?.leftId ?? null);

    const initialGroups: Record<string, string[]> = {};
    (question?.categories ?? []).forEach((cat) => {
      initialGroups[cat.id] = [];
    });
    setGroupedItems(initialGroups);
    setActiveCategoryId(question?.categories?.[0]?.id ?? null);
    setSelectedItemId(null);

    setShortInput('');
    setBlankInputs((question?.blanks ?? []).map(() => ''));
  }, [activeId, question?.pairs, question?.categories, question?.blanks]);

  const orderedRightChoices = useMemo(
    () => deterministicRightOrder(question?.pairs ?? []),
    [question?.pairs]
  );

  const pairColorByLeftId = useMemo(() => {
    const map: Record<string, string> = {};
    (question?.pairs ?? []).forEach((pair, idx) => {
      map[pair.leftId] = MATCH_COLORS[idx % MATCH_COLORS.length];
    });
    return map;
  }, [question?.pairs]);

  const rightToLeftMap = useMemo(() => {
    const map: Record<string, string> = {};
    Object.entries(matches).forEach(([leftId, rightId]) => {
      map[rightId] = leftId;
    });
    return map;
  }, [matches]);

  const assignedItemIds = useMemo(() => {
    const set = new Set<string>();
    Object.values(groupedItems).forEach((ids) => {
      ids.forEach((id) => set.add(id));
    });
    return set;
  }, [groupedItems]);

  const unassignedItems = useMemo(
    () => (question?.items ?? []).filter((item) => !assignedItemIds.has(item.id)),
    [question?.items, assignedItemIds]
  );

  const allPairsMatched =
    (question?.pairs?.length ?? 0) > 0 &&
    Object.keys(matches).length === (question?.pairs?.length ?? 0);

  const allItemsGrouped =
    (question?.items?.length ?? 0) > 0 && unassignedItems.length === 0;

  const allBlanksFilled =
    (question?.blanks?.length ?? 0) > 0 &&
    blankInputs.length === (question?.blanks?.length ?? 0) &&
    blankInputs.every((v) => v.trim().length > 0);

  const handleSelectChoice = (value: string) => {
    if (disabled) return;
    setSelectedChoice(value);
    onSubmitAnswer(value);
  };

  const handleRightMatchClick = (rightId: string) => {
    if (disabled || !activeLeftId || !question) return;

    const next: Record<string, string> = { ...matches };
    // Remove any existing pair that used this rightId so pairings stay 1-to-1
    Object.keys(next).forEach((lId) => {
      if (next[lId] === rightId) {
        delete next[lId];
      }
    });
    next[activeLeftId] = rightId;
    setMatches(next);

    const nextUnpaired = (question.pairs ?? []).find(
      (p) => !next[p.leftId]
    );
    setActiveLeftId(nextUnpaired?.leftId ?? null);
  };

  const handleResetMatches = () => {
    if (disabled || !question) return;
    setMatches({});
    setActiveLeftId(question.pairs?.[0]?.leftId ?? null);
  };

  const handleAssignItemToCategory = (itemId: string, categoryId: string) => {
    if (disabled || !question) return;
    setGroupedItems((prev) => {
      const next: Record<string, string[]> = {};
      (question.categories ?? []).forEach((cat) => {
        next[cat.id] = (prev[cat.id] ?? []).filter((id) => id !== itemId);
      });
      next[categoryId] = [...(next[categoryId] ?? []), itemId];
      return next;
    });
    setSelectedItemId(null);
  };

  const handlePoolChipClick = (itemId: string) => {
    if (disabled) return;
    if (activeCategoryId) {
      handleAssignItemToCategory(itemId, activeCategoryId);
      return;
    }
    setSelectedItemId((prev) => (prev === itemId ? null : itemId));
  };

  const handleCategoryBoxClick = (categoryId: string) => {
    if (disabled) return;
    if (selectedItemId) {
      handleAssignItemToCategory(selectedItemId, categoryId);
      return;
    }
    setActiveCategoryId(categoryId);
  };

  const handleRemoveGroupedItem = (
    itemId: string,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    e.stopPropagation();
    if (disabled || !question) return;
    setGroupedItems((prev) => {
      const next: Record<string, string[]> = {};
      (question.categories ?? []).forEach((cat) => {
        next[cat.id] = (prev[cat.id] ?? []).filter((id) => id !== itemId);
      });
      return next;
    });
  };

  const handleResetGrouping = () => {
    if (disabled || !question) return;
    const reset: Record<string, string[]> = {};
    (question.categories ?? []).forEach((cat) => {
      reset[cat.id] = [];
    });
    setGroupedItems(reset);
    setSelectedItemId(null);
    setActiveCategoryId(question.categories?.[0]?.id ?? null);
  };

  const handleShortSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (disabled) return;
    const trimmed = shortInput.trim();
    if (!trimmed) return;
    onSubmitAnswer(trimmed);
  };

  const handleMultiBlankSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (disabled || !allBlanksFilled) return;
    onSubmitAnswer(blankInputs.map((v) => v.trim()));
  };

  if (!question && !legacyQuestion) return null;

  const isFeedbackActive = Boolean(feedbackStatus);

  const resolvedFeedbackText =
    feedbackStatus === 'correct'
      ? feedbackCorrect ??
        question?.feedbackCorrect ??
        legacyQuestion?.explanation ??
        'Jawabanmu sudah tepat!'
      : feedbackStatus === 'wrong'
        ? feedbackWrong ??
          question?.feedbackWrong ??
          'Belum tepat, perhatikan kembali konsepnya.'
        : null;

  const resolvedPoints = pointsBadge ?? question?.basePoints ?? 100;
  const resolvedPhaseBadge =
    phaseBadge ?? (feedbackStatus ? 'Pembahasan' : 'Tantangan Soal');
  const resolvedContext =
    contextLabel ??
    (question
      ? `Level ${question.level} · ${question.levelName}`
      : 'Tantangan Matematika');
  const resolvedPrompt =
    isLegacyMode && legacyQuestion ? legacyQuestion.prompt : question?.prompt ?? '';
  const isOperationChain =
    question?.format === 'MULTI_BLANK' && question.id === 28;
  const correctAnswerUpper = (question?.correctAnswer ?? '').trim().toUpperCase();

  const renderPromptAndInteractive = (compactFeedback: boolean) => (
    <div
      className={`flex flex-col min-h-0 ${
        compactFeedback ? 'gap-1.5 justify-between h-full' : 'gap-1.5 sm:gap-2 justify-center'
      }`}
    >
      {/* Unified Prompt Text */}
      <p
        className={`${
          compactFeedback
            ? 'text-[11px] sm:text-xs font-semibold leading-snug max-h-[88px] overflow-y-auto pr-0.5'
            : 'text-[11px] sm:text-[13px] md:text-[15px] font-semibold leading-snug'
        } text-[#fff1c7] whitespace-pre-line break-words`}
      >
        {resolvedPrompt}
      </p>

      {/* Format-specific Interactive Area */}
      <div className="flex flex-col justify-center min-h-0">
        {/* 0. LEGACY NUMBER_LINE Display */}
        {isLegacyMode && legacyQuestion && (
          <div className="flex flex-col items-center justify-center gap-1.5 my-auto">
            <div
              className={`${
                compactFeedback
                  ? 'text-lg sm:text-2xl px-3 py-1.5'
                  : 'text-xl xs:text-2xl sm:text-3xl px-4 py-2'
              } font-extrabold text-white tracking-widest font-mono drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)] bg-[#0d221e]/75 rounded-[10px] border border-[#f4d7a1]/40 text-center w-full tabular-nums`}
            >
              {legacyQuestion.operation} = ?
            </div>
            {feedbackStatus && legacyQuestion.conceptNote && (
              <div className="w-full bg-[#0f2824]/85 px-2.5 py-1.5 rounded-[8px] border border-[#b5d48c]/30 text-[10px] sm:text-[11px] text-[#b5d48c] leading-snug">
                {legacyQuestion.conceptNote}
              </div>
            )}
          </div>
        )}

        {/* 1. MULTIPLE_CHOICE: Always horizontal 2x2 Grid (A & B top, C & D bottom) in landscape */}
        {!isLegacyMode && question?.format === 'MULTIPLE_CHOICE' && (
          <div className={`grid grid-cols-2 ${compactFeedback ? 'gap-1 sm:gap-1.5' : 'gap-1.5 sm:gap-2'}`}>
            {(question.options ?? []).map((opt) => {
              const isSelected = selectedChoice === opt.key;
              const isCorrectOption =
                compactFeedback && correctAnswerUpper === opt.key.toUpperCase();
              const isWrongSelected =
                compactFeedback &&
                isSelected &&
                !isCorrectOption &&
                feedbackStatus === 'wrong';

              const buttonClass = compactFeedback
                ? isCorrectOption
                  ? 'bg-[#1e3f28] border-[#79b85b] shadow-[0_0_0_1px_rgba(121,184,91,0.55)] opacity-100'
                  : isWrongSelected
                    ? 'bg-[#4f2014] border-[#d95d39] shadow-[0_0_0_1px_rgba(217,93,57,0.55)] opacity-100'
                    : 'bg-[#0f2824]/70 border-[#f4d7a1]/20 opacity-65'
                : isSelected
                  ? 'bg-[#24564b] border-[#ffd166] shadow-[0_0_0_1px_rgba(255,209,102,0.5)]'
                  : 'bg-[#0f2824] hover:bg-[#24564b]/80 border-[#f4d7a1]/35 hover:border-[#ffd166]/80';

              const keyBadgeClass = compactFeedback
                ? isCorrectOption
                  ? 'bg-[#79b85b] text-[#112925] border-[#79b85b]'
                  : isWrongSelected
                    ? 'bg-[#d95d39] text-[#fff1c7] border-[#d95d39]'
                    : 'bg-[#183d38] text-[#f4d7a1]/80 border-[#f4d7a1]/25'
                : isSelected
                  ? 'bg-[#ffd166] text-[#112925] border-[#ffd166]'
                  : 'bg-[#183d38] text-[#ffd166] border-[#f4d7a1]/40';

              return (
                <button
                  key={opt.key}
                  type="button"
                  disabled={disabled}
                  onClick={() => handleSelectChoice(opt.key)}
                  className={`${
                    compactFeedback
                      ? 'min-h-[34px] sm:min-h-[38px] px-2 py-1 gap-1.5'
                      : 'min-h-[36px] sm:min-h-[42px] px-2 py-1 sm:px-2.5 sm:py-1.5 gap-2'
                  } w-full flex items-center rounded-[10px] border text-left transition-all cursor-pointer active:scale-[0.98] disabled:cursor-not-allowed ${
                    compactFeedback ? '' : 'disabled:opacity-55'
                  } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffd166] ${buttonClass}`}
                >
                  <span
                    className={`${
                      compactFeedback ? 'w-5 h-5 text-[10px]' : 'w-5 h-5 sm:w-6 sm:h-6 text-[11px] sm:text-xs'
                    } rounded-[6px] shrink-0 flex items-center justify-center font-extrabold border ${keyBadgeClass}`}
                  >
                    {opt.key}
                  </span>
                  <span
                    className={`${
                      compactFeedback ? 'text-[10px] sm:text-[11px]' : 'text-[11px] sm:text-xs'
                    } font-medium leading-tight text-[#fff1c7] break-words tabular-nums flex-1 min-w-0`}
                  >
                    {opt.text}
                  </span>
                  {isCorrectOption && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#79b85b] shrink-0" />
                  )}
                  {isWrongSelected && (
                    <XCircle className="w-3.5 h-3.5 text-[#f4a261] shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* 2. TRUE_FALSE: 2 Large Buttons */}
        {!isLegacyMode && question?.format === 'TRUE_FALSE' && (
          <div className={`grid grid-cols-2 ${compactFeedback ? 'gap-1.5' : 'gap-2.5'}`}>
            {(['BENAR', 'SALAH'] as const).map((choice) => {
              const isSelected = selectedChoice === choice;
              const isCorrectOption = compactFeedback && correctAnswerUpper === choice;
              const isWrongSelected =
                compactFeedback && isSelected && !isCorrectOption && feedbackStatus === 'wrong';

              const tfClass =
                choice === 'BENAR'
                  ? isCorrectOption || (!compactFeedback && isSelected)
                    ? 'bg-[#79b85b] text-[#112925] border-[#fff1c7] shadow-lg'
                    : compactFeedback && !isWrongSelected
                      ? 'bg-[#1e3f28]/55 text-[#b5d48c]/70 border-[#79b85b]/35 opacity-65'
                      : isWrongSelected
                        ? 'bg-[#4f2014] text-[#ffe5dc] border-[#d95d39]'
                        : 'bg-[#1e3f28] hover:bg-[#2d5e3b] text-[#b5d48c] border-[#79b85b]/70 hover:border-[#ffd166]'
                  : isWrongSelected || (!compactFeedback && isSelected)
                    ? 'bg-[#d95d39] text-[#fff1c7] border-[#ffd166] shadow-lg'
                    : isCorrectOption
                      ? 'bg-[#79b85b] text-[#112925] border-[#fff1c7] shadow-lg'
                      : compactFeedback
                        ? 'bg-[#4f2014]/55 text-[#ffd4c6]/70 border-[#d95d39]/35 opacity-65'
                        : 'bg-[#4f2014] hover:bg-[#6e2d1c] text-[#ffd4c6] border-[#d95d39]/80 hover:border-[#ffd166]';

              return (
                <button
                  key={choice}
                  type="button"
                  disabled={disabled}
                  onClick={() => handleSelectChoice(choice)}
                  className={`${
                    compactFeedback
                      ? 'min-h-[40px] sm:min-h-[46px] px-2.5 py-1.5 text-xs sm:text-sm'
                      : 'min-h-[48px] sm:min-h-[58px] px-3 py-2 text-sm sm:text-base'
                  } w-full flex flex-row items-center justify-center gap-1.5 sm:gap-2 rounded-[10px] border-2 font-extrabold tracking-wide transition-all cursor-pointer active:scale-[0.97] ${
                    compactFeedback ? 'disabled:cursor-not-allowed' : 'disabled:opacity-50 disabled:cursor-not-allowed'
                  } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffd166] ${tfClass}`}
                >
                  {choice === 'BENAR' ? (
                    <CheckCircle2 className={`${compactFeedback ? 'w-4 h-4' : 'w-5 h-5'} shrink-0`} />
                  ) : (
                    <XCircle className={`${compactFeedback ? 'w-4 h-4' : 'w-5 h-5'} shrink-0`} />
                  )}
                  <span className="whitespace-nowrap">{choice}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* 3. MATCHING: Click-to-Pair */}
        {!isLegacyMode && question?.format === 'MATCHING' && (
          <div className={`flex flex-col ${compactFeedback ? 'gap-1' : 'gap-1.5'}`}>
            {!compactFeedback && (
              <p className="text-[10px] sm:text-[11px] text-[#b5d48c]">
                Ketuk item kiri, lalu ketuk pasangan yang tepat di kanan.
              </p>
            )}
            <div className="grid grid-cols-2 gap-1.5">
              {/* Left Column */}
              <div className="flex flex-col gap-1">
                {(question.pairs ?? []).map((pair) => {
                  const isActive = activeLeftId === pair.leftId;
                  const pairedRight = matches[pair.leftId];
                  const pairStyle = pairedRight
                    ? pairColorByLeftId[pair.leftId]
                    : '';
                  return (
                    <button
                      key={pair.leftId}
                      type="button"
                      disabled={disabled}
                      onClick={() => setActiveLeftId(pair.leftId)}
                      className={`${
                        compactFeedback ? 'min-h-[30px] px-1.5 py-1' : 'min-h-[36px] sm:min-h-[40px] px-2 py-1'
                      } w-full flex items-center justify-between gap-1 rounded-[8px] border text-left transition-all cursor-pointer active:scale-[0.98] disabled:opacity-65 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffd166] ${
                        isActive && !compactFeedback
                          ? 'bg-[#24564b] border-[#ffd166] ring-1 ring-[#ffd166]/60'
                          : pairedRight
                            ? pairStyle
                            : 'bg-[#0f2824] hover:bg-[#24564b]/60 border-[#f4d7a1]/35'
                      }`}
                    >
                      <span className="text-[10px] sm:text-[11px] font-semibold leading-tight break-words tabular-nums">
                        {pair.leftId}. {pair.leftText}
                      </span>
                      {pairedRight && (
                        <span className="text-[9px] font-black px-1 py-0.5 rounded-[5px] bg-[#112925]/75 text-[#ffd166] shrink-0">
                          {pairedRight}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Right Column */}
              <div className="flex flex-col gap-1">
                {orderedRightChoices.map((choice) => {
                  const matchedLeftId = rightToLeftMap[choice.rightId];
                  const pairStyle = matchedLeftId
                    ? pairColorByLeftId[matchedLeftId]
                    : '';
                  return (
                    <button
                      key={choice.rightId}
                      type="button"
                      disabled={disabled || !activeLeftId}
                      onClick={() => handleRightMatchClick(choice.rightId)}
                      className={`${
                        compactFeedback ? 'min-h-[30px] px-1.5 py-1' : 'min-h-[36px] sm:min-h-[40px] px-2 py-1'
                      } w-full flex items-center justify-between gap-1 rounded-[8px] border text-left transition-all cursor-pointer active:scale-[0.98] disabled:opacity-65 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffd166] ${
                        matchedLeftId
                          ? pairStyle
                          : 'bg-[#0f2824] hover:bg-[#24564b]/80 border-[#f4d7a1]/35 hover:border-[#ffd166]/80'
                      }`}
                    >
                      <span className="text-[10px] sm:text-[11px] font-medium leading-tight break-words tabular-nums">
                        {choice.rightId}. {choice.rightText}
                      </span>
                      {matchedLeftId && (
                        <span className="text-[9px] font-black px-1 py-0.5 rounded-[5px] bg-[#112925]/75 text-[#ffd166] shrink-0 tabular-nums">
                          {matchedLeftId}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {!compactFeedback && (
              <div className="flex items-center gap-2 pt-0.5">
                <button
                  type="button"
                  disabled={disabled || Object.keys(matches).length === 0}
                  onClick={handleResetMatches}
                  className="min-h-[36px] sm:min-h-[40px] px-3 flex items-center justify-center gap-1.5 bg-[#0f2824] hover:bg-[#24564b] disabled:opacity-40 disabled:cursor-not-allowed text-[#fff1c7] text-xs font-bold rounded-[10px] border border-[#f4d7a1]/40 transition-all cursor-pointer active:scale-95 shrink-0 whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
                <button
                  type="button"
                  disabled={disabled || !allPairsMatched}
                  onClick={() => onSubmitAnswer(matches)}
                  className="min-h-[36px] sm:min-h-[40px] flex-1 px-4 flex items-center justify-center gap-1.5 bg-[#d95d39] hover:bg-[#c04a28] disabled:opacity-40 disabled:cursor-not-allowed text-[#fff1c7] text-xs sm:text-sm font-extrabold rounded-[10px] border border-[#f4d7a1] shadow transition-all cursor-pointer active:scale-95 whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" />
                  Kirim Jawaban
                </button>
              </div>
            )}
          </div>
        )}

        {/* 4. GROUPING: Clickable Chips + Category Buckets */}
        {!isLegacyMode && question?.format === 'GROUPING' && (
          <div className={`flex flex-col ${compactFeedback ? 'gap-1' : 'gap-1.5'}`}>
            {/* Unassigned Pool */}
            {!compactFeedback && (
              <div className="flex flex-wrap items-center gap-1 p-1.5 rounded-[10px] bg-[#0f2824]/90 border border-[#f4d7a1]/25 min-h-[38px]">
                {unassignedItems.length > 0 ? (
                  unassignedItems.map((item) => {
                    const isChipSelected = selectedItemId === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => handlePoolChipClick(item.id)}
                        className={`min-h-[32px] min-w-[36px] px-2.5 rounded-[8px] border font-mono font-bold text-xs tabular-nums transition-all cursor-pointer active:scale-95 disabled:opacity-50 ${
                          isChipSelected
                            ? 'bg-[#ffd166] text-[#112925] border-white shadow'
                            : 'bg-[#183d38] hover:bg-[#24564b] text-[#fff1c7] border-[#f4d7a1]/50 hover:border-[#ffd166]'
                        }`}
                      >
                        {item.value}
                      </button>
                    );
                  })
                ) : (
                  <span className="text-[10px] sm:text-[11px] text-[#b5d48c] font-medium px-1">
                    Semua bilangan sudah dikelompokkan. Tekan Kirim Jawaban!
                  </span>
                )}
              </div>
            )}

            {/* Category Buckets */}
            <div className="grid grid-cols-2 gap-1.5">
              {(question.categories ?? []).map((cat) => {
                const isActiveTarget = activeCategoryId === cat.id;
                const itemIds = groupedItems[cat.id] ?? [];
                return (
                  <div
                    key={cat.id}
                    className={`flex flex-col gap-1 p-1.5 rounded-[10px] border transition-colors ${
                      isActiveTarget && !compactFeedback
                        ? 'bg-[#24564b]/60 border-[#ffd166]'
                        : 'bg-[#0f2824]/80 border-[#f4d7a1]/30'
                    }`}
                  >
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => handleCategoryBoxClick(cat.id)}
                      className={`min-h-[28px] sm:min-h-[32px] w-full px-2 py-0.5 rounded-[6px] text-[10px] sm:text-[11px] font-extrabold text-left flex items-center justify-between gap-1 cursor-pointer transition-colors disabled:opacity-75 ${
                        isActiveTarget && !compactFeedback
                          ? 'bg-[#ffd166] text-[#112925]'
                          : 'bg-[#183d38] hover:bg-[#24564b] text-[#ffd166]'
                      }`}
                    >
                      <span className="truncate">{cat.label}</span>
                      <span className="text-[10px] font-bold tabular-nums opacity-85 shrink-0">
                        {itemIds.length}
                      </span>
                    </button>

                    <div className="flex flex-wrap gap-1 min-h-[26px]">
                      {itemIds.map((id) => {
                        const item = (question.items ?? []).find((it) => it.id === id);
                        if (!item) return null;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            disabled={disabled}
                            onClick={(e) => handleRemoveGroupedItem(item.id, e)}
                            title="Ketuk untuk kembalikan ke atas"
                            className="min-h-[26px] min-w-[30px] px-2 rounded-[6px] bg-[#183d38] hover:bg-[#4f2014] border border-[#b5d48c]/60 text-[#fff1c7] font-mono font-bold text-[10px] sm:text-[11px] tabular-nums flex items-center justify-center gap-0.5 cursor-pointer transition-colors active:scale-95 disabled:opacity-75"
                          >
                            <span>{item.value}</span>
                            {!compactFeedback && <X className="w-2.5 h-2.5 text-[#f4d7a1]" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {!compactFeedback && (
              <div className="flex items-center gap-2 pt-0.5">
                <button
                  type="button"
                  disabled={disabled || assignedItemIds.size === 0}
                  onClick={handleResetGrouping}
                  className="min-h-[36px] sm:min-h-[40px] px-3 flex items-center justify-center gap-1.5 bg-[#0f2824] hover:bg-[#24564b] disabled:opacity-40 disabled:cursor-not-allowed text-[#fff1c7] text-xs font-bold rounded-[10px] border border-[#f4d7a1]/40 transition-all cursor-pointer active:scale-95 shrink-0 whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
                <button
                  type="button"
                  disabled={disabled || !allItemsGrouped}
                  onClick={() => onSubmitAnswer(groupedItems)}
                  className="min-h-[36px] sm:min-h-[40px] flex-1 px-4 flex items-center justify-center gap-1.5 bg-[#d95d39] hover:bg-[#c04a28] disabled:opacity-40 disabled:cursor-not-allowed text-[#fff1c7] text-xs sm:text-sm font-extrabold rounded-[10px] border border-[#f4d7a1] shadow transition-all cursor-pointer active:scale-95 whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" />
                  Kirim Jawaban
                </button>
              </div>
            )}
          </div>
        )}

        {/* 5. SHORT_ANSWER */}
        {!isLegacyMode && question?.format === 'SHORT_ANSWER' && (
          <form onSubmit={handleShortSubmit} className="flex flex-col gap-1.5">
            <label className="text-[10px] sm:text-[11px] font-semibold text-[#b5d48c]">
              Jawabanmu
              <input
                type="text"
                value={shortInput}
                disabled={disabled}
                onChange={(e) => setShortInput(e.target.value)}
                placeholder="Ketik angka atau jawaban di sini..."
                autoComplete="off"
                className={`mt-1 w-full ${
                  compactFeedback ? 'min-h-[34px] py-1 text-xs' : 'min-h-[38px] sm:min-h-[42px] py-1.5 text-sm'
                } px-3 rounded-[10px] bg-[#0f2824] border border-[#f4d7a1]/50 focus:border-[#ffd166] focus:outline-none focus:ring-2 focus:ring-[#ffd166]/40 font-mono font-bold text-[#fff1c7] placeholder:text-[#d8e2dc]/45 placeholder:font-sans placeholder:font-normal select-text tabular-nums disabled:opacity-70`}
              />
            </label>
            {!compactFeedback && (
              <button
                type="submit"
                disabled={disabled || shortInput.trim().length === 0}
                className="min-h-[36px] sm:min-h-[40px] w-full px-4 flex items-center justify-center gap-1.5 bg-[#d95d39] hover:bg-[#c04a28] disabled:opacity-40 disabled:cursor-not-allowed text-[#fff1c7] text-xs sm:text-sm font-extrabold rounded-[10px] border border-[#f4d7a1] shadow transition-all cursor-pointer active:scale-95 whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                Kirim Jawaban
              </button>
            )}
          </form>
        )}

        {/* 6. MULTI_BLANK (Operation Chain No. 28 & Fill-in Sentence No. 38) */}
        {!isLegacyMode && question?.format === 'MULTI_BLANK' && (
          <form onSubmit={handleMultiBlankSubmit} className="flex flex-col gap-1.5">
            {isOperationChain ? (
              <div className="flex flex-wrap items-center justify-center gap-1.5 p-2 rounded-[10px] bg-[#0f2824]/90 border border-[#f4d7a1]/30">
                {(question.blanks ?? []).map((blank, idx) => (
                  <React.Fragment key={blank.id}>
                    <label className="flex flex-col items-center gap-0.5 min-w-[60px] flex-1 max-w-[100px]">
                      <span className="text-[9.5px] font-bold text-[#b5d48c] whitespace-nowrap">
                        {blank.label}
                      </span>
                      <input
                        type="text"
                        value={blankInputs[idx] ?? ''}
                        disabled={disabled}
                        onChange={(e) => {
                          const val = e.target.value;
                          setBlankInputs((prev) => {
                            const next = [...prev];
                            next[idx] = val;
                            return next;
                          });
                        }}
                        placeholder={blank.placeholder ?? '...'}
                        autoComplete="off"
                        className="w-full min-h-[34px] sm:min-h-[38px] px-2 py-1 text-center rounded-[8px] bg-[#183d38] border-2 border-[#f4d7a1]/50 focus:border-[#ffd166] focus:outline-none focus:ring-2 focus:ring-[#ffd166]/40 text-xs sm:text-sm font-mono font-extrabold text-[#ffd166] placeholder:text-[#d8e2dc]/40 select-text tabular-nums disabled:opacity-70"
                      />
                    </label>
                    {idx < (question.blanks?.length ?? 0) - 1 && (
                      <span
                        aria-hidden="true"
                        className="flex items-center justify-center pt-3.5 text-[#ffd166] shrink-0"
                      >
                        <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-1.5">
                {(question.blanks ?? []).map((blank, idx) => (
                  <label key={blank.id} className="flex flex-col gap-0.5 min-w-0">
                    <span className="text-[9.5px] sm:text-[10.5px] font-bold text-[#b5d48c] truncate">
                      {blank.label}
                    </span>
                    <input
                      type="text"
                      value={blankInputs[idx] ?? ''}
                      disabled={disabled}
                      onChange={(e) => {
                        const val = e.target.value;
                        setBlankInputs((prev) => {
                          const next = [...prev];
                          next[idx] = val;
                          return next;
                        });
                      }}
                      placeholder={blank.placeholder ?? '...'}
                      autoComplete="off"
                      className="w-full min-h-[34px] sm:min-h-[38px] px-2 py-1 rounded-[8px] bg-[#0f2824] border border-[#f4d7a1]/50 focus:border-[#ffd166] focus:outline-none focus:ring-2 focus:ring-[#ffd166]/40 text-[11px] sm:text-xs font-semibold text-[#fff1c7] placeholder:text-[#d8e2dc]/45 placeholder:font-normal select-text tabular-nums disabled:opacity-70"
                    />
                  </label>
                ))}
              </div>
            )}

            {!compactFeedback && (
              <button
                type="submit"
                disabled={disabled || !allBlanksFilled}
                className="min-h-[36px] sm:min-h-[40px] w-full px-4 flex items-center justify-center gap-1.5 bg-[#d95d39] hover:bg-[#c04a28] disabled:opacity-40 disabled:cursor-not-allowed text-[#fff1c7] text-xs sm:text-sm font-extrabold rounded-[10px] border border-[#f4d7a1] shadow transition-all cursor-pointer active:scale-95 whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                Kirim Jawaban
              </button>
            )}
          </form>
        )}
      </div>
    </div>
  );

  return (
    <div className="w-full flex flex-col justify-between gap-1.5 text-[#fff1c7] box-border min-h-0">
      {/* Unified Compact Landscape Header */}
      <div className="flex flex-col gap-1 min-w-0 shrink-0">
        <div className="flex items-center justify-between gap-2 flex-nowrap">
          <div className="flex items-center gap-1.5 min-w-0 overflow-hidden">
            <span className="px-1.5 sm:px-2 py-0.5 rounded-[6px] bg-[#24564b] border border-[#f4d7a1]/45 text-[9.5px] sm:text-[10px] font-extrabold uppercase tracking-wider text-[#ffd166] whitespace-nowrap shrink-0">
              {resolvedPhaseBadge}
            </span>
            <span className="text-[10px] sm:text-[11px] font-semibold text-[#f4d7a1] truncate shrink-0">
              {resolvedContext}
            </span>
            {question && contextLabel && (
              <span className="hidden xs:inline text-[10px] sm:text-[11px] font-semibold tracking-wide text-[#ffd166]/90 font-serif truncate">
                · Level {question.level} ({question.levelName})
              </span>
            )}
          </div>
          <span className="px-1.5 sm:px-2 py-0.5 rounded-[6px] bg-[#0f2824] border border-[#79b85b]/50 text-[10px] sm:text-[11px] font-extrabold text-[#b5d48c] tabular-nums whitespace-nowrap shrink-0">
            Poin: +{resolvedPoints}
          </span>
        </div>

        {/* Unified Timer Slot (Active Challenge only) */}
        {timerSlot && <div>{timerSlot}</div>}
      </div>

      {/* Main Content Area: 1-column during active challenge, 2-column side-by-side during feedback */}
      {isFeedbackActive ? (
        <div className="grid grid-cols-12 gap-2 sm:gap-2.5 items-stretch min-h-0 flex-1">
          {/* LEFT COLUMN (~58%): Compact Prompt + Option Review */}
          <div className="col-span-7 min-w-0 min-h-0 flex flex-col justify-center">
            {renderPromptAndInteractive(true)}
          </div>

          {/* RIGHT COLUMN (~42%): Always-Visible Hasil & Pembahasan Panel */}
          <div
            role="status"
            className={`col-span-5 min-w-0 min-h-0 flex flex-col justify-between gap-1.5 p-2 sm:p-2.5 rounded-[12px] border-2 shadow-inner ${
              feedbackStatus === 'correct'
                ? 'bg-[#1e3f28]/95 border-[#79b85b] text-[#e6f5d8]'
                : 'bg-[#4f2014]/95 border-[#d95d39] text-[#ffe5dc]'
            }`}
          >
            {/* Status Header */}
            <div className="flex flex-col gap-1 shrink-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                {feedbackStatus === 'correct' ? (
                  <CheckCircle2 className="w-4 h-4 text-[#79b85b] shrink-0 animate-badge-pop-bounce" />
                ) : (
                  <XCircle className="w-5 h-5 text-[#ff8a65] shrink-0 animate-badge-pop-bounce" />
                )}
                <span
                  className={`px-2 py-0.5 rounded-[5px] text-[10px] sm:text-[11px] font-black uppercase tracking-wider tabular-nums whitespace-nowrap shadow-sm ${
                    feedbackStatus === 'correct'
                      ? 'bg-[#79b85b] text-[#112925]'
                      : 'bg-[#d95d39] text-[#fff1c7]'
                  }`}
                >
                  {feedbackStatus === 'correct'
                    ? pointsEarned !== undefined
                      ? `✓ BENAR! (+${pointsEarned})`
                      : '✓ BENAR!'
                    : '✗ YAH, BELUM TEPAT!'}
                </span>
                <span className="text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wider text-[#ffd166]">
                  PEMBAHASAN
                </span>
              </div>

              {winnerLabel && (
                <div className="px-1.5 py-0.5 rounded-[6px] bg-[#0f2824]/75 border border-[#ffd166]/40 text-[9.5px] sm:text-[10px] font-bold text-[#ffd166] truncate">
                  {winnerLabel}
                </div>
              )}
            </div>

            {/* Explanation Body */}
            <div className="flex-1 min-h-0 overflow-y-auto pr-0.5">
              <p className="text-[11px] sm:text-xs font-medium leading-snug break-words text-[#fff1c7]">
                {resolvedFeedbackText}
              </p>
            </div>

            {/* Auto-Advance Countdown Pill */}
            {autoAdvanceSeconds !== null && (
              <div className="shrink-0 flex items-center justify-center px-2 py-1 rounded-[7px] bg-[#0f2824]/85 border border-[#f4d7a1]/35 text-[10px] sm:text-[11px] font-extrabold text-[#ffd166] tabular-nums whitespace-nowrap">
                {autoAdvanceSeconds > 0
                  ? `Lanjut otomatis dalam ${autoAdvanceSeconds}d`
                  : 'Melanjutkan...'}
              </div>
            )}
          </div>
        </div>
      ) : (
        renderPromptAndInteractive(false)
      )}
    </div>
  );
};
