"use client";

import { useEffect, useRef, useState } from "react";
import { useSudokuStore } from "@/store/useSudokuStore";
import { useStore } from "@/store/useStore";
import { SudokuBoard } from "./SudokuBoard";
import { SudokuControls } from "./SudokuControls";
import { Clock, RotateCcw, AlertCircle, Cpu, CheckCircle, Share2, BarChart2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { SpaceModal } from "../shared/SpaceModal";
import { playClick, playReveal, playSuccess, playError } from "@/lib/sound";

export function SudokuGame() {
  const store = useSudokuStore();
  const updateGameProgress = useStore((state) => state.updateGameProgress);
  const mode = store.activeMode;
  
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [copiedText, setCopiedText] = useState("");

  useEffect(() => {
    if (!mode) return;
    const status = store[mode].status;
    const difficulty = store[mode].difficulty || 'easy';

    if (status === 'playing') {
      timerRef.current = setInterval(() => store.tickTimer(), 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    if (status === 'won') {
      playSuccess();
      const scoreReward = difficulty === 'easy' ? 50 : difficulty === 'medium' ? 100 : 150;
      updateGameProgress("sudoku", scoreReward, true);
      setIsModalOpen(true);
    } else if (status === 'lost') {
      playError();
      setIsModalOpen(true);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [mode, store[mode!]?.status, store[mode!]?.difficulty, store, updateGameProgress]);

  // Mistakes sound feedback trigger
  const mistakes = mode ? store[mode].progress.mistakes : 0;
  const prevMistakesRef = useRef(mistakes);
  useEffect(() => {
    if (mistakes > prevMistakesRef.current && mistakes < 3) {
      playError();
    }
    prevMistakesRef.current = mistakes;
  }, [mistakes]);

  // Keyboard support
  useEffect(() => {
    if (!mode || store[mode].status !== 'playing') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '1' && e.key <= '9') {
        playClick();
        store.inputNumber(parseInt(e.key));
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        playClick();
        store.eraseCell();
      } else if (e.key === 'n' || e.key === 'N') {
        playClick();
        store.toggleNotesMode();
      } else if (e.key.startsWith('Arrow')) {
        playClick();
        const { selectedCell } = store[mode].progress;
        if (!selectedCell) return;
        let { r, c } = selectedCell;
        if (e.key === 'ArrowUp') r = Math.max(0, r - 1);
        if (e.key === 'ArrowDown') r = Math.min(8, r + 1);
        if (e.key === 'ArrowLeft') c = Math.max(0, c - 1);
        if (e.key === 'ArrowRight') c = Math.min(8, c + 1);
        store.selectCell(r, c);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mode, store]);

  if (!mode) return null;

  const gameState = store[mode];
  const { timer } = gameState.progress;
  const status = gameState.status;
  const diff = gameState.difficulty || 'easy';
  const scoreReward = diff === 'easy' ? 50 : diff === 'medium' ? 100 : 150;

  const formatTime = (s: number) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleRestart = () => {
    playReveal();
    setIsModalOpen(false);
    store.initRandomGame(diff!);
  };

  // Generate grid share summary
  const shareGridText = () => {
    let result = `PortalSains Sudoku (${diff} Threat): ${formatTime(timer)} dengan ${mistakes} kesalahan\n`;
    result += `🧩 Mainframe Berhasil Dikalibrasi!\n\n`;
    result += `Mainkan di PortalSains!`;
    navigator.clipboard.writeText(result);
    setCopiedText("KODE AUDIT DISALIN!");
    setTimeout(() => setCopiedText(""), 2000);
  };

  return (
    <div className="flex flex-col items-center max-w-5xl mx-auto w-full py-6 px-4">
      {/* Game Header Panel */}
      <div className="flex items-center justify-between w-full max-w-lg mb-8 glass-panel border-[#00E5FF]/20 p-4 rounded-2xl shadow-sm">
        <div className="flex items-center gap-3">
          <div className={cn(
            "flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black border transition-all duration-300",
            mistakes > 0 
              ? "bg-rose-50 border-rose-200 text-rose-600 shadow-[0_0_10px_rgba(244,63,94,0.15)] animate-pulse" 
              : "bg-slate-50 border-slate-200 text-slate-500"
          )}>
            <AlertCircle className="w-4 h-4" />
            <span>{mistakes} / 3</span>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 border border-slate-200/50 rounded-xl text-xs font-black text-slate-600">
            <Clock className="w-4 h-4 text-[#00E5FF]" />
            <span>{formatTime(timer)}</span>
          </div>
        </div>

        <div className="text-center">
           <h2 className="text-lg font-black text-slate-800 tracking-tight leading-none mb-1">Sudoku</h2>
           <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{mode} • {diff} Threat</span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            onClick={() => { playClick(); setIsModalOpen(true); }}
            variant="ghost"
            size="icon"
            className="w-10 h-10 rounded-xl border border-slate-200 text-slate-500 hover:text-[#00E5FF] hover:border-[#00E5FF]/30 hover:bg-[#00E5FF]/5 cursor-pointer"
            title="Lihat Laporan Audit"
          >
            <BarChart2 className="w-4 h-4" />
          </Button>

          {mode === 'random' && (
            <Button 
              onClick={handleRestart} 
              variant="ghost" 
              size="icon" 
              className="w-10 h-10 rounded-xl border border-slate-200 text-slate-500 hover:text-[#00E5FF] hover:border-[#00E5FF]/30 hover:bg-[#00E5FF]/5 cursor-pointer"
              title="Reset Mainframe"
            >
              <RotateCcw className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {status === 'won' && (
          <motion.div 
            initial={{ scale: 0.9, opacity: 0, y: 5 }} 
            animate={{ scale: 1, opacity: 1, y: 0 }} 
            exit={{ opacity: 0 }}
            className="mb-6 z-10"
          >
            <div className="px-6 py-2.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 rounded-full font-black text-xs tracking-wider uppercase flex items-center gap-2 shadow-sm">
              <CheckCircle className="w-4 h-4 text-emerald-500 animate-bounce" /> Mainframe Calibrated! +{scoreReward} XP
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <SudokuBoard />
      <SudokuControls />

      {/* Upgraded Mainframe Diagnostic Audit SpaceModal */}
      <SpaceModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Audit Diagnostik Mainframe"
        subtitle="Sudoku Mainframe Calibration Report"
        size="md"
      >
        <div className="space-y-6">
          {/* Status Header */}
          {status !== 'playing' && status !== 'idle' ? (
            <div className={`p-4 rounded-2xl border text-center space-y-1.5 relative overflow-hidden
              ${status === 'won' 
                ? 'bg-[#00E5FF]/5 border-[#00E5FF]/20 text-[#00D4EC]' 
                : 'bg-rose-500/5 border-rose-500/20 text-rose-600'
              }`}
            >
              <h4 className="text-xs font-black uppercase tracking-widest">
                {status === 'won' ? "🔐 STATUS: MAINFRAME CALIBRATED" : "🚨 STATUS: OVERHEAT LOCKOUT"}
              </h4>
              <div className="text-2xl font-black tracking-widest text-slate-800 uppercase">
                {status === 'won' ? "ACCESS GRANTED" : "CORE LOCKED"}
              </div>
              <p className="text-[10px] text-slate-400 font-bold">
                {status === 'won' 
                  ? `Sektor grid mainframe berhasil disinkronkan secara total. +${scoreReward} XP ditambahkan.` 
                  : "Terlalu banyak inkonsistensi data. Sistem memblokir masukan data ke mainframe."
                }
              </p>
            </div>
          ) : (
            <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl text-center">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Analisis Kalibrasi Aktif</span>
              <div className="text-lg font-black text-slate-700 tracking-widest uppercase">TUNING GRID...</div>
            </div>
          )}

          {/* Quick Metrics Grid */}
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
              <div className="text-base font-black text-slate-800">{formatTime(timer)}</div>
              <div className="text-[7px] font-black text-slate-400 uppercase tracking-widest">Time Elapsed</div>
            </div>
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
              <div className={cn("text-base font-black", mistakes > 0 ? "text-rose-500" : "text-emerald-500")}>
                {mistakes} / 3
              </div>
              <div className="text-[7px] font-black text-slate-400 uppercase tracking-widest">Mistakes</div>
            </div>
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
              <div className="text-base font-black text-slate-800 capitalize">{diff}</div>
              <div className="text-[7px] font-black text-slate-400 uppercase tracking-widest">Threat Level</div>
            </div>
          </div>

          {/* Diagnostic Details */}
          <div className="space-y-2">
            <h5 className="text-[9px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">
              <Cpu className="w-3.5 h-3.5 text-[#00E5FF]" /> Telemetri Audit Kognitif
            </h5>
            
            <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 space-y-4 font-mono text-xs">
              <div className="flex justify-between items-center text-[10px] font-black text-slate-500 uppercase tracking-wider">
                <span>Integritas Logika (logic rating)</span>
                <span>{status === 'won' ? 100 - Math.round((mistakes / 3) * 100) : 0}%</span>
              </div>
              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden border border-slate-200/50">
                <div 
                  className={`h-full rounded-full transition-all duration-700
                    ${status === 'won' ? 'bg-[#00E5FF]' : 'bg-rose-400'}`}
                  style={{ width: `${status === 'won' ? 100 - Math.round((mistakes / 3) * 100) : 0}%` }}
                />
              </div>
              <div className="flex justify-between text-[9px] text-slate-400 font-bold border-t border-slate-200/50 pt-3">
                <span>REWARD XP:</span>
                <span className="text-[#00E5FF] font-black">{status === 'won' ? `+${scoreReward} XP` : "0 XP"}</span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="pt-4 border-t border-slate-100 flex gap-3">
            {status !== 'playing' && status !== 'idle' && (
              <Button
                onClick={shareGridText}
                className="flex-1 h-11 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold tracking-wide transition-all gap-2 cursor-pointer"
              >
                <Share2 className="w-4 h-4" /> 
                {copiedText ? copiedText : "Bagikan Laporan Audit"}
              </Button>
            )}

            {mode === 'random' && status !== 'playing' && (
              <Button 
                onClick={handleRestart} 
                className="flex-1 h-11 bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 rounded-xl font-bold tracking-wide transition-all gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 text-[#00E5FF]" /> Kalibrasi Ulang (Replay)
              </Button>
            )}
          </div>
        </div>
      </SpaceModal>
    </div>
  );
}

// Inline helper for tailwind v4 class mapping
function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(" ");
}
