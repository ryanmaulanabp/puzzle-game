"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ModeSelection } from "@/components/shared/ModeSelection";
import { Cpu, RotateCcw, ArrowLeft, ShieldCheck, Trophy, Sparkles, Volume2, Grid } from "lucide-react";
import { playClick, playReveal, playSuccess, playError } from "@/lib/sound";
import { useStore } from "@/store/useStore";
import { SpaceModal } from "@/components/shared/SpaceModal";

type CellState = "empty" | "filled" | "marked"; // cycles blank -> cyan -> X mark

type PuzzleConfig = {
  size: number;
  solution: number[][]; // 1: filled, 0: empty
};

const PUZZLES: Record<"easy" | "medium" | "hard", PuzzleConfig> = {
  easy: {
    size: 5,
    solution: [
      [0, 0, 1, 0, 0],
      [0, 1, 1, 1, 0],
      [1, 1, 1, 1, 1],
      [0, 1, 1, 1, 0],
      [0, 1, 0, 1, 0]
    ] // Star shape
  },
  medium: {
    size: 5,
    solution: [
      [1, 0, 0, 0, 1],
      [0, 1, 1, 1, 0],
      [1, 1, 0, 1, 1],
      [1, 1, 1, 1, 1],
      [0, 1, 0, 1, 0]
    ] // Space Invader
  },
  hard: {
    size: 7,
    solution: [
      [0, 0, 1, 1, 1, 0, 0],
      [0, 1, 1, 1, 1, 1, 0],
      [1, 1, 0, 1, 0, 1, 1],
      [1, 1, 1, 1, 1, 1, 1],
      [0, 0, 1, 1, 1, 0, 0],
      [0, 1, 0, 0, 0, 1, 0],
      [1, 0, 0, 0, 0, 0, 1]
    ] // Alien UFO
  }
};

