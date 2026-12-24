import React, { useEffect, useMemo, useRef } from 'react';
import { Award, Crown, LogOut, Medal, RotateCcw, Sparkles, Trophy, Zap } from 'lucide-react';
import {
  GameMode,
  GroupProfile,
  LeaderboardEntry,
  PlayerProfile,
  buildLeaderboardEntries
} from '../types/game';
import { audioManager } from '../audio/gamelanAudio';

export interface IndividualLeaderboardSummary {
  name: string;
  score: number;
  highScore: number;
  correctCount: number;
  totalAnswered: number;
  fastAnswerCount: number;
  roundsCompleted: number;
}

export interface LeaderboardModalProps {
  isOpen: boolean;
  gameMode: GameMode;
  isHost: boolean;
  roomCode?: string;
  groups?: Record<string, GroupProfile>;
  players?: Record<string, PlayerProfile>;
  myGroupId?: string;
  levelLabel?: string;
  announcement?: string | null;
  individualSummary?: IndividualLeaderboardSummary;
  onPlayAgain: () => void;
  onReturnToMenu: () => void;
}

const PODIUM_STYLES: Record<
  1 | 2 | 3,
  {
    heightClass: string;
    cardClass: string;
    badgeClass: string;
    label: string;
    scoreClass: string;
  }
> = {
  1: {
    heightClass: 'min-h-[126px] sm:min-h-[146px]',
    cardClass:
      'bg-gradient-to-b from-[#3d3115] via-[#263829] to-[#14332e] border-2 border-[#ffd166] shadow-[0_0_28px_rgba(255,209,102,0.3)]',
    badgeClass: 'bg-[#ffd166] text-[#112925]',
    label: 'Juara 1',
    scoreClass: 'text-[#ffd166]'
  },
  2: {
    heightClass: 'min-h-[106px] sm:min-h-[122px]',
    cardClass:
      'bg-gradient-to-b from-[#2b3c3c] to-[#14332e] border border-[#cbd5e1]/80 shadow-lg',
    badgeClass: 'bg-[#cbd5e1] text-[#112925]',
    label: 'Juara 2',
    scoreClass: 'text-[#e2e8f0]'
  },
  3: {
    heightClass: 'min-h-[96px] sm:min-h-[112px]',
    cardClass:
      'bg-gradient-to-b from-[#3a281c] to-[#14332e] border border-[#d97739]/80 shadow-lg',
    badgeClass: 'bg-[#d97739] text-[#fff1c7]',
    label: 'Juara 3',
    scoreClass: 'text-[#f6b17a]'
  }
};

