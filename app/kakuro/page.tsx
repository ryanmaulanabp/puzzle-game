"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ModeSelection } from "@/components/shared/ModeSelection";
import { Cpu, RotateCcw, ArrowLeft, ShieldCheck, Trophy, Sparkles, Hash, AlertCircle } from "lucide-react";
import { playClick, playReveal, playSuccess, playError } from "@/lib/sound";
import { useStore } from "@/store/useStore";
import { SpaceModal } from "@/components/shared/SpaceModal";

type PlayableCell = {
  type: "white";
  correct: number;
  value: string;
};

type ClueCell = {
  type: "clue";
  rowSum?: number;
  colSum?: number;
};

type BlockedCell = {
  type: "blocked";
};

type KakuroCell = BlockedCell | ClueCell | PlayableCell;

type BoardConfig = {
  size: number;
  grid: KakuroCell[][];
};

const PUZZLES: Record<"easy" | "medium" | "hard", BoardConfig> = {
  easy: {
    size: 3,
    grid: [
      [
        { type: "blocked" },
        { type: "clue", colSum: 4 },
        { type: "clue", colSum: 3 }
      ],
      [
        { type: "clue", rowSum: 3 },
        { type: "white", correct: 1, value: "" },
        { type: "white", correct: 2, value: "" }
      ],
      [
        { type: "clue", rowSum: 4 },
        { type: "white", correct: 3, value: "" },
        { type: "white", correct: 1, value: "" }
      ]
    ]
  },
  medium: {
    size: 4,
    grid: [
      [
        { type: "blocked" },
        { type: "clue", colSum: 8 },
        { type: "clue", colSum: 11 },
        { type: "clue", colSum: 8 }
      ],
      [
        { type: "clue", rowSum: 6 },
        { type: "white", correct: 1, value: "" },
        { type: "white", correct: 2, value: "" },
        { type: "white", correct: 3, value: "" }
      ],
      [
        { type: "clue", rowSum: 12 },
        { type: "white", correct: 5, value: "" },
        { type: "white", correct: 6, value: "" },
        { type: "white", correct: 1, value: "" }
      ],
      [
        { type: "clue", rowSum: 9 },
        { type: "white", correct: 2, value: "" },
        { type: "white", correct: 3, value: "" },
        { type: "white", correct: 4, value: "" }
      ]
    ]
  },
  hard: {
    size: 5,
    grid: [
      [
        { type: "blocked" },
        { type: "clue", colSum: 12 },
        { type: "clue", colSum: 22 },
        { type: "clue", colSum: 14 },
        { type: "blocked" }
      ],
      [
        { type: "clue", rowSum: 12 },
        { type: "white", correct: 3, value: "" },
        { type: "white", correct: 5, value: "" },
        { type: "white", correct: 4, value: "" },
        { type: "clue", colSum: 14 }
      ],
      [
        { type: "clue", rowSum: 24 },
        { type: "white", correct: 9, value: "" },
        { type: "white", correct: 8, value: "" },
        { type: "white", correct: 2, value: "" },
        { type: "white", correct: 5, value: "" }
      ],
      [
        { type: "blocked" },
        { type: "clue", rowSum: 22 },
        { type: "white", correct: 9, value: "" },
        { type: "white", correct: 7, value: "" },
        { type: "white", correct: 6, value: "" }
      ],
      [
        { type: "blocked" },
        { type: "blocked" },
        { type: "clue", rowSum: 4 },
        { type: "white", correct: 1, value: "" },
        { type: "white", correct: 3, value: "" }
      ]
    ]
  }
};

type CellCoords = { r: number; c: number };

