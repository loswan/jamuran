import React, { useCallback, useState } from 'react';
import { GameMode, JAMATH_LEVELS, JamathLevelSelection } from '../types/game';
import { Modal, Badge, Button } from './ui';
import { User, Users, ShieldCheck, Sparkles, ArrowRight, Layers } from 'lucide-react';
import { playUIClick } from '../audio/uiSound';

const LEVEL_OPTIONS: { id: JamathLevelSelection; label: string; sub: string }[] = [
  { id: 'ALL', label: 'Semua Level', sub: 'Berjenjang 1 → 5' },
  { id: 1, label: 'Level 1', sub: JAMATH_LEVELS[1].name },
  { id: 2, label: 'Level 2', sub: JAMATH_LEVELS[2].name },
  { id: 3, label: 'Level 3', sub: JAMATH_LEVELS[3].name },
  { id: 4, label: 'Level 4', sub: JAMATH_LEVELS[4].name },
  { id: 5, label: 'Level 5', sub: JAMATH_LEVELS[5].name },
];

interface ModeSelectModalProps {
  onSelectMode: (mode: GameMode, selectedLevel?: JamathLevelSelection) => void;
  onClose: () => void;
}

export const ModeSelectModal: React.FC<ModeSelectModalProps> = ({ onSelectMode, onClose }) => {
  const [selectedLevel, setSelectedLevel] = useState<JamathLevelSelection>('ALL');

  const handleSelectMode = useCallback(
    (mode: GameMode) => {
      playUIClick();
      onSelectMode(mode, selectedLevel);
    },
    [onSelectMode, selectedLevel]
  );

  const handleClose = useCallback(() => {
    playUIClick();
    onClose();
  }, [onClose]);

  return (
    <Modal
      isOpen={true}
      onClose={handleClose}
      title="PILIH MODE PERMAINAN"
      subtitle="Latihan mandiri atau bertanding kelompok bersama teman kelas"
      icon={<Users className="w-5 h-5 text-[#ffd166]" />}
      badge={<Badge variant="gold" size="sm">MODE</Badge>}
      maxWidthClass="max-w-2xl"
      footer={
        <div className="flex items-center justify-end">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleClose}
          >
            Batal
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Mode 1: Individu */}
          <button
            type="button"
            onClick={() => handleSelectMode('INDIVIDUAL')}
            className="group flex flex-col justify-between p-3.5 sm:p-4 bg-[#0f2824] hover:bg-[#1a443e] border-2 border-[#79b85b]/40 hover:border-[#ffd166] rounded-[16px] text-left transition-all active:scale-95 shadow cursor-pointer touch-manipulation"
          >
            <div>
              <div className="w-10 h-10 rounded-[10px] bg-[#24564b] border border-[#f4d7a1]/30 flex items-center justify-center text-[#ffd166] mb-2.5 group-hover:bg-[#d95d39] transition-colors shadow-sm">
                <User className="w-5 h-5" />
              </div>
              <div className="flex items-center gap-1.5 mb-1">
                <h3 className="text-sm sm:text-base font-extrabold text-[#fff1c7] group-hover:text-[#ffd166] transition-colors font-serif">
                  Mode Individu
                </h3>
              </div>
              <div className="mb-2">
                <Badge variant="sage" size="sm">Latihan Mandiri (1 Perangkat)</Badge>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Bermain langsung tanpa butuh koneksi room. Melingkar bersama kawan NPC Jamuran dan taklukkan tantangan garis bilangan sendiri.
              </p>
            </div>

            <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center gap-1 text-xs text-[#ffd166] font-bold group-hover:translate-x-1 transition-transform">
              <span>Mulai Latihan</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </button>

          {/* Mode 2: Kelompok */}
          <button
            type="button"
            onClick={() => handleSelectMode('GROUP')}
            className="group flex flex-col justify-between p-3.5 sm:p-4 bg-[#0f2824] hover:bg-[#1a443e] border-2 border-[#d95d39]/60 hover:border-[#ffd166] rounded-[16px] text-left transition-all active:scale-95 shadow relative cursor-pointer touch-manipulation"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="w-10 h-10 rounded-[10px] bg-[#24564b] border border-[#f4d7a1]/30 flex items-center justify-center text-[#ffd166] group-hover:bg-[#d95d39] transition-colors shadow-sm">
                  <Users className="w-5 h-5" />
                </div>
                <Badge variant="terracotta" size="sm" icon={<Sparkles className="w-2.5 h-2.5" />}>
                  Rekomendasi Kelas
                </Badge>
              </div>

              <div className="flex items-center gap-1.5 mb-1">
                <h3 className="text-sm sm:text-base font-extrabold text-[#fff1c7] group-hover:text-[#ffd166] transition-colors font-serif">
                  Mode Kelompok
                </h3>
              </div>
              <div className="mb-2">
                <Badge variant="gold" size="sm">Multiplayer Online Kelas</Badge>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Kolaborasi kelas lintas HP & laptop. Tunjuk kelompok lawan untuk menjawab tantangan, kelompok yang salah bergiliran menjadi Pancer!
              </p>
            </div>

            <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center gap-1 text-xs text-[#ffd166] font-bold group-hover:translate-x-1 transition-transform">
              <span>Masuk Room Kelas</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </button>
        </div>

        {/* Level Selection (applies to Mode Individu; Host sets level in Lobby for Mode Kelompok) */}
        <div className="p-2.5 sm:p-3 bg-[#0f2824]/90 rounded-[12px] border border-[#f4d7a1]/30 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#ffd166] font-serif">
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span>Pilih Level Jamur (Mode Individu)</span>
            </div>
            <span className="text-[10px] text-[#b5d48c] whitespace-nowrap">
              {selectedLevel === 'ALL' ? '50 soal (1 → 5)' : `${JAMATH_LEVELS[selectedLevel].basePoints} poin`}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {LEVEL_OPTIONS.map((opt) => {
              const isSelected = selectedLevel === opt.id;
              return (
                <button
                  key={String(opt.id)}
                  type="button"
                  onClick={() => {
                    playUIClick();
                    setSelectedLevel(opt.id);
                  }}
                  className={`min-h-[44px] px-2.5 py-1.5 rounded-[10px] border text-left transition-all cursor-pointer active:scale-[0.98] touch-manipulation ${
                    isSelected
                      ? 'bg-[#24564b] border-[#ffd166] text-[#fff1c7] shadow'
                      : 'bg-[#183d38]/70 hover:bg-[#1a443e] border-[#f4d7a1]/25 text-slate-200'
                  }`}
                >
                  <div className={`text-[11px] font-extrabold leading-tight ${isSelected ? 'text-[#ffd166]' : 'text-[#fff1c7]'}`}>
                    {opt.label}
                  </div>
                  <div className="text-[10px] text-[#b5d48c] truncate leading-tight mt-0.5">
                    {opt.sub}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Feature Note */}
        <div className="p-2.5 bg-[#0f2824]/90 rounded-[12px] border border-[#79b85b]/30 flex items-center gap-2 text-[11px] text-slate-300">
          <ShieldCheck className="w-4 h-4 text-[#b5d48c] shrink-0" />
          <span>
            Sinkron real-time melalui WebSocket. Pada Mode Kelompok, Host dapat memilih level soal langsung di dalam Lobby.
          </span>
        </div>
      </div>
    </Modal>
  );
};