function PodiumColumn({
  entry,
  place,
  isMyGroup
}: {
  entry: LeaderboardEntry;
  place: 1 | 2 | 3;
  isMyGroup: boolean;
}) {
  const style = PODIUM_STYLES[place];
  return (
    <div
      className={`flex-1 min-w-0 flex flex-col items-center justify-end rounded-[14px] px-2 py-2.5 sm:px-3 sm:py-3 text-center transition-transform ${style.heightClass} ${style.cardClass} ${
        isMyGroup ? 'ring-2 ring-[#79b85b] ring-offset-1 ring-offset-[#112925]' : ''
      }`}
    >
      <div className="mb-1 flex items-center justify-center">
        {place === 1 ? (
          <Crown className="w-6 h-6 sm:w-7 sm:h-7 text-[#ffd166] drop-shadow" />
        ) : place === 2 ? (
          <Medal className="w-5 h-5 sm:w-6 sm:h-6 text-[#cbd5e1]" />
        ) : (
          <Award className="w-5 h-5 sm:w-6 sm:h-6 text-[#d97739]" />
        )}
      </div>

      <span
        className={`inline-block px-2 py-0.5 rounded-[6px] text-[10px] font-black uppercase tracking-wider mb-1 ${style.badgeClass}`}
      >
        {style.label}
      </span>

      <div className="text-xs sm:text-sm font-extrabold text-[#fff1c7] font-serif leading-tight line-clamp-1 w-full">
        {entry.name}
      </div>

      {isMyGroup && (
        <span className="mt-0.5 px-1.5 py-0.5 rounded-[6px] bg-[#79b85b]/25 border border-[#79b85b]/60 text-[#b5d48c] text-[9px] font-bold">
          Kelompokmu
        </span>
      )}

      <div className={`mt-1 text-base sm:text-xl font-black tabular-nums leading-none ${style.scoreClass}`}>
        {entry.score}
      </div>
      <div className="text-[10px] text-[#f4d7a1]/80 mt-0.5 tabular-nums">
        {entry.correctCount} benar
        {entry.fastAnswerCount > 0 ? ` • ${entry.fastAnswerCount} kilat` : ''}
      </div>
    </div>
  );
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  isOpen,
  gameMode,
  isHost,
  roomCode,
  groups,
  players,
  myGroupId,
  levelLabel,
  announcement,
  individualSummary,
  onPlayAgain,
  onReturnToMenu
}) => {
  const playedFanfareRef = useRef<boolean>(false);

  useEffect(() => {
    if (isOpen && !playedFanfareRef.current) {
      playedFanfareRef.current = true;
      audioManager.playObstacleSuccess();
    } else if (!isOpen) {
      playedFanfareRef.current = false;
    }
  }, [isOpen]);

  const entries = useMemo(() => {
    if (gameMode !== 'GROUP' || !groups || !players) return [];
    return buildLeaderboardEntries(groups, players);
  }, [gameMode, groups, players]);

  if (!isOpen) return null;

  const first = entries[0] ?? null;
  const second = entries[1] ?? null;
  const third = entries[2] ?? null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5 bg-[#091715]/88 backdrop-blur-md overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Papan Peringkat Akhir JAMATH"
    >
      <div className="relative w-full max-w-3xl max-h-[95vh] flex flex-col bg-gradient-to-b from-[#1f4a43] via-[#183d38] to-[#112925] border-2 border-[#ffd166] rounded-[16px] shadow-[0_16px_60px_rgba(0,0,0,0.8),0_0_32px_rgba(255,209,102,0.22)] text-[#fff1c7] overflow-hidden">
        {/* Header */}
        <div className="shrink-0 px-4 pt-3.5 pb-2.5 sm:px-6 sm:pt-4 sm:pb-3 border-b border-[#f4d7a1]/25 bg-[#0f2824]/70 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 rounded-[12px] bg-[#d95d39] border-2 border-[#ffd166] flex items-center justify-center shadow-lg">
              <Trophy className="w-5 h-5 sm:w-6 sm:h-6 text-[#fff1c7]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-2xl font-black tracking-wide font-serif text-[#ffd166] leading-tight truncate">
                {gameMode === 'GROUP' ? 'Papan Peringkat Akhir' : 'Ringkasan Permainan'}
              </h2>
              <p className="text-[11px] sm:text-xs text-[#e2f3d8]/90 truncate">
                {gameMode === 'GROUP'
                  ? announcement || `Hasil Akhir Room ${roomCode || ''}${levelLabel ? ` • ${levelLabel}` : ''}`
                  : levelLabel || 'Mode Individu JAMATH'}
              </p>
            </div>
          </div>

          {gameMode === 'GROUP' && roomCode && (
            <div className="shrink-0 px-2.5 py-1 rounded-[10px] bg-[#143a34] border border-[#f4d7a1]/40 text-center">
              <div className="text-[9px] uppercase tracking-wider text-[#f4d7a1]/70">Room</div>
              <div className="text-xs sm:text-sm font-black tracking-widest text-[#ffd166] tabular-nums">
                {roomCode}
              </div>
            </div>
          )}
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto px-3.5 py-3 sm:px-6 sm:py-4 space-y-3 sm:space-y-4">
          {gameMode === 'GROUP' ? (
            <>
              {/* Podium Top 3 */}
              {entries.length > 0 ? (
                <div className="flex items-end justify-center gap-2 sm:gap-3 pt-1">
                  {second && (
                    <PodiumColumn
                      entry={second}
                      place={2}
                      isMyGroup={Boolean(myGroupId && second.groupId === myGroupId)}
                    />
                  )}
                  {first && (
                    <PodiumColumn
                      entry={first}
                      place={1}
                      isMyGroup={Boolean(myGroupId && first.groupId === myGroupId)}
                    />
                  )}
                  {third && (
                    <PodiumColumn
                      entry={third}
                      place={3}
                      isMyGroup={Boolean(myGroupId && third.groupId === myGroupId)}
                    />
                  )}
                </div>
              ) : (
                <div className="py-8 text-center rounded-[12px] bg-[#0f2824]/70 border border-[#f4d7a1]/25 text-sm text-[#e2f3d8]">
                  Belum ada data kelompok yang berpartisipasi pada sesi ini.
                </div>
              )}

              {/* Full Group Ranking Table */}
              {entries.length > 0 && (
                <div className="rounded-[12px] border border-[#f4d7a1]/35 bg-[#0f2824]/80 overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead>
                        <tr className="bg-[#143a34] border-b border-[#f4d7a1]/25 text-[10px] sm:text-xs uppercase tracking-wider text-[#f4d7a1]">
                          <th className="py-2 px-2.5 sm:px-3 text-center w-12">#</th>
                          <th className="py-2 px-2.5 sm:px-3">Kelompok &amp; Anggota</th>
                          <th className="py-2 px-2.5 sm:px-3 text-right">Skor</th>
                          <th className="py-2 px-2.5 sm:px-3 text-center">Benar</th>
                          <th className="py-2 px-2.5 sm:px-3 text-center">
                            <span className="inline-flex items-center gap-1">
                              <Zap className="w-3 h-3 text-[#ffd166]" />
                              Kilat
                            </span>
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#f4d7a1]/15">
                        {entries.map((entry) => {
                          const isMine = Boolean(myGroupId && entry.groupId === myGroupId);
                          return (
                            <tr
                              key={entry.groupId}
                              className={
                                isMine
                                  ? 'bg-[#ffd166]/14 border-l-4 border-l-[#ffd166]'
                                  : 'hover:bg-[#183d38]/60'
                              }
                            >
                              <td className="py-2 px-2.5 sm:px-3 text-center font-black tabular-nums">
                                <span
                                  className={`inline-flex items-center justify-center w-6 h-6 rounded-[6px] text-xs ${
                                    entry.rank === 1
                                      ? 'bg-[#ffd166] text-[#112925]'
                                      : entry.rank === 2
                                        ? 'bg-[#cbd5e1] text-[#112925]'
                                        : entry.rank === 3
                                          ? 'bg-[#d97739] text-[#fff1c7]'
                                          : 'bg-[#183d38] text-[#f4d7a1]'
                                  }`}
                                >
                                  {entry.rank}
                                </span>
                              </td>
                              <td className="py-2 px-2.5 sm:px-3 min-w-[140px]">
                                <div className="flex items-center flex-wrap gap-1.5">
                                  <span className="font-bold text-[#fff1c7]">{entry.name}</span>
                                  {isMine && (
                                    <span className="px-1.5 py-0.5 rounded-[6px] bg-[#79b85b]/25 border border-[#79b85b]/60 text-[#b5d48c] text-[10px] font-bold">
                                      Kelompokmu
                                    </span>
                                  )}
                                </div>
                                {entry.memberNames.length > 0 && (
                                  <div className="text-[10px] sm:text-[11px] text-[#e2f3d8]/75 truncate max-w-[260px]">
                                    {entry.memberNames.join(', ')}
                                  </div>
                                )}
                              </td>
                              <td className="py-2 px-2.5 sm:px-3 text-right font-black text-[#ffd166] tabular-nums">
                                {entry.score}
                              </td>
                              <td className="py-2 px-2.5 sm:px-3 text-center font-semibold text-[#b5d48c] tabular-nums">
                                {entry.correctCount}
                              </td>
                              <td className="py-2 px-2.5 sm:px-3 text-center font-semibold text-[#f4d7a1] tabular-nums">
                                {entry.fastAnswerCount}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <p className="text-[10px] sm:text-[11px] text-[#f4d7a1]/75 text-center">
                Peringkat diurutkan dari Total Skor tertinggi, lalu Jawaban Benar terbanyak, dan rata-rata waktu jawab tercepat. Kilat = benar dalam ≤ 5 detik.
              </p>
            </>
          ) : (
            /* INDIVIDUAL MODE SUMMARY */
            <div className="space-y-3 sm:space-y-4">
              <div className="flex flex-col items-center text-center py-2">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[8px] bg-[#ffd166]/15 border border-[#ffd166]/45 text-[#ffd166] text-xs font-bold mb-2">
                  <Sparkles className="w-3.5 h-3.5" />
                  Tantangan Selesai!
                </div>
                <div className="text-lg sm:text-2xl font-black font-serif text-[#fff1c7]">
                  Hebat, {individualSummary?.name || 'Pemain'}!
                </div>
                <div className="mt-1 text-3xl sm:text-5xl font-black text-[#ffd166] tabular-nums drop-shadow">
                  {individualSummary?.score ?? 0}
                </div>
                <div className="text-xs text-[#b5d48c] mt-0.5">Total Skor Akhir</div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
                <div className="rounded-[12px] bg-[#0f2824]/90 border border-[#f4d7a1]/35 p-3 text-center">
                  <div className="text-[10px] uppercase tracking-wider text-[#f4d7a1]/75">
                    Rekor
                  </div>
                  <div className="text-lg sm:text-xl font-black text-[#ffd166] tabular-nums mt-0.5">
                    {individualSummary?.highScore ?? 0}
                  </div>
                </div>

                <div className="rounded-[12px] bg-[#0f2824]/90 border border-[#f4d7a1]/35 p-3 text-center">
                  <div className="text-[10px] uppercase tracking-wider text-[#f4d7a1]/75">
                    Benar
                  </div>
                  <div className="text-lg sm:text-xl font-black text-[#b5d48c] tabular-nums mt-0.5">
                    {individualSummary?.correctCount ?? 0}
                  </div>
                </div>

                <div className="rounded-[12px] bg-[#0f2824]/90 border border-[#f4d7a1]/35 p-3 text-center">
                  <div className="text-[10px] uppercase tracking-wider text-[#f4d7a1]/75">
                    Kilat (≤ 5 dtk)
                  </div>
                  <div className="text-lg sm:text-xl font-black text-[#ffd166] tabular-nums mt-0.5">
                    {individualSummary?.fastAnswerCount ?? 0}
                  </div>
                </div>

                <div className="rounded-[12px] bg-[#0f2824]/90 border border-[#f4d7a1]/35 p-3 text-center">
                  <div className="text-[10px] uppercase tracking-wider text-[#f4d7a1]/75">
                    Soal Dijawab
                  </div>
                  <div className="text-lg sm:text-xl font-black text-[#fff1c7] tabular-nums mt-0.5">
                    {individualSummary?.totalAnswered ?? 0}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="shrink-0 px-4 py-3 sm:px-6 sm:py-3.5 border-t border-[#f4d7a1]/25 bg-[#0f2824]/85 flex flex-col sm:flex-row items-center justify-between gap-2.5">
          {gameMode === 'GROUP' && !isHost ? (
            <div className="text-xs sm:text-sm text-[#f4d7a1] font-medium text-center sm:text-left">
              Menunggu Host memulai sesi baru...
            </div>
          ) : (
            <button
              type="button"
              onClick={onPlayAgain}
              className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-[12px] bg-[#79b85b] hover:bg-[#8bc86c] active:scale-[0.98] border-2 border-[#f4d7a1]/80 text-[#112925] font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer transition-all"
            >
              <RotateCcw className="w-4 h-4" />
              {gameMode === 'GROUP' ? 'Main Lagi (Kembali ke Lobby)' : 'Main Lagi'}
            </button>
          )}

          <button
            type="button"
            onClick={onReturnToMenu}
            className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-[12px] bg-[#d95d39] hover:bg-[#e56e4b] active:scale-[0.98] border border-[#f4d7a1]/60 text-[#fff1c7] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow cursor-pointer transition-all"
          >
            <LogOut className="w-4 h-4" />
            Keluar ke Menu Utama
          </button>
        </div>
      </div>
    </div>
  );
};