export default function KakuroPage() {
  const updateGameProgress = useStore((state) => state.updateGameProgress);

  const [playing, setPlaying] = useState(false);
  const [selectedMode, setSelectedMode] = useState<"daily" | "random" | null>(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState<"easy" | "medium" | "hard" | null>(null);

  const [size, setSize] = useState(3);
  const [grid, setGrid] = useState<string[][]>([]); // Holds user input values
  const [puzzleGrid, setPuzzleGrid] = useState<KakuroCell[][]>([]);
  const [selectedCell, setSelectedCell] = useState<CellCoords | null>(null);

  const [rowErrors, setRowErrors] = useState<boolean[][]>([]);
  const [colErrors, setColErrors] = useState<boolean[][]>([]);

  const [gameOver, setGameOver] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const getDifficultyXP = () => {
    if (selectedDifficulty === "hard") return 150;
    if (selectedDifficulty === "medium") return 100;
    return 50;
  };

  const initGame = (mode: "daily" | "random", diff: "easy" | "medium" | "hard") => {
    playReveal();
    setGameOver(false);
    setIsModalOpen(false);
    setPlaying(true);
    setSelectedCell(null);

    const puzzle = PUZZLES[diff];
    setSize(puzzle.size);
    setPuzzleGrid(puzzle.grid);

    // Initialize values matrix with empty strings
    const emptyValues = Array.from({ length: puzzle.size }, () => 
      Array(puzzle.size).fill("")
    );
    setGrid(emptyValues);
    setRowErrors(Array.from({ length: puzzle.size }, () => Array(puzzle.size).fill(false)));
    setColErrors(Array.from({ length: puzzle.size }, () => Array(puzzle.size).fill(false)));
  };

  // Keyboard Listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameOver || !selectedCell) return;
      const { r, c } = selectedCell;
      if (e.key >= "1" && e.key <= "9") {
        updateCellValue(r, c, e.key);
      } else if (e.key === "Backspace" || e.key === "Delete" || e.key === "0") {
        updateCellValue(r, c, "");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedCell, gameOver, grid, puzzleGrid]);

  const updateCellValue = (r: number, c: number, val: string) => {
    playClick();
    const nextGrid = grid.map((row, rIdx) => 
      row.map((cell, cIdx) => (rIdx === r && cIdx === c ? val : cell))
    );
    setGrid(nextGrid);
    validateGrid(nextGrid);
  };

  const validateGrid = (currentGrid: string[][]) => {
    const rErrors = Array.from({ length: size }, () => Array(size).fill(false));
    const cErrors = Array.from({ length: size }, () => Array(size).fill(false));

    // Validate Row Runs
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const cell = puzzleGrid[r][c];
        if (cell && cell.type === "clue" && cell.rowSum !== undefined) {
          const runCells: CellCoords[] = [];
          let currC = c + 1;
          while (currC < size && puzzleGrid[r][currC]?.type === "white") {
            runCells.push({ r, c: currC });
            currC++;
          }

          const values = runCells.map(coords => currentGrid[coords.r][coords.c]).filter(v => v !== "");
          const numValues = values.map(Number);
          const hasDuplicates = new Set(numValues).size !== numValues.length;
          const sum = numValues.reduce((a, b) => a + b, 0);
          const isOverflow = sum > cell.rowSum;
          const isFullyFilled = values.length === runCells.length;
          const isIncorrectSum = isFullyFilled && sum !== cell.rowSum;

          if (hasDuplicates || isOverflow || isIncorrectSum) {
            runCells.forEach(coords => {
              rErrors[coords.r][coords.c] = true;
            });
          }
        }
      }
    }

    // Validate Column Runs
    for (let c = 0; c < size; c++) {
      for (let r = 0; r < size; r++) {
        const cell = puzzleGrid[r][c];
        if (cell && cell.type === "clue" && cell.colSum !== undefined) {
          const runCells: CellCoords[] = [];
          let currR = r + 1;
          while (currR < size && puzzleGrid[currR][c]?.type === "white") {
            runCells.push({ r: currR, c });
            currR++;
          }

          const values = runCells.map(coords => currentGrid[coords.r][coords.c]).filter(v => v !== "");
          const numValues = values.map(Number);
          const hasDuplicates = new Set(numValues).size !== numValues.length;
          const sum = numValues.reduce((a, b) => a + b, 0);
          const isOverflow = sum > cell.colSum;
          const isFullyFilled = values.length === runCells.length;
          const isIncorrectSum = isFullyFilled && sum !== cell.colSum;

          if (hasDuplicates || isOverflow || isIncorrectSum) {
            runCells.forEach(coords => {
              cErrors[coords.r][coords.c] = true;
            });
          }
        }
      }
    }

    setRowErrors(rErrors);
    setColErrors(cErrors);

    // Check complete and perfect puzzle solution
    let solved = true;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const cell = puzzleGrid[r][c];
        if (cell && cell.type === "white") {
          const userVal = Number(currentGrid[r][c]);
          if (userVal !== cell.correct) {
            solved = false;
            break;
          }
        }
      }
      if (!solved) break;
    }

    if (solved) {
      playSuccess();
      setGameOver(true);
      setTimeout(() => {
        setIsModalOpen(true);
        const xp = getDifficultyXP();
        updateGameProgress("kakuro", xp, true);
      }, 600);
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
                    <Hash className="w-8 h-8 text-[#00E5FF] animate-pulse" />
                  </div>
                  <h2 className="text-3xl font-black text-slate-800 tracking-tight">Kakuro</h2>
                  <span className="text-[10px] font-black bg-blue-50 text-blue-500 border border-blue-100 rounded-full px-3 py-1 uppercase tracking-widest">
                    Logic • Arithmetic Cross Sums
                  </span>
                </div>

                <div className="bg-slate-50 border border-slate-100 rounded-xl p-6 text-left space-y-4 max-w-md mx-auto">
                  <p className="text-sm text-slate-500 leading-relaxed">
                    Selesaikan persamaan matematika silang berbahan bilangan biner. Masukkan angka 1-9 pada kotak putih sedemikian rupa agar penjumlahan baris dan kolom sesuai dengan angka petunjuk pembagi tanpa angka ganda!
                  </p>
                </div>

                <Button 
                  onClick={() => {
                    playClick();
                    setPlaying(true);
                  }} 
                  className="w-full max-w-sm h-14 bg-slate-900 text-white rounded-xl font-bold tracking-wide hover:bg-slate-800 shadow-[0_10px_25px_rgba(0,0,0,0.1)] hover:-translate-y-0.5 transition-all cursor-pointer"
                >
                  Mulai Kalibrasi Kakuro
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
                gameName="Kakuro"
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
                      <h2 className="text-lg font-black text-slate-800 tracking-tight">Kakuro</h2>
                      <span className="text-[9px] font-bold text-[#00E5FF] tracking-widest uppercase">Grid: {size}x{size} ({selectedDifficulty})</span>
                    </div>
                  </div>
                </div>

                {/* Grid container layout */}
                <div className="flex flex-col items-center justify-center py-6 overflow-x-auto">
                  <div className="bg-slate-950 p-6 rounded-3xl border border-slate-800 shadow-2xl relative">
                    <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.15)_50%)] bg-[size:100%_4px] pointer-events-none rounded-3xl" />
                    
                    <div 
                      className="relative grid gap-1.5"
                      style={{
                        gridTemplateColumns: `repeat(${size}, minmax(56px, 64px))`,
                        gridTemplateRows: `repeat(${size}, minmax(56px, 64px))`
                      }}
                    >
                      {puzzleGrid.map((row, rIdx) => 
                        row.map((cell, cIdx) => {
                          const isSelected = selectedCell?.r === rIdx && selectedCell?.c === cIdx;
                          const hasErr = rowErrors[rIdx]?.[cIdx] || colErrors[rIdx]?.[cIdx];

                          if (cell.type === "blocked") {
                            return (
                              <div 
                                key={`blocked-${rIdx}-${cIdx}`} 
                                className="w-full h-full bg-slate-900 border border-slate-800/80 rounded-lg relative overflow-hidden"
                              >
                                {/* Futuristic striped block decoration */}
                                <div className="absolute inset-0 opacity-10 bg-[repeating-linear-gradient(45deg,transparent,transparent_8px,#00E5FF_8px,#00E5FF_16px)]" />
                              </div>
                            );
                          }

                          if (cell.type === "clue") {
                            return (
                              <div 
                                key={`clue-${rIdx}-${cIdx}`}
                                className="w-full h-full bg-slate-900 border border-slate-800 text-slate-300 rounded-lg relative overflow-hidden"
                              >
                                {/* Diagonal split line */}
                                <div className="absolute inset-0 bg-[linear-gradient(to_bottom_right,transparent_calc(50%-1px),#475569_calc(50%-1px),#475569_calc(50%+1px),transparent_calc(50%+1px))]" />
                                
                                {/* Column sum (bottom-left) */}
                                {cell.colSum !== undefined && (
                                  <span className="absolute left-1.5 bottom-1.5 text-[10px] md:text-xs font-black font-mono text-[#00E5FF] leading-none">
                                    {cell.colSum}
                                  </span>
                                )}

                                {/* Row sum (top-right) */}
                                {cell.rowSum !== undefined && (
                                  <span className="absolute right-1.5 top-1.5 text-[10px] md:text-xs font-black font-mono text-emerald-400 leading-none">
                                    {cell.rowSum}
                                  </span>
                                )}
                              </div>
                            );
                          }

                          // White Playable Cell
                          const userVal = grid[rIdx]?.[cIdx] || "";
                          return (
                            <div
                              key={`white-${rIdx}-${cIdx}`}
                              onClick={() => {
                                if (gameOver) return;
                                playClick();
                                setSelectedCell({ r: rIdx, c: cIdx });
                              }}
                              className={`w-full h-full rounded-lg border transition-all select-none cursor-pointer flex items-center justify-center font-mono font-black text-xl ${
                                isSelected
                                  ? "bg-[#00E5FF]/10 border-[#00E5FF] shadow-[0_0_12px_rgba(0,229,255,0.4)] text-[#00E5FF]"
                                  : hasErr
                                  ? "bg-rose-500/10 border-rose-500 text-rose-500 shadow-[0_0_8px_rgba(239,68,68,0.2)]"
                                  : "bg-slate-950 border-slate-800 text-slate-100 hover:border-slate-600"
                              }`}
                            >
                              <AnimatePresence mode="wait">
                                {userVal ? (
                                  <motion.span
                                    key={userVal}
                                    initial={{ scale: 0.5, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    exit={{ scale: 0.5, opacity: 0 }}
                                    transition={{ type: "spring", stiffness: 220, damping: 12 }}
                                  >
                                    {userVal}
                                  </motion.span>
                                ) : null}
                              </AnimatePresence>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>

                {/* Cyber keypad block */}
                {!gameOver && selectedCell && (
                  <div className="flex flex-col items-center justify-center gap-3 pt-2">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Digital Input Keyboard:</span>
                    <div className="flex flex-wrap justify-center gap-2 max-w-sm">
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
                        <button
                          key={num}
                          onClick={() => updateCellValue(selectedCell.r, selectedCell.c, String(num))}
                          className="w-10 h-10 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 font-mono font-black text-base flex items-center justify-center hover:bg-[#00E5FF]/10 hover:border-[#00E5FF] hover:text-[#00E5FF] transition-all transform hover:-translate-y-0.5 cursor-pointer shadow-sm"
                        >
                          {num}
                        </button>
                      ))}
                      <button
                        onClick={() => updateCellValue(selectedCell.r, selectedCell.c, "")}
                        className="px-4 h-10 rounded-lg bg-slate-100 border border-slate-200 text-slate-500 hover:bg-rose-50 border-rose-200 hover:text-rose-600 transition-all font-bold text-xs uppercase tracking-wider flex items-center justify-center cursor-pointer"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                )}

                <div className="text-center text-[10px] text-slate-400 italic">
                  Tip: Klik kotak putih, lalu gunakan keypad layar atau tekan tombol angka 1-9 di keyboard fisik untuk mengisi. Tekan Backspace untuk menghapus.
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
        title="Dekripsi Kakuro Selesai!"
        subtitle="Matrix Logic Report"
      >
        <div className="text-center space-y-6 py-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-slate-50 border flex items-center justify-center shadow-inner">
            <ShieldCheck className="w-8 h-8 text-[#00E5FF] animate-bounce" />
          </div>

          <div className="space-y-2">
            <h3 className="text-2xl font-black text-slate-800">
              KAKURO_DECRYPT_OK
            </h3>
            <p className="text-sm text-slate-500 max-w-sm mx-auto leading-relaxed">
              Selamat! Kalibrasi matriks penjumlahan matematika silang tingkat {selectedDifficulty} berhasil diselesaikan secara sempurna!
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
