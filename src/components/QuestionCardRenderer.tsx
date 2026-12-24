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

  const resolvedFeedbackText =
    feedbackStatus === 'correct'
      ? feedbackCorrect ?? question?.feedbackCorrect ?? legacyQuestion?.explanation
      : feedbackStatus === 'wrong'
        ? feedbackWrong ?? question?.feedbackWrong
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

  return (
    <div className="w-full h-full flex flex-col justify-between gap-2 text-[#fff1c7] box-border">
      {/* Unified Header: Context, Phase Badge, Points Badge */}
      <div className="flex flex-col gap-1.5 min-w-0 shrink-0">
        <div className="flex items-center justify-between gap-1.5 flex-wrap">
          <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
            <span className="px-2 py-0.5 rounded-[6px] bg-[#24564b] border border-[#f4d7a1]/45 text-[10px] font-extrabold uppercase tracking-wider text-[#ffd166] whitespace-nowrap">
              {resolvedPhaseBadge}
            </span>
            <span className="text-[10px] sm:text-[11px] font-semibold text-[#f4d7a1] truncate">
              {resolvedContext}
            </span>
          </div>
          <span className="px-2 py-0.5 rounded-[6px] bg-[#0f2824] border border-[#79b85b]/50 text-[10px] sm:text-[11px] font-extrabold text-[#b5d48c] tabular-nums whitespace-nowrap shrink-0">
            {resolvedPoints} poin
          </span>
        </div>

        {/* Subtitle level indicator when contextLabel overrides level text */}
        {question && contextLabel && (
          <div className="text-[10px] font-semibold tracking-wide text-[#ffd166]/90 font-serif truncate">
            Level {question.level} · {question.levelName}
          </div>
        )}

        {/* Unified Timer Slot */}
        {timerSlot && <div className="pt-0.5">{timerSlot}</div>}

        {/* Unified Prompt Text */}
        <p className="text-xs sm:text-sm text-[#fff1c7] font-semibold leading-snug whitespace-pre-line break-words">
          {resolvedPrompt}
        </p>
      </div>

      {/* Format-specific Interactive Area */}
      <div className="flex-1 flex flex-col justify-center min-h-0 py-1">
        {/* 0. LEGACY NUMBER_LINE Display */}
        {isLegacyMode && legacyQuestion && (
          <div className="flex flex-col items-center justify-center gap-2.5 my-auto">
            <div className="text-2xl xs:text-3xl sm:text-4xl font-extrabold text-white tracking-widest font-mono drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)] bg-[#0d221e]/75 px-4 py-2.5 rounded-[12px] border border-[#f4d7a1]/40 text-center w-full tabular-nums">
              {legacyQuestion.operation} = ?
            </div>
            {feedbackStatus && legacyQuestion.conceptNote && (
              <div className="w-full bg-[#0f2824]/85 p-2 sm:p-2.5 rounded-[10px] border border-[#b5d48c]/30 text-[10px] sm:text-[11px] text-[#b5d48c] leading-relaxed">
                {legacyQuestion.conceptNote}
              </div>
            )}
          </div>
        )}

        {/* 1. MULTIPLE_CHOICE: Responsive 1 col on small phones, 2x2 on tablet/desktop */}
        {!isLegacyMode && question?.format === 'MULTIPLE_CHOICE' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {(question.options ?? []).map((opt) => {
              const isSelected = selectedChoice === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  disabled={disabled}
                  onClick={() => handleSelectChoice(opt.key)}
                  className={`min-h-[44px] w-full flex items-start sm:items-center gap-2 px-2.5 py-2 rounded-[10px] border text-left transition-all cursor-pointer active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffd166] ${
                    isSelected
                      ? 'bg-[#24564b] border-[#ffd166] shadow-[0_0_0_1px_rgba(255,209,102,0.5)]'
                      : 'bg-[#0f2824] hover:bg-[#24564b]/80 border-[#f4d7a1]/35 hover:border-[#ffd166]/80'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-[6px] shrink-0 flex items-center justify-center text-xs font-extrabold border ${
                      isSelected
                        ? 'bg-[#ffd166] text-[#112925] border-[#ffd166]'
                        : 'bg-[#183d38] text-[#ffd166] border-[#f4d7a1]/40'
                    }`}
                  >
                    {opt.key}
                  </span>
                  <span className="text-[11px] sm:text-xs font-medium leading-snug text-[#fff1c7] break-words tabular-nums">
                    {opt.text}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* 2. TRUE_FALSE: 2 Large Buttons */}
        {!isLegacyMode && question?.format === 'TRUE_FALSE' && (
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={disabled}
              onClick={() => handleSelectChoice('BENAR')}
              className={`min-h-[56px] sm:min-h-[64px] w-full flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2 px-3 py-2.5 rounded-[10px] border-2 font-extrabold text-sm sm:text-base tracking-wide transition-all cursor-pointer active:scale-[0.97] disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffd166] ${
                selectedChoice === 'BENAR'
                  ? 'bg-[#79b85b] text-[#112925] border-[#fff1c7] shadow-lg'
                  : 'bg-[#1e3f28] hover:bg-[#2d5e3b] text-[#b5d48c] border-[#79b85b]/70 hover:border-[#ffd166]'
              }`}
            >
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span className="whitespace-nowrap">BENAR</span>
            </button>

            <button
              type="button"
              disabled={disabled}
              onClick={() => handleSelectChoice('SALAH')}
              className={`min-h-[56px] sm:min-h-[64px] w-full flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2 px-3 py-2.5 rounded-[10px] border-2 font-extrabold text-sm sm:text-base tracking-wide transition-all cursor-pointer active:scale-[0.97] disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffd166] ${
                selectedChoice === 'SALAH'
                  ? 'bg-[#d95d39] text-[#fff1c7] border-[#ffd166] shadow-lg'
                  : 'bg-[#4f2014] hover:bg-[#6e2d1c] text-[#ffd4c6] border-[#d95d39]/80 hover:border-[#ffd166]'
              }`}
            >
              <XCircle className="w-5 h-5 shrink-0" />
              <span className="whitespace-nowrap">SALAH</span>
            </button>
          </div>
        )}

        {/* 3. MATCHING: Click-to-Pair */}
        {!isLegacyMode && question?.format === 'MATCHING' && (
          <div className="flex flex-col gap-2">
            <p className="text-[10px] sm:text-[11px] text-[#b5d48c]">
              Ketuk item kiri, lalu ketuk pasangan yang tepat di kanan.
            </p>
            <div className="grid grid-cols-2 gap-2">
              {/* Left Column */}
              <div className="flex flex-col gap-1.5">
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
                      className={`min-h-[44px] w-full flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-[10px] border text-left transition-all cursor-pointer active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffd166] ${
                        isActive
                          ? 'bg-[#24564b] border-[#ffd166] ring-1 ring-[#ffd166]/60'
                          : pairedRight
                            ? pairStyle
                            : 'bg-[#0f2824] hover:bg-[#24564b]/60 border-[#f4d7a1]/35'
                      }`}
                    >
                      <span className="text-[11px] sm:text-xs font-semibold leading-tight break-words tabular-nums">
                        {pair.leftId}. {pair.leftText}
                      </span>
                      {pairedRight && (
                        <span className="text-[10px] font-black px-1.5 py-0.5 rounded-[6px] bg-[#112925]/75 text-[#ffd166] shrink-0">
                          {pairedRight}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Right Column */}
              <div className="flex flex-col gap-1.5">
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
                      className={`min-h-[44px] w-full flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-[10px] border text-left transition-all cursor-pointer active:scale-[0.98] disabled:opacity-55 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffd166] ${
                        matchedLeftId
                          ? pairStyle
                          : 'bg-[#0f2824] hover:bg-[#24564b]/80 border-[#f4d7a1]/35 hover:border-[#ffd166]/80'
                      }`}
                    >
                      <span className="text-[11px] sm:text-xs font-medium leading-tight break-words tabular-nums">
                        {choice.rightId}. {choice.rightText}
                      </span>
                      {matchedLeftId && (
                        <span className="text-[10px] font-black px-1.5 py-0.5 rounded-[6px] bg-[#112925]/75 text-[#ffd166] shrink-0 tabular-nums">
                          {matchedLeftId}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                disabled={disabled || Object.keys(matches).length === 0}
                onClick={handleResetMatches}
                className="min-h-[44px] px-3 flex items-center justify-center gap-1.5 bg-[#0f2824] hover:bg-[#24564b] disabled:opacity-40 disabled:cursor-not-allowed text-[#fff1c7] text-xs font-bold rounded-[10px] border border-[#f4d7a1]/40 transition-all cursor-pointer active:scale-95 shrink-0 whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
              <button
                type="button"
                disabled={disabled || !allPairsMatched}
                onClick={() => onSubmitAnswer(matches)}
                className="min-h-[44px] flex-1 px-4 flex items-center justify-center gap-1.5 bg-[#d95d39] hover:bg-[#c04a28] disabled:opacity-40 disabled:cursor-not-allowed text-[#fff1c7] text-xs sm:text-sm font-extrabold rounded-[10px] border border-[#f4d7a1] shadow transition-all cursor-pointer active:scale-95 whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                Kirim Jawaban
              </button>
            </div>
          </div>
        )}

        {/* 4. GROUPING: Clickable Chips + Category Buckets */}
        {!isLegacyMode && question?.format === 'GROUPING' && (
          <div className="flex flex-col gap-2">
            {/* Unassigned Pool */}
            <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-[10px] bg-[#0f2824]/90 border border-[#f4d7a1]/25 min-h-[48px]">
              {unassignedItems.length > 0 ? (
                unassignedItems.map((item) => {
                  const isChipSelected = selectedItemId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => handlePoolChipClick(item.id)}
                      className={`min-h-[44px] min-w-[44px] px-3 rounded-[10px] border font-mono font-bold text-xs sm:text-sm tabular-nums transition-all cursor-pointer active:scale-95 disabled:opacity-50 ${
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
                <span className="text-[11px] text-[#b5d48c] font-medium px-1">
                  Semua bilangan sudah dikelompokkan. Tekan Kirim Jawaban!
                </span>
              )}
            </div>

            {/* Category Buckets */}
            <div className="grid grid-cols-2 gap-2">
              {(question.categories ?? []).map((cat) => {
                const isActiveTarget = activeCategoryId === cat.id;
                const itemIds = groupedItems[cat.id] ?? [];
                return (
                  <div
                    key={cat.id}
                    className={`flex flex-col gap-1.5 p-2 rounded-[10px] border transition-colors ${
                      isActiveTarget
                        ? 'bg-[#24564b]/60 border-[#ffd166]'
                        : 'bg-[#0f2824]/80 border-[#f4d7a1]/30'
                    }`}
                  >
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => handleCategoryBoxClick(cat.id)}
                      className={`min-h-[44px] w-full px-2 py-1 rounded-[8px] text-[11px] sm:text-xs font-extrabold text-left flex items-center justify-between gap-1 cursor-pointer transition-colors disabled:opacity-50 ${
                        isActiveTarget
                          ? 'bg-[#ffd166] text-[#112925]'
                          : 'bg-[#183d38] hover:bg-[#24564b] text-[#ffd166]'
                      }`}
                    >
                      <span className="truncate">{cat.label}</span>
                      <span className="text-[10px] font-bold tabular-nums opacity-85 shrink-0">
                        {itemIds.length}
                      </span>
                    </button>

                    <div className="flex flex-wrap gap-1 min-h-[36px]">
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
                            className="min-h-[44px] min-w-[44px] px-2.5 rounded-[8px] bg-[#183d38] hover:bg-[#4f2014] border border-[#b5d48c]/60 text-[#fff1c7] font-mono font-bold text-xs tabular-nums flex items-center justify-center gap-1 cursor-pointer transition-colors active:scale-95 disabled:opacity-50"
                          >
                            <span>{item.value}</span>
                            <X className="w-3 h-3 text-[#f4d7a1]" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                disabled={disabled || assignedItemIds.size === 0}
                onClick={handleResetGrouping}
                className="min-h-[44px] px-3 flex items-center justify-center gap-1.5 bg-[#0f2824] hover:bg-[#24564b] disabled:opacity-40 disabled:cursor-not-allowed text-[#fff1c7] text-xs font-bold rounded-[10px] border border-[#f4d7a1]/40 transition-all cursor-pointer active:scale-95 shrink-0 whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
              <button
                type="button"
                disabled={disabled || !allItemsGrouped}
                onClick={() => onSubmitAnswer(groupedItems)}
                className="min-h-[44px] flex-1 px-4 flex items-center justify-center gap-1.5 bg-[#d95d39] hover:bg-[#c04a28] disabled:opacity-40 disabled:cursor-not-allowed text-[#fff1c7] text-xs sm:text-sm font-extrabold rounded-[10px] border border-[#f4d7a1] shadow transition-all cursor-pointer active:scale-95 whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                Kirim Jawaban
              </button>
            </div>
          </div>
        )}

        {/* 5. SHORT_ANSWER */}
        {!isLegacyMode && question?.format === 'SHORT_ANSWER' && (
          <form onSubmit={handleShortSubmit} className="flex flex-col gap-2">
            <label className="text-[11px] font-semibold text-[#b5d48c]">
              Jawabanmu
              <input
                type="text"
                value={shortInput}
                disabled={disabled}
                onChange={(e) => setShortInput(e.target.value)}
                placeholder="Ketik angka atau jawaban di sini..."
                autoComplete="off"
                className="mt-1 w-full min-h-[44px] px-3 py-2 rounded-[10px] bg-[#0f2824] border border-[#f4d7a1]/50 focus:border-[#ffd166] focus:outline-none focus:ring-2 focus:ring-[#ffd166]/40 text-sm font-mono font-bold text-[#fff1c7] placeholder:text-[#d8e2dc]/45 placeholder:font-sans placeholder:font-normal select-text tabular-nums disabled:opacity-50"
              />
            </label>
            <button
              type="submit"
              disabled={disabled || shortInput.trim().length === 0}
              className="min-h-[44px] w-full px-4 flex items-center justify-center gap-1.5 bg-[#d95d39] hover:bg-[#c04a28] disabled:opacity-40 disabled:cursor-not-allowed text-[#fff1c7] text-xs sm:text-sm font-extrabold rounded-[10px] border border-[#f4d7a1] shadow transition-all cursor-pointer active:scale-95 whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              Kirim Jawaban
            </button>
          </form>
        )}

        {/* 6. MULTI_BLANK (Operation Chain No. 28 & Fill-in Sentence No. 38) */}
        {!isLegacyMode && question?.format === 'MULTI_BLANK' && (
          <form onSubmit={handleMultiBlankSubmit} className="flex flex-col gap-2.5">
            {isOperationChain ? (
              <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 p-2.5 rounded-[10px] bg-[#0f2824]/90 border border-[#f4d7a1]/30">
                {(question.blanks ?? []).map((blank, idx) => (
                  <React.Fragment key={blank.id}>
                    <label className="flex flex-col items-center gap-1 min-w-[70px] flex-1 max-w-[110px]">
                      <span className="text-[10px] font-bold text-[#b5d48c] whitespace-nowrap">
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
                        className="w-full min-h-[44px] px-2 py-1.5 text-center rounded-[10px] bg-[#183d38] border-2 border-[#f4d7a1]/50 focus:border-[#ffd166] focus:outline-none focus:ring-2 focus:ring-[#ffd166]/40 text-sm font-mono font-extrabold text-[#ffd166] placeholder:text-[#d8e2dc]/40 select-text tabular-nums disabled:opacity-50"
                      />
                    </label>
                    {idx < (question.blanks?.length ?? 0) - 1 && (
                      <span
                        aria-hidden="true"
                        className="flex items-center justify-center pt-4 text-[#ffd166] shrink-0"
                      >
                        <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(question.blanks ?? []).map((blank, idx) => (
                  <label key={blank.id} className="flex flex-col gap-1 min-w-0">
                    <span className="text-[10px] sm:text-[11px] font-bold text-[#b5d48c] truncate">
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
                      className="w-full min-h-[44px] px-2.5 py-1.5 rounded-[10px] bg-[#0f2824] border border-[#f4d7a1]/50 focus:border-[#ffd166] focus:outline-none focus:ring-2 focus:ring-[#ffd166]/40 text-xs sm:text-sm font-semibold text-[#fff1c7] placeholder:text-[#d8e2dc]/45 placeholder:font-normal select-text tabular-nums disabled:opacity-50"
                    />
                  </label>
                ))}
              </div>
            )}

            <button
              type="submit"
              disabled={disabled || !allBlanksFilled}
              className="min-h-[44px] w-full px-4 flex items-center justify-center gap-1.5 bg-[#d95d39] hover:bg-[#c04a28] disabled:opacity-40 disabled:cursor-not-allowed text-[#fff1c7] text-xs sm:text-sm font-extrabold rounded-[10px] border border-[#f4d7a1] shadow transition-all cursor-pointer active:scale-95 whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              Kirim Jawaban
            </button>
          </form>
        )}
      </div>

      {/* Optional Feedback Banner (dual-coded: icon + explicit text + border) */}
      {resolvedFeedbackText && (
        <div
          role="status"
          className={`flex items-start gap-2 p-2 sm:p-2.5 rounded-[10px] border text-[11px] sm:text-xs leading-snug ${
            feedbackStatus === 'correct'
              ? 'bg-[#1e3f28]/90 border-[#79b85b] text-[#e6f5d8]'
              : 'bg-[#4f2014]/90 border-[#d95d39] text-[#ffe5dc]'
          }`}
        >
          {feedbackStatus === 'correct' ? (
            <CheckCircle2 className="w-4 h-4 text-[#79b85b] shrink-0 mt-0.5" />
          ) : (
            <XCircle className="w-4 h-4 text-[#f4a261] shrink-0 mt-0.5" />
          )}
          <div className="min-w-0">
            <span className="font-extrabold mr-1">
              {feedbackStatus === 'correct' ? 'Benar!' : 'Belum tepat!'}
            </span>
            <span>{resolvedFeedbackText}</span>
          </div>
        </div>
      )}
    </div>
  );
};
