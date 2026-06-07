"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useSapuRanjauStore } from "@/store/useSapuRanjauStore";
import { useStore } from "@/store/useStore";
import { Button } from "@/components/ui/button";
import { SpaceModal } from "../shared/SpaceModal";
import { Flag, Bomb, RotateCcw, Clock, ShieldCheck, ShieldAlert, Cpu, BarChart2, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { playClick, playReveal, playSuccess, playError, playBoom } from "@/lib/sound";

export function MinesweeperGame() {
  const store = useSapuRanjauStore();
  const updateGameProgress = useStore((state) => state.updateGameProgress);
  const mode = store.activeMode;
  
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const [isShaking, setIsShaking] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    if (!mode) return;
    const status = store[mode].status;
    const isFirstClick = store[mode].progress.isFirstClick;

    if (status === 'playing' && !isFirstClick) {
      timerRef.current = setInterval(() => store.tickTimer(), 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    // Audio hooks for game termination states and triggering modal
    if (status === 'won') {
      playSuccess();
      setIsModalOpen(true);
      
      // Calculate score based on threat/difficulty level
      const difficulty = store[mode].difficulty || 'easy';
      const scoreReward = difficulty === 'easy' ? 50 : difficulty === 'medium' ? 100 : 150;
      updateGameProgress("sapu-ranjau", scoreReward, true);
    } else if (status === 'lost') {
      playBoom();
      setIsShaking(true);
      setIsModalOpen(true);
      setTimeout(() => setIsShaking(false), 350);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [mode, store[mode!]?.status, store[mode!]?.progress.isFirstClick, store, updateGameProgress]);

  if (!mode) return null;
  
  const gameState = store[mode];
  const { grid, minesLeft, timer, isFirstClick } = gameState.progress;
  const status = gameState.status;
  const diff = gameState.difficulty;

  const handleCellClick = (r: number, c: number) => {
    if (status !== 'playing') return;
    
    const cell = grid[r][c];
    if (!cell.isRevealed && !cell.isFlagged) {
      if (cell.isMine) {
        // Boom sound handled by status effect
      } else {
        playReveal();
      }
    } else {
      playClick();
    }

    store.revealCell(r, c);
  };

  const handleRightClick = (e: React.MouseEvent, r: number, c: number) => {
    e.preventDefault();
    if (status !== 'playing' || isFirstClick) return;
    playClick();
    store.toggleFlag(r, c);
  };

  const getNumberColor = (n: number) => {
    switch (n) {
      case 1: return "text-cyan-500";
      case 2: return "text-emerald-500";
      case 3: return "text-rose-500";
      case 4: return "text-purple-500";
      case 5: return "text-amber-500";
      case 6: return "text-teal-600";
      case 7: return "text-slate-800";
      case 8: return "text-slate-400";
      default: return "";
    }
  };

  // Setup grid sizing based on diff
  const gridStyle = {
    gridTemplateColumns: `repeat(${grid[0]?.length || 9}, minmax(0, 1fr))`
  };

  const isHard = diff === 'hard';

  const handleRestart = () => {
    playReveal();
    setIsModalOpen(false);
    store.initRandomGame(diff!);
  };

  // Proximity alarm: scanning grid for any revealed cell with >= 3 mines
  const hasHighDensityNear = status === 'playing' && grid.some(row => 
    row.some(cell => cell.isRevealed && cell.neighborMines >= 3)
  );

  // Detailed stats calculations for pop-up report
  const totalCells = grid.length * grid[0]?.length || 1;
  const totalMines = diff === 'easy' ? 15 : diff === 'medium' ? 50 : 110;
  const nonMineCells = totalCells - totalMines;
  const revealedCount = grid.flat().filter(c => c.isRevealed && !c.isMine).length;
  const clearRate = Math.min(100, Math.round((revealedCount / nonMineCells) * 100));

  // Determine defusing efficiency rank rating
  let efficiencyRank = "D";
  if (clearRate >= 100) {
    if (timer < (diff === 'easy' ? 25 : diff === 'medium' ? 100 : 250)) efficiencyRank = "S-Rank";
    else if (timer < (diff === 'easy' ? 50 : diff === 'medium' ? 200 : 500)) efficiencyRank = "A-Rank";
    else if (timer < (diff === 'easy' ? 100 : diff === 'medium' ? 350 : 800)) efficiencyRank = "B-Rank";
    else efficiencyRank = "C-Rank";
  } else if (clearRate > 75) {
    efficiencyRank = "B-Rank";
  } else if (clearRate > 40) {
    efficiencyRank = "C-Rank";
  }

  const scoreReward = diff === 'easy' ? 50 : diff === 'medium' ? 100 : 150;

  return (
    <div className="flex flex-col items-center max-w-5xl mx-auto w-full py-6 px-4">
      
      {/* Game Header Panel */}
      <div className="flex items-center justify-between w-full max-w-2xl mb-4 glass-panel border-[#00E5FF]/20 p-4 rounded-2xl shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 border border-slate-200/50 rounded-xl shadow-inner">
            <Flag className="w-4 h-4 text-rose-500 animate-pulse" />
            <span className="text-base font-black font-mono text-slate-700">{minesLeft.toString().padStart(3, '0')}</span>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 border border-slate-200/50 rounded-xl shadow-inner">
            <Clock className="w-4 h-4 text-[#00E5FF]" />
            <span className="text-base font-black font-mono text-slate-700">{timer.toString().padStart(3, '0')}</span>
          </div>
        </div>

        <div className="text-center">
           <h2 className="text-lg font-black text-slate-800 tracking-tight leading-none mb-1">Sapu Ranjau</h2>
           <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{mode} Mode • {diff} Threat</span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            onClick={() => { playClick(); setIsModalOpen(true); }}
            variant="ghost"
            size="icon"
            className="w-10 h-10 rounded-xl border border-slate-200 text-slate-500 hover:text-[#00E5FF] hover:border-[#00E5FF]/30 hover:bg-[#00E5FF]/5"
            title="Lihat Laporan Taktis"
          >
            <BarChart2 className="w-4 h-4" />
          </Button>

          {mode === 'random' && (
            <Button 
              onClick={handleRestart} 
              variant="ghost" 
              size="icon" 
              className="w-10 h-10 rounded-xl border border-slate-200 text-slate-500 hover:text-[#00E5FF] hover:border-[#00E5FF]/30 hover:bg-[#00E5FF]/5"
              title="Reset Grid"
            >
              <RotateCcw className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Proximity Alarm Strip */}
      <div className="w-full max-w-2xl h-10 mb-4 flex items-center justify-center">
        <AnimatePresence>
          {hasHighDensityNear && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full bg-rose-500/10 border border-rose-500/30 text-rose-500 rounded-xl py-2 px-4 text-center text-[10px] font-black uppercase tracking-widest animate-pulse flex items-center justify-center gap-1.5 shadow-[0_0_15px_rgba(239,68,68,0.1)]"
            >
              <ShieldAlert className="w-4 h-4 text-rose-500" /> ALARM PROXIMITY: TERDETEKSI DENSITAS RANJAU TINGGI (3+)! ⚠️
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Space-Deck Interactive Grid Container */}
      <div 
        className={cn(
          "bg-slate-200/60 p-2 rounded-2xl shadow-inner max-w-full overflow-x-auto scrollbar-hide border border-slate-300/40 backdrop-blur-md transition-all duration-300",
          isShaking ? "shake" : ""
        )}
      >
        <div className="grid gap-[2px] bg-slate-300/50 border border-slate-300/50 rounded-lg overflow-hidden" style={gridStyle}>
          {grid.map((row, rIdx) => 
            row.map((cell, cIdx) => (
              <div 
                key={`${rIdx}-${cIdx}`}
                onClick={() => handleCellClick(rIdx, cIdx)}
                onContextMenu={(e) => handleRightClick(e, rIdx, cIdx)}
                className={cn(
                  "flex items-center justify-center font-black select-none transition-all duration-200",
                  isHard ? "w-6 h-6 text-xs" : "w-10 h-10 text-base rounded-sm",
                  cell.isRevealed 
                    ? cell.isMine 
                      ? "bg-rose-500 text-white shadow-inner animate-pulse" 
                      : "bg-slate-300 text-slate-900 shadow-[inset_0_3px_6px_rgba(0,0,0,0.18)] border border-slate-400/60" 
                    : "bg-white hover:bg-slate-50 border border-slate-200 shadow-[0_2px_4px_rgba(0,0,0,0.04)] hover:border-[#00E5FF]/60 hover:shadow-[0_0_8px_rgba(0,229,255,0.15)] cursor-pointer active:shadow-none"
                )}
              >
                {cell.isRevealed && !cell.isMine && cell.neighborMines > 0 && (
                  <motion.span 
                    initial={{ scale: 0.4, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 150, damping: 12 }}
                    className={getNumberColor(cell.neighborMines)}
                  >
                    {cell.neighborMines}
                  </motion.span>
                )}
                {cell.isRevealed && cell.isMine && (
                  <motion.div
                    initial={{ scale: 0.3, rotate: 45 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: "spring", stiffness: 200, damping: 8 }}
                  >
                    <Bomb className={cn("text-white drop-shadow-[0_0_6px_rgba(255,255,255,0.8)]", isHard ? "w-3 h-3" : "w-5 h-5")} />
                  </motion.div>
                )}
                {!cell.isRevealed && cell.isFlagged && (
                  <motion.div
                    initial={{ scale: 0.4, opacity: 0, rotate: -25 }}
                    animate={{ scale: 1, opacity: 1, rotate: 0 }}
                    transition={{ type: "spring", stiffness: 180, damping: 10 }}
                  >
                    <Flag className={cn("text-rose-500 drop-shadow-[0_0_8px_rgba(244,63,94,0.4)]", isHard ? "w-3 h-3" : "w-5 h-5")} />
                  </motion.div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Upgraded Tactical Defusal Report SpaceModal */}
      <SpaceModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Laporan Penjinakan Taktis"
        subtitle="Tactical Defusal Report"
        size="md"
      >
        <div className="space-y-6">
          {/* Defuse Header state */}
          {status !== 'playing' && status !== 'idle' ? (
            <div className={`p-5 rounded-2xl border text-center space-y-2 relative overflow-hidden
              ${status === 'won' 
                ? 'bg-emerald-500/5 border-emerald-500/20 text-emerald-600' 
                : 'bg-rose-500/5 border-rose-500/20 text-rose-600'
              }`}
            >
              <div className="absolute inset-x-0 top-0 h-1 bg-current opacity-20" />
              <h4 className="text-[10px] font-black uppercase tracking-widest">
                {status === 'won' ? "MISSION DEPLOYMENT: DECLARED SECURE" : "MISSION DEPLOYMENT: CASUALTY BOOM"}
              </h4>
              <div className="text-3xl font-black tracking-tight text-slate-800 flex items-center justify-center gap-2">
                {status === 'won' ? (
                  <>
                    <ShieldCheck className="w-8 h-8 text-emerald-500" />
                    <span>DEFUSED SUCCESS</span>
                  </>
                ) : (
                  <>
                    <ShieldAlert className="w-8 h-8 text-rose-500 animate-bounce" />
                    <span>SECTOR COMPROMISED</span>
                  </>
                )}
              </div>
              <p className="text-[10px] text-slate-400 font-bold leading-relaxed max-w-sm mx-auto">
                {status === 'won' 
                  ? `Sektor berhasil dijinakkan tanpa insiden ledakan! Otorisasi XP baru sebesar +${scoreReward} XP tercatat.` 
                  : "Ranjau terpicu pada deteksi seismik sel. Seluruh area deck mengalami dekompresi."
                }
              </p>
            </div>
          ) : (
            <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl text-center">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Evaluasi Kalibrasi Aktif</span>
              <div className="text-lg font-black text-slate-700 tracking-wider">AWAITING SYSTEM RESOLUTION</div>
            </div>
          )}

          {/* Detailed Statistics telemetry */}
          <div className="space-y-3">
            <h5 className="text-[9px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-[#00E5FF]" /> Telemetri Efisiensi Sektor
            </h5>

            <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 space-y-4">
              {/* Progress bars: Clear Rate */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-[10px] font-black text-slate-500 uppercase tracking-wider">
                  <span>Area Terbuka (Clear Rate)</span>
                  <span>{clearRate}%</span>
                </div>
                <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden border border-slate-200/50">
                  <div 
                    className={`h-full rounded-full transition-all duration-700
                      ${status === 'won' ? 'bg-emerald-500' : 'bg-rose-400'}`}
                    style={{ width: `${clearRate}%` }}
                  />
                </div>
                <span className="text-[9px] text-slate-400 font-bold">
                  {revealedCount} dari {nonMineCells} sel aman dibersihkan.
                </span>
              </div>

              {/* Grid with metadata */}
              <div className="grid grid-cols-3 gap-3 border-t border-slate-200/50 pt-4 text-center">
                <div className="space-y-0.5">
                  <div className="text-base font-black text-slate-800 font-mono">
                    {timer} <span className="text-[9px] text-slate-400">detik</span>
                  </div>
                  <div className="text-[7px] font-black text-slate-400 uppercase tracking-widest">Durasi Defusi</div>
                </div>

                <div className="space-y-0.5 border-x border-slate-200/50">
                  <div className="text-base font-black text-[#00E5FF] holo-glow flex items-center justify-center gap-0.5">
                    <Zap className="w-3.5 h-3.5 fill-current" /> {efficiencyRank}
                  </div>
                  <div className="text-[7px] font-black text-slate-400 uppercase tracking-widest">Efisiensi Kalibrasi</div>
                </div>

                <div className="space-y-0.5">
                  <div className="text-base font-black text-slate-800">
                    {diff === 'easy' ? '15' : diff === 'medium' ? '50' : '110'}
                  </div>
                  <div className="text-[7px] font-black text-slate-400 uppercase tracking-widest">Kepadatan Ranjau</div>
                </div>
              </div>
            </div>
          </div>

          {/* Modal Actions */}
          <div className="pt-4 border-t border-slate-100 flex gap-3">
            {mode === 'random' && (
              <Button 
                onClick={handleRestart} 
                className="w-full h-11 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold tracking-wide transition-all gap-2 shadow-md"
              >
                <RotateCcw className="w-4 h-4" /> Luncurkan Ulang Modul (Replay)
              </Button>
            )}
            
            <Button
              onClick={() => setIsModalOpen(false)}
              className="w-full h-11 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl font-bold tracking-wide transition-all"
            >
              Tutup Diagnostics
            </Button>
          </div>

        </div>
      </SpaceModal>

    </div>
  );
}