export default function NonogramPage() {
  const updateGameProgress = useStore((state) => state.updateGameProgress);

  const [playing, setPlaying] = useState(false);
  const [selectedMode, setSelectedMode] = useState<"daily" | "random" | null>(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState<"easy" | "medium" | "hard" | null>(null);

  const [size, setSize] = useState(5);
  const [grid, setGrid] = useState<CellState[][]>([]);
  const [solution, setSolution] = useState<number[][]>([]);
  const [rowClues, setRowClues] = useState<number[][]>([]);
  const [colClues, setColClues] = useState<number[][]>([]);

  const [gameOver, setGameOver] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const getDifficultyXP = () => {
    if (selectedDifficulty === "hard") return 150;
    if (selectedDifficulty === "medium") return 100;
    return 50;
  };

  // Helper to compute consecutive run clues for columns/rows
  const computeClues = (arr: number[]): number[] => {
    const clues: number[] = [];
    let count = 0;
    arr.forEach(val => {
      if (val === 1) {
        count++;
      } else if (count > 0) {
        clues.push(count);
        count = 0;
      }
    });
    if (count > 0) {
      clues.push(count);
    }
    return clues.length === 0 ? [0] : clues;
  };

  const initGame = (mode: "daily" | "random", diff: "easy" | "medium" | "hard") => {
    playReveal();
    setGameOver(false);
    setIsModalOpen(false);
    setPlaying(true);

    const puzzle = PUZZLES[diff];
    setSize(puzzle.size);
    setSolution(puzzle.solution);

    // Initialize empty state grid
    const emptyGrid = Array.from({ length: puzzle.size }, () => 
      Array(puzzle.size).fill("empty")
    );
    setGrid(emptyGrid);

    // Compute Row Clues
    const rClues = puzzle.solution.map(row => computeClues(row));
    setRowClues(rClues);

    // Compute Column Clues
    const cClues: number[][] = [];
    for (let c = 0; c < puzzle.size; c++) {
      const colArr = puzzle.solution.map(row => row[c]);
      cClues.push(computeClues(colArr));
    }
    setColClues(cClues);
  };

  const handleCellClick = (r: number, c: number, buttonType: "left" | "right") => {
    if (gameOver) return;
    playClick();

    const nextGrid = [...grid.map(row => [...row])];
    const curr = nextGrid[r][c];

    if (buttonType === "left") {
      // cycle empty -> filled -> empty
      nextGrid[r][c] = curr === "filled" ? "empty" : "filled";
    } else {
      // cycle empty -> marked -> empty
      nextGrid[r][c] = curr === "marked" ? "empty" : "marked";
    }

    setGrid(nextGrid);
    checkSolution(nextGrid);
  };

  const checkSolution = (currentGrid: CellState[][]) => {
    let matches = true;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const isSolutionFilled = solution[r][c] === 1;
        const isUserFilled = currentGrid[r][c] === "filled";

        if (isSolutionFilled !== isUserFilled) {
          matches = false;
          break;
        }
      }
    }

    if (matches) {
      playSuccess();
      setGameOver(true);
      setTimeout(() => {
        setIsModalOpen(true);
        const xp = getDifficultyXP();
        updateGameProgress("nonogram", xp, true);
      }, 500);
    }
  };

  const handleExit = () => {
    playClick();
    setPlaying(false);
    setSelectedMode(null);
    setSelectedDifficulty(null);
    setGrid([]);
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-4">
      <AnimatePresence mode="wait">
        {!playing ? (
          <motion.div
            key="intro"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
          >
            <Card className="glass-panel border-[#00E5FF]/20 shadow-[0_24px_60px_rgba(0,229,255,0.06)] overflow-hidden relative max-w-2xl mx-auto">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-400 to-[#00E5FF]" />
              
              <CardContent className="p-8 text-center space-y-8">
                <div className="space-y-3">
                  <div className="w-16 h-16 mx-auto rounded-2xl bg-slate-50 flex items-center justify-center border border-slate-200/50 shadow-inner">
                    <Grid className="w-8 h-8 text-[#00E5FF] animate-pulse" />
                  </div>
                  <h2 className="text-3xl font-black text-slate-800 tracking-tight">Nonogram</h2>
                  <span className="text-[10px] font-black bg-blue-50 text-blue-500 border border-blue-100 rounded-full px-3 py-1 uppercase tracking-widest">
                    Logic • Paint-by-Numbers Matrix
                  </span>
                </div>

                <div className="bg-slate-50 border border-slate-100 rounded-xl p-6 text-left space-y-4 max-w-md mx-auto">
                  <p className="text-sm text-slate-500 leading-relaxed">
                    Pecahkan teka-teki logika biner dengan mengisi kotak matriks berdasarkan angka petunjuk baris dan kolom. Susun piksel neon cyan yang tepat untuk mendekripsi gambar target!
                  </p>
                </div>

                <Button 
                  onClick={() => {
                    playClick();
                    setPlaying(true);
                  }} 
                  className="w-full max-w-sm h-14 bg-slate-900 text-white rounded-xl font-bold tracking-wide hover:bg-slate-800 shadow-[0_10px_25px_rgba(0,0,0,0.1)] hover:-translate-y-0.5 transition-all cursor-pointer"
                >
                  Mulai Dekripsi Piksel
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
            className="w-full max-w-2xl mx-auto"
          >
            <div className="relative">
              <button 
                onClick={handleExit} 
                className="absolute left-0 top-6 text-slate-400 hover:text-slate-900 transition-colors z-20 flex items-center gap-1 text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" /> Batal
              </button>
              <ModeSelection
                gameName="Nonogram"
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
                      className="text-slate-400 hover:text-slate-900 transition-colors p-1 cursor-pointer"
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div>
                      <h2 className="text-lg font-black text-slate-800 tracking-tight">Nonogram</h2>
                      <span className="text-[9px] font-bold text-[#00E5FF] tracking-widest uppercase">Target Matrix: {size}x{size} ({selectedDifficulty})</span>
                    </div>
                  </div>
                </div>

                {/* Nonogram Interactive Clues Board Layout */}
                <div className="flex flex-col items-center justify-center py-6 overflow-x-auto">
                  <div className="bg-slate-950 p-8 rounded-3xl border border-slate-800 shadow-2xl relative">
                    <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.15)_50%)] bg-[size:100%_4px] pointer-events-none rounded-3xl" />
                    
                    <div className="relative grid gap-1.5" style={{
                      gridTemplateColumns: `minmax(48px, auto) repeat(${size}, 40px)`
                    }}>
                      
                      {/* Top Corner block */}
                      <div className="w-12 h-12" />

                      {/* Column Clues */}
                      {colClues.map((clue, cIdx) => (
                        <div key={`col-clue-${cIdx}`} className="h-12 w-10 flex flex-col justify-end items-center gap-1 pb-1 text-slate-400 font-mono text-[10px] font-black leading-none bg-slate-900/60 rounded-t-md">
                          {clue.map((n, idx) => (
                            <span key={idx}>{n}</span>
                          ))}
                        </div>
                      ))}

                      {/* Rows layout containing Row Clues & actual active cells */}
                      {grid.map((row, rIdx) => (
                        <div key={`row-${rIdx}`} className="contents">
                          {/* Row Clue Header */}
                          <div className="h-10 w-12 flex justify-end items-center gap-1 pr-2 text-slate-400 font-mono text-[10px] font-black leading-none bg-slate-900/60 rounded-l-md">
                            {rowClues[rIdx]?.map((n, idx) => (
                              <span key={idx}>{n}</span>
                            ))}
                          </div>

                          {/* Grid Cells */}
                          {row.map((cell, cIdx) => {
                            const isFilled = cell === "filled";
                            const isMarked = cell === "marked";

                            return (
                              <div
                                key={`cell-${rIdx}-${cIdx}`}
                                onClick={() => handleCellClick(rIdx, cIdx, "left")}
                                onContextMenu={(e) => {
                                  e.preventDefault();
                                  handleCellClick(rIdx, cIdx, "right");
                                }}
                                className={`w-10 h-10 border transition-all select-none cursor-pointer flex items-center justify-center font-mono font-black text-xs ${
                                  isFilled
                                    ? "bg-[#00E5FF] border-[#00E5FF] shadow-[0_0_12px_rgba(0,229,255,0.4)] text-white"
                                    : isMarked
                                    ? "bg-slate-900 border-slate-800 text-red-500"
                                    : "bg-slate-950 border-slate-800/80 hover:border-blue-400/40 text-transparent"
                                }`}
                              >
                                {isMarked ? "X" : ""}
                              </div>
                            );
                          })}
                        </div>
                      ))}

                    </div>
                  </div>
                </div>

                <div className="text-center text-[10px] text-slate-400 italic">
                  Tip: Klik kiri untuk mengisi piksel cyan. Klik kanan (atau tap ganda) untuk menandai kotak kosong (X).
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
        title="Dekripsi Gambar Nonogram Selesai!"
        subtitle="Matrix Logic Report"
      >
        <div className="text-center space-y-6 py-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-slate-50 border flex items-center justify-center shadow-inner">
            <ShieldCheck className="w-8 h-8 text-[#00E5FF] animate-bounce" />
          </div>

          <div className="space-y-2">
            <h3 className="text-2xl font-black text-slate-800">
              NONOGRAM_DECRYPT_OK
            </h3>
            <p className="text-sm text-slate-500 max-w-sm mx-auto leading-relaxed">
              Luar biasa! Matriks gambar logik biner tingkat {selectedDifficulty} berhasil dipecahkan dengan tingkat kecocokan 100%!
            </p>
          </div>

          <div className="inline-flex items-center gap-2 px-4 py-2 bg-[#00E5FF]/10 border border-[#00E5FF]/30 text-[#00E5FF] rounded-2xl shadow-sm">
            <Trophy className="w-4 h-4 text-yellow-500 fill-current" />
            <span className="text-xs font-black tracking-wider uppercase">
              +{getDifficultyXP()} XP RECORDED
            </span>
          </div>

          <div className="flex gap-4 max-w-md mx-auto pt-2">
            <Button 
              variant="outline" 
              onClick={() => {
                setIsModalOpen(false);
                initGame(selectedMode!, selectedDifficulty!);
              }}
              className="flex-1 h-12 rounded-xl cursor-pointer"
            >
              Ulangi Kalibrasi
            </Button>
            <Button 
              onClick={() => {
                setIsModalOpen(false);
                handleExit();
              }}
              className="flex-1 h-12 bg-slate-900 text-white hover:bg-slate-800 rounded-xl cursor-pointer"
            >
              Menu Utama
            </Button>
          </div>
        </div>
      </SpaceModal>
    </div>
  );
}
