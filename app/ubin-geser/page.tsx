"use client";

import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ModeSelection } from "@/components/shared/ModeSelection";
import { Cpu, RotateCcw, ArrowLeft, ShieldCheck, Trophy, Clock, Zap } from "lucide-react";
import { playClick, playReveal, playSuccess, playError } from "@/lib/sound";
import { useStore } from "@/store/useStore";
import { SpaceModal } from "@/components/shared/SpaceModal";

export default function UbinGeserPage() {
  const updateGameProgress = useStore((state) => state.updateGameProgress);

  const [playing, setPlaying] = useState(false);
  const [selectedMode, setSelectedMode] = useState<"daily" | "random" | null>(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState<"easy" | "medium" | "hard" | null>(null);

  const [tiles, setTiles] = useState<number[]>([]); // 0 represents the empty slot
  const [moves, setMoves] = useState(0);
  const [timer, setTimer] = useState(0);
  const [gameWon, setGameWon] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const getGridSize = () => {
    if (selectedDifficulty === "easy") return 3;
    if (selectedDifficulty === "hard") return 5;
    return 4;
  };

  // Scramble a board by making valid random moves from the solved state
  const initGame = (mode: "daily" | "random", diff: "easy" | "medium" | "hard") => {
    playReveal();
    setMoves(0);
    setTimer(0);
    setGameWon(false);
    setIsModalOpen(false);
    setPlaying(true);

    const size = diff === "easy" ? 3 : diff === "hard" ? 5 : 4;
    const totalCells = size * size;
    
    // Solved state: [1, 2, ..., N-1, 0]
    const board = Array.from({ length: totalCells - 1 }, (_, i) => i + 1);
    board.push(0);

    let emptyIdx = totalCells - 1;

    // Perform a series of valid moves to scramble the board
    const scrambleMoves = size * size * 25; // 3x3=225, 4x4=400, 5x5=625 steps
    for (let step = 0; step < scrambleMoves; step++) {
      const adjacentIndices: number[] = [];
      const emptyR = Math.floor(emptyIdx / size);
      const emptyC = emptyIdx % size;

      // Directions
      if (emptyR > 0) adjacentIndices.push(emptyIdx - size); // UP
      if (emptyR < size - 1) adjacentIndices.push(emptyIdx + size); // DOWN
      if (emptyC > 0) adjacentIndices.push(emptyIdx - 1); // LEFT
      if (emptyC < size - 1) adjacentIndices.push(emptyIdx + 1); // RIGHT

      // Pick a random adjacent tile and swap
      const targetIdx = adjacentIndices[Math.floor(Math.random() * adjacentIndices.length)];
      board[emptyIdx] = board[targetIdx];
      board[targetIdx] = 0;
      emptyIdx = targetIdx;
    }

    setTiles(board);

    // Reset and start timer
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setTimer(prev => prev + 1);
    }, 1000);
  };

  // Click handler to slide a tile
  const handleTileClick = (index: number) => {
    if (gameWon) return;

    const size = getGridSize();
    const emptyIdx = tiles.indexOf(0);

    const tileR = Math.floor(index / size);
    const tileC = index % size;
    const emptyR = Math.floor(emptyIdx / size);
    const emptyC = emptyIdx % size;

    // Check if clicked tile is orthogonally adjacent to the empty slot
    const isAdjacent = 
      (Math.abs(tileR - emptyR) === 1 && tileC === emptyC) ||
      (Math.abs(tileC - emptyC) === 1 && tileR === emptyR);

    if (isAdjacent) {
      playClick();
      const nextTiles = [...tiles];
      nextTiles[emptyIdx] = tiles[index];
      nextTiles[index] = 0;
      setTiles(nextTiles);
      setMoves(prev => prev + 1);

      // Check solved state
      const totalCells = size * size;
      const isSolved = nextTiles.slice(0, -1).every((val, i) => val === i + 1) && nextTiles[totalCells - 1] === 0;

      if (isSolved) {
        playSuccess();
        setGameWon(true);
        setIsModalOpen(true);
        if (timerRef.current) clearInterval(timerRef.current);

        const xp = selectedDifficulty === "hard" ? 150 : selectedDifficulty === "medium" ? 100 : 50;
        updateGameProgress("ubin-geser", xp, true);
      }
    }
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const handleExit = () => {
    playClick();
    setPlaying(false);
    setSelectedMode(null);
    setSelectedDifficulty(null);
    if (timerRef.current) clearInterval(timerRef.current);
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60).toString().padStart(2, "0");
    const s = (secs % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const gridSize = getGridSize();

  return (
    <div className="max-w-2xl mx-auto py-8 px-4">
      <AnimatePresence mode="wait">
        {!playing ? (
          <motion.div
            key="intro"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
          >
            <Card className="glass-panel border-[#00E5FF]/20 shadow-[0_24px_60px_rgba(0,229,255,0.06)] overflow-hidden relative">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-400 to-[#00E5FF]" />
              
              <CardContent className="p-8 text-center space-y-8">
                <div className="space-y-3">
                  <div className="w-16 h-16 mx-auto rounded-2xl bg-slate-50 flex items-center justify-center border border-slate-200/50 shadow-inner">
                    <Zap className="w-8 h-8 text-[#00E5FF] animate-pulse" />
                  </div>
                  <h2 className="text-3xl font-black text-slate-800 tracking-tight">Ubin Geser</h2>
                  <span className="text-[10px] font-black bg-blue-50 text-blue-500 border border-blue-100 rounded-full px-3 py-1 uppercase tracking-widest">
                    Spatial • Interface Module
                  </span>
                </div>

                <div className="bg-slate-50 border border-slate-100 rounded-xl p-6 text-left space-y-4 max-w-md mx-auto relative overflow-hidden">
                  <p className="text-sm text-slate-500 leading-relaxed">
                    Geser ubin-ubin acak berurutan ke tempat kosong yang tersedia hingga tersusun rapi dari <strong>angka 1 sampai berurutan</strong> dengan celah kosong berada di pojok kanan bawah.
                  </p>
                </div>

                <Button 
                  onClick={() => {
                    playClick();
                    setPlaying(true);
                  }} 
                  className="w-full max-w-sm h-14 bg-slate-900 text-white rounded-xl font-bold tracking-wide hover:bg-slate-800 shadow-[0_10px_25px_rgba(0,0,0,0.1)] hover:-translate-y-0.5 transition-all"
                >
                  Mulai Kalibrasi Ubin
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        ) : !selectedMode || !selectedDifficulty ? (
          <motion.div
            key="mode-selection"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="w-full"
          >
            <div className="relative">
              <button 
                onClick={handleExit} 
                className="absolute left-0 top-6 text-slate-400 hover:text-slate-900 transition-colors z-20 flex items-center gap-1 text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" /> Batal
              </button>
              <ModeSelection
                gameName="Ubin Geser"
                hasDifficulty={true}
                onSelect={(mode, diff) => {
                  setSelectedMode(mode as "daily" | "random");
                  setSelectedDifficulty(diff as "easy" | "medium" | "hard" || "easy");
                  initGame(mode as "daily" | "random", (diff as "easy" | "medium" | "hard") || "easy");
                }}
              />
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="game-board"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="space-y-6"
          >
            <Card className="glass-panel border-[#00E5FF]/20 shadow-[0_24px_60px_rgba(0,229,255,0.06)] overflow-hidden relative">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-400 to-[#00E5FF]" />
              
              <CardContent className="p-6 md:p-8 space-y-6">
                {/* Board Header */}
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-3">
                    <button 
                      onClick={handleExit} 
                      className="text-slate-400 hover:text-slate-900 transition-colors p-1"
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div>
                      <h2 className="text-lg font-black text-slate-800 tracking-tight">Ubin Geser</h2>
                      <span className="text-[9px] font-bold text-[#00E5FF] tracking-widest uppercase">Grid: {gridSize}x{gridSize} ({selectedDifficulty})</span>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <div className="px-3 py-1 bg-slate-50 border border-slate-200/60 rounded-xl text-center shadow-inner min-w-[60px]">
                      <div className="text-[7px] font-black text-slate-400 uppercase tracking-widest">Moves</div>
                      <div className="text-xs font-black text-slate-700">{moves}</div>
                    </div>
                    <div className="px-3 py-1 bg-slate-50 border border-slate-200/60 rounded-xl text-center shadow-inner min-w-[70px]">
                      <div className="text-[7px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1 justify-center"><Clock className="w-2.5 h-2.5" /> Time</div>
                      <div className="text-xs font-black text-slate-700 font-mono">{formatTime(timer)}</div>
                    </div>
                    <Button 
                      variant="outline" 
                      size="icon" 
                      onClick={() => initGame(selectedMode, selectedDifficulty)}
                      className="w-10 h-10 rounded-xl"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                {/* Sliding Grid Matrix */}
                <div className="flex justify-center py-4">
                  <div className="bg-slate-900 p-4 rounded-2xl shadow-inner border border-slate-800 w-[320px] h-[320px] relative">
                    <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%)] bg-[size:100%_4px] pointer-events-none rounded-2xl" />
                    
                    <div 
                      className="grid gap-2.5 w-full h-full"
                      style={{
                        gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
                        gridTemplateRows: `repeat(${gridSize}, minmax(0, 1fr))`
                      }}
                    >
                      {tiles.map((val, idx) => {
                        const isCorrectSlot = val > 0 && val === idx + 1;
                        if (val === 0) {
                          // Empty slot placeholder
                          return (
                            <div key="empty" className="bg-slate-950/20 rounded-xl border border-slate-800/20 shadow-inner" />
                          );
                        }

                        return (
                          <motion.button
                            key={val}
                            layout
                            transition={{ type: "spring", stiffness: 120, damping: 15 }}
                            onClick={() => handleTileClick(idx)}
                            whileHover={{ scale: 1.03 }}
                            whileTap={{ scale: 0.97 }}
                            className={`rounded-xl border-2 font-black transition-colors duration-200 flex flex-col items-center justify-center cursor-pointer shadow-sm relative overflow-hidden group
                              ${isCorrectSlot 
                                ? "bg-emerald-50/10 border-emerald-500/50 text-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.04)]" 
                                : "bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700 hover:border-[#00E5FF]/40"
                              }`}
                          >
                            <span className="text-xl">{val}</span>
                            {/* Tiny high-tech indicator for correctly aligned tiles */}
                            {isCorrectSlot && (
                              <span className="text-[8px] font-black text-emerald-400 absolute bottom-1 uppercase tracking-tight">
                                ✓
                              </span>
                            )}
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="text-center text-[10px] text-slate-400 italic">
                  Klik ubin di dekat celah kosong untuk memindahkannya ke posisi kosong tersebut!
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Completion SpaceModal */}
      <SpaceModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Ubin Berhasil Dikalibrasi!"
        subtitle="Decoder Success Report"
      >
        <div className="text-center space-y-6 py-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-slate-50 border flex items-center justify-center shadow-inner">
            <ShieldCheck className="w-8 h-8 text-[#00E5FF] animate-bounce" />
          </div>

          <div className="space-y-2">
            <h3 className="text-2xl font-black text-slate-800">
              ALIGNMENT_COMPLETE
            </h3>
            <p className="text-sm text-slate-500 max-w-sm mx-auto leading-relaxed">
              Hebat! Anda berhasil menyelesaikan puzzle sliding ubin {gridSize}x{gridSize} dalam <strong>{moves} langkah</strong> dengan waktu pengerjaan <strong>{formatTime(timer)}</strong>!
            </p>
          </div>

          <div className="inline-flex items-center gap-2 px-4 py-2 bg-[#00E5FF]/10 border border-[#00E5FF]/30 text-[#00E5FF] rounded-2xl shadow-sm">
            <Trophy className="w-4 h-4 text-yellow-500 fill-current" />
            <span className="text-xs font-black tracking-wider uppercase">
              +{selectedDifficulty === "hard" ? 150 : selectedDifficulty === "medium" ? 100 : 50} XP RECORDED
            </span>
          </div>

          <div className="flex gap-4 max-w-md mx-auto pt-2">
            <Button 
              variant="outline" 
              onClick={() => {
                setIsModalOpen(false);
                initGame(selectedMode!, selectedDifficulty!);
              }}
              className="flex-1 h-12 rounded-xl"
            >
              Kalibrasi Ulang
            </Button>
            <Button 
              onClick={() => {
                setIsModalOpen(false);
                handleExit();
              }}
              className="flex-1 h-12 bg-slate-900 text-white hover:bg-slate-800 rounded-xl"
            >
              Menu Utama
            </Button>
          </div>
        </div>
      </SpaceModal>
    </div>
  );
}
