"use client";

import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ModeSelection } from "@/components/shared/ModeSelection";
import { Cpu, RotateCcw, ArrowLeft, ShieldCheck, Trophy, Grid, BookOpen, AlertCircle } from "lucide-react";
import { playClick, playReveal, playSuccess, playError } from "@/lib/sound";
import { useStore } from "@/store/useStore";
import { SpaceModal } from "@/components/shared/SpaceModal";

type Cell = {
  r: number;
  c: number;
  correct: string;
  isBlocked: boolean;
};

type Clue = {
  number: number;
  direction: "across" | "down";
  clueText: string;
  answerLength: number;
  startCell: { r: number; c: number };
};

type CrosswordPuzzle = {
  size: number;
  grid: Cell[][];
  clues: Clue[];
};

// Fixed premium hand-crafted Indonesian Tech Crosswords
const PUZZLES: Record<"easy" | "medium" | "hard", CrosswordPuzzle> = {
  easy: {
    size: 3,
    grid: [
      [
        { r: 0, c: 0, correct: "W", isBlocked: false },
        { r: 0, c: 1, correct: "E", isBlocked: false },
        { r: 0, c: 2, correct: "B", isBlocked: false }
      ],
      [
        { r: 1, c: 0, correct: "A", isBlocked: false },
        { r: 1, c: 1, correct: "#", isBlocked: true },
        { r: 1, c: 2, correct: "I", isBlocked: false }
      ],
      [
        { r: 2, c: 0, correct: "N", isBlocked: false },
        { r: 2, c: 1, correct: "E", isBlocked: false },
        { r: 2, c: 2, correct: "T", isBlocked: false }
      ]
    ],
    clues: [
      { number: 1, direction: "across", clueText: "Jaringan situs komputasi global (World Wide ___)", answerLength: 3, startCell: { r: 0, c: 0 } },
      { number: 3, direction: "across", clueText: "Jaringan komputer dasar / kependekan internet", answerLength: 3, startCell: { r: 2, c: 0 } },
      { number: 1, direction: "down", clueText: "Wide Area Network (Jaringan area luas skala benua)", answerLength: 3, startCell: { r: 0, c: 0 } },
      { number: 2, direction: "down", clueText: "Unit penyimpanan data biner terkecil (0 atau 1)", answerLength: 3, startCell: { r: 0, c: 2 } }
    ]
  },
  medium: {
    size: 4,
    grid: [
      [
        { r: 0, c: 0, correct: "C", isBlocked: false },
        { r: 0, c: 1, correct: "H", isBlocked: false },
        { r: 0, c: 2, correct: "I", isBlocked: false },
        { r: 0, c: 3, correct: "P", isBlocked: false }
      ],
      [
        { r: 1, c: 0, correct: "P", isBlocked: false },
        { r: 1, c: 1, correct: "#", isBlocked: true },
        { r: 1, c: 2, correct: "#", isBlocked: true },
        { r: 1, c: 3, correct: "O", isBlocked: false }
      ],
      [
        { r: 2, c: 0, correct: "U", isBlocked: false },
        { r: 2, c: 1, correct: "S", isBlocked: false },
        { r: 2, c: 2, correct: "E", isBlocked: false },
        { r: 2, c: 3, correct: "R", isBlocked: false }
      ],
      [
        { r: 3, c: 0, correct: "S", isBlocked: false },
        { r: 3, c: 1, correct: "#", isBlocked: true },
        { r: 3, c: 2, correct: "#", isBlocked: true },
        { r: 3, c: 3, correct: "T", isBlocked: false }
      ]
    ],
    clues: [
      { number: 1, direction: "across", clueText: "Sirkuit elektronik mikro terpadu berbahan silikon", answerLength: 4, startCell: { r: 0, c: 0 } },
      { number: 3, direction: "across", clueText: "Pengguna / operator akhir suatu sistem komputer", answerLength: 4, startCell: { r: 2, c: 0 } },
      { number: 1, direction: "down", clueText: "Central Processing Units (Processor jamak sistem)", answerLength: 4, startCell: { r: 0, c: 0 } },
      { number: 2, direction: "down", clueText: "Gerbang fisik konektor kabel data pada mainframe", answerLength: 4, startCell: { r: 0, c: 3 } }
    ]
  },
  hard: {
    size: 5,
    grid: [
      [
        { r: 0, c: 0, correct: "M", isBlocked: false },
        { r: 0, c: 1, correct: "O", isBlocked: false },
        { r: 0, c: 2, correct: "D", isBlocked: false },
        { r: 0, c: 3, correct: "E", isBlocked: false },
        { r: 0, c: 4, correct: "M", isBlocked: false }
      ],
      [
        { r: 1, c: 0, correct: "O", isBlocked: false },
        { r: 1, c: 1, correct: "#", isBlocked: true },
        { r: 1, c: 2, correct: "#", isBlocked: true },
        { r: 1, c: 3, correct: "#", isBlocked: true },
        { r: 1, c: 4, correct: "O", isBlocked: false }
      ],
      [
        { r: 2, c: 0, correct: "N", isBlocked: false },
        { r: 2, c: 1, correct: "E", isBlocked: false },
        { r: 2, c: 2, correct: "O", isBlocked: false },
        { r: 2, c: 3, correct: "N", isBlocked: false },
        { r: 2, c: 4, correct: "S", isBlocked: false }
      ],
      [
        { r: 3, c: 0, correct: "I", isBlocked: false },
        { r: 3, c: 1, correct: "#", isBlocked: true },
        { r: 3, c: 2, correct: "#", isBlocked: true },
        { r: 3, c: 3, correct: "#", isBlocked: true },
        { r: 3, c: 4, correct: "E", isBlocked: false }
      ],
      [
        { r: 4, c: 0, correct: "T", isBlocked: false },
        { r: 4, c: 1, correct: "E", isBlocked: false },
        { r: 4, c: 2, correct: "K", isBlocked: false },
        { r: 4, c: 3, correct: "S", isBlocked: false },
        { r: 4, c: 4, correct: "#", isBlocked: true }
      ]
    ],
    clues: [
      { number: 1, direction: "across", clueText: "Alat modulasi & demodulator sinyal jaringan internet", answerLength: 5, startCell: { r: 0, c: 0 } },
      { number: 3, direction: "across", clueText: "Gas mulia pemancar cahaya pendar terang warna-warni", answerLength: 5, startCell: { r: 2, c: 0 } },
      { number: 5, direction: "across", clueText: "Rangkaian karakter alfabet terstruktur tulisan", answerLength: 4, startCell: { r: 4, c: 0 } },
      { number: 1, direction: "down", clueText: "Layar penampil visual grafis - singkatan monitor", answerLength: 5, startCell: { r: 0, c: 0 } },
      { number: 2, direction: "down", clueText: "Alat penunjuk pointer komputer genggam (Glosarium)", answerLength: 4, startCell: { r: 0, c: 4 } }
    ]
  }
};

export default function TTSMiniPage() {
  const updateGameProgress = useStore((state) => state.updateGameProgress);

  const [playing, setPlaying] = useState(false);
  const [selectedMode, setSelectedMode] = useState<"daily" | "random" | null>(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState<"easy" | "medium" | "hard" | null>(null);

  const [puzzle, setPuzzle] = useState<CrosswordPuzzle | null>(null);
  const [userInput, setUserInput] = useState<string[][]>([]); // Grid of input strings
  const [focusedCell, setFocusedCell] = useState<{ r: number; c: number } | null>(null);
  const [selectedDirection, setSelectedDirection] = useState<"across" | "down">("across");

  const [gameOver, setGameOver] = useState(false);
  const [gameWon, setGameWon] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showErrorAlert, setShowErrorAlert] = useState(false);

  const hiddenInputRef = useRef<HTMLInputElement>(null);

  const getDifficultyXP = () => {
    if (selectedDifficulty === "hard") return 150;
    if (selectedDifficulty === "medium") return 100;
    return 50;
  };

  const getActiveClue = () => {
    if (!focusedCell || !puzzle) return null;
    const { r, c } = focusedCell;
    return puzzle.clues.find(clue => {
      if (clue.direction !== selectedDirection) return false;
      const { r: startR, c: startC } = clue.startCell;
      if (selectedDirection === "across") {
        return r === startR && c >= startC && c < startC + clue.answerLength;
      } else {
        return c === startC && r >= startR && r < startR + clue.answerLength;
      }
    });
  };

  const initGame = (mode: "daily" | "random", diff: "easy" | "medium" | "hard") => {
    playReveal();
    setGameOver(false);
    setGameWon(false);
    setIsModalOpen(false);
    setPlaying(true);

    const activePuzzle = PUZZLES[diff];
    setPuzzle(activePuzzle);
    
    // Initialize empty user input grid
    const emptyInput = Array.from({ length: activePuzzle.size }, () => 
      Array(activePuzzle.size).fill("")
    );
    setUserInput(emptyInput);
    setFocusedCell(null);
    setSelectedDirection("across");
  };

  const handleCellClick = (r: number, c: number, cell: Cell) => {
    if (cell.isBlocked || gameOver || gameWon) return;
    
    playClick();

    if (focusedCell && focusedCell.r === r && focusedCell.c === c) {
      // Toggle direction if clicking same cell
      setSelectedDirection(prev => prev === "across" ? "down" : "across");
    } else {
      setFocusedCell({ r, c });
    }

    // Force focus hidden input for mobile keyboard support
    setTimeout(() => {
      hiddenInputRef.current?.focus();
    }, 50);
  };

  // Keyboard navigation & typing handler
  useEffect(() => {
    if (!playing || !focusedCell || gameOver || gameWon) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toUpperCase();
      const { r, c } = focusedCell;

      if (key === "BACKSPACE") {
        e.preventDefault();
        playClick();
        
        const nextInput = [...userInput.map(row => [...row])];
        nextInput[r][c] = "";
        setUserInput(nextInput);

        // Move cursor back
        moveCursor("back");
      } else if (/^[A-Z]$/.test(key)) {
        e.preventDefault();
        playClick();

        const nextInput = [...userInput.map(row => [...row])];
        nextInput[r][c] = key;
        setUserInput(nextInput);

        // Move cursor forward
        moveCursor("forward");
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        moveCursorByOffset(-1, 0);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        moveCursorByOffset(1, 0);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        moveCursorByOffset(0, -1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        moveCursorByOffset(0, 1);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [playing, focusedCell, userInput, selectedDirection, gameOver, gameWon]);

  const moveCursor = (dir: "forward" | "back") => {
    if (!puzzle || !focusedCell) return;
    const { r, c } = focusedCell;
    const offset = dir === "forward" ? 1 : -1;
    
    if (selectedDirection === "across") {
      let nextCol = c + offset;
      while (nextCol >= 0 && nextCol < puzzle.size) {
        if (!puzzle.grid[r][nextCol].isBlocked) {
          setFocusedCell({ r, c: nextCol });
          return;
        }
        nextCol += offset;
      }
    } else {
      let nextRow = r + offset;
      while (nextRow >= 0 && nextRow < puzzle.size) {
        if (!puzzle.grid[nextRow][c].isBlocked) {
          setFocusedCell({ r: nextRow, c });
          return;
        }
        nextRow += offset;
      }
    }
  };

  const moveCursorByOffset = (rowOffset: number, colOffset: number) => {
    if (!puzzle || !focusedCell) return;
    const { r, c } = focusedCell;
    
    const nextRow = r + rowOffset;
    const nextCol = c + colOffset;

    if (nextRow >= 0 && nextRow < puzzle.size && nextCol >= 0 && nextCol < puzzle.size) {
      if (!puzzle.grid[nextRow][nextCol].isBlocked) {
        playClick();
        setFocusedCell({ r: nextRow, c: nextCol });
      }
    }
  };

  const handleVerifyGrid = () => {
    if (!puzzle) return;

    let isCorrect = true;
    for (let r = 0; r < puzzle.size; r++) {
      for (let c = 0; c < puzzle.size; c++) {
        const cell = puzzle.grid[r][c];
        if (!cell.isBlocked) {
          const userVal = userInput[r][c].toUpperCase();
          if (userVal !== cell.correct) {
            isCorrect = false;
            break;
          }
        }
      }
    }

    if (isCorrect) {
      playSuccess();
      setGameWon(true);
      setGameOver(true);
      setIsModalOpen(true);
      const xp = getDifficultyXP();
      updateGameProgress("tts-mini", xp, true);
    } else {
      playError();
      setShowErrorAlert(true);
      setTimeout(() => setShowErrorAlert(false), 4000);
    }
  };

  const handleExit = () => {
    playClick();
    setPlaying(false);
    setSelectedMode(null);
    setSelectedDifficulty(null);
    setPuzzle(null);
  };

  // Find active clues for currently focused cell
  const getActiveClueText = () => {
    if (!focusedCell || !puzzle) return "Pilih salah satu kotak di dalam grid untuk menampilkan petunjuk...";
    
    const { r, c } = focusedCell;
    
    // Find clues corresponding to current selection
    const match = puzzle.clues.find(clue => {
      if (clue.direction !== selectedDirection) return false;
      
      const { r: startR, c: startC } = clue.startCell;
      if (selectedDirection === "across") {
        return r === startR && c >= startC && c < startC + clue.answerLength;
      } else {
        return c === startC && r >= startR && r < startR + clue.answerLength;
      }
    });

    if (match) {
      return `${match.number} ${match.direction.toUpperCase()}: ${match.clueText} (${match.answerLength} huruf)`;
    }
    
    return "Kotak terisolasi. Cari persimpangan terdekat.";
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 relative">
      <AnimatePresence>
        {showErrorAlert && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="fixed top-6 left-1/2 -translate-x-1/2 z-50 w-full max-w-md px-4"
          >
            <div className="bg-rose-500 text-white rounded-2xl p-4 shadow-[0_20px_40px_rgba(239,68,68,0.2)] border border-rose-400/30 flex items-center gap-3">
              <AlertCircle className="w-6 h-6 text-white shrink-0 animate-bounce" />
              <div className="text-left">
                <h4 className="text-xs font-black uppercase tracking-wider">Enkripsi Gagal</h4>
                <p className="text-xs opacity-90 font-medium">Beberapa sel karakter di dalam grid masih salah. Periksa kembali jawaban Anda!</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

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
                  <h2 className="text-3xl font-black text-slate-800 tracking-tight">TTS Mini</h2>
                  <span className="text-[10px] font-black bg-blue-50 text-blue-500 border border-blue-100 rounded-full px-3 py-1 uppercase tracking-widest">
                    Cognitive • Crossword Decryption
                  </span>
                </div>

                <div className="bg-slate-50 border border-slate-100 rounded-xl p-6 text-left space-y-4 max-w-md mx-auto">
                  <p className="text-sm text-slate-500 leading-relaxed">
                    Selesaikan teka-teki silang mini bertemakan glosarium teknologi dan sains komputasi. Klik pada kotak grid untuk mulai mengetik karakter jawaban Anda. Gunakan petunjuk di panel deskripsi!
                  </p>
                </div>

                <Button 
                  onClick={() => {
                    playClick();
                    setPlaying(true);
                  }} 
                  className="w-full max-w-sm h-14 bg-slate-900 text-white rounded-xl font-bold tracking-wide hover:bg-slate-800 shadow-[0_10px_25px_rgba(0,0,0,0.1)] hover:-translate-y-0.5 transition-all cursor-pointer"
                >
                  Mulai Dekripsi TTS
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
                gameName="TTS Mini"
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
                      <h2 className="text-lg font-black text-slate-800 tracking-tight">TTS Mini</h2>
                      <span className="text-[9px] font-bold text-[#00E5FF] tracking-widest uppercase">Tingkat Grid: {puzzle?.size}x{puzzle?.size} ({selectedDifficulty})</span>
                    </div>
                  </div>
                </div>

                {/* Main Split Interface: Grid left, Clues right */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center pt-2">
                  
                  {/* Left: Intersecting Crossword Grid Backdrop */}
                  <div className="flex flex-col items-center justify-center">
                    {puzzle && (
                      <div 
                        className="bg-slate-900 p-6 rounded-3xl border border-slate-800 shadow-2xl relative"
                        style={{
                          width: puzzle.size === 3 ? "240px" : puzzle.size === 4 ? "280px" : "320px",
                          height: puzzle.size === 3 ? "240px" : puzzle.size === 4 ? "280px" : "320px",
                        }}
                      >
                        <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.1)_50%)] bg-[size:100%_4px] pointer-events-none rounded-3xl" />
                        
                        <div 
                          className="grid gap-2.5 w-full h-full"
                          style={{
                            gridTemplateColumns: `repeat(${puzzle.size}, minmax(0, 1fr))`,
                            gridTemplateRows: `repeat(${puzzle.size}, minmax(0, 1fr))`
                          }}
                        >
                          {puzzle.grid.flatMap((row, r) => 
                            row.map((cell, c) => {
                              if (cell.isBlocked) {
                                return (
                                  <div 
                                    key={`${r}-${c}`} 
                                    className="bg-slate-950 rounded-xl border border-slate-900 shadow-inner relative overflow-hidden"
                                  >
                                    <div className="absolute inset-0 bg-[linear-gradient(45deg,rgba(0,229,255,0.02)_25%,transparent_25%,transparent_50%,rgba(0,229,255,0.02)_50%,rgba(0,229,255,0.02)_75%,transparent_75%,transparent)] bg-[size:8px_8px]" />
                                  </div>
                                );
                              }

                              const isFocused = focusedCell && focusedCell.r === r && focusedCell.c === c;
                              const activeClue = getActiveClue();
                              let isPartOfActiveWord = false;
                              if (activeClue) {
                                const { r: startR, c: startC } = activeClue.startCell;
                                if (activeClue.direction === "across") {
                                  isPartOfActiveWord = r === startR && c >= startC && c < startC + activeClue.answerLength;
                                } else {
                                  isPartOfActiveWord = c === startC && r >= startR && r < startR + activeClue.answerLength;
                                }
                              }

                              const val = userInput[r]?.[c] || "";
                              
                              // Find clue number to display in top-left
                              const clueStart = puzzle.clues.find(clue => clue.startCell.r === r && clue.startCell.c === c);

                              return (
                                <div
                                  key={`${r}-${c}`}
                                  onClick={() => handleCellClick(r, c, cell)}
                                  className={`rounded-xl border relative flex items-center justify-center font-mono font-black text-xl select-none transition-all cursor-pointer ${
                                    isFocused
                                      ? "bg-[#00E5FF]/10 text-[#00E5FF] border-[#00E5FF] shadow-[0_0_15px_rgba(0,229,255,0.15)] scale-102"
                                      : isPartOfActiveWord
                                      ? "bg-[#00E5FF]/5 text-slate-800 border-[#00E5FF]/45 shadow-sm"
                                      : "bg-white text-slate-800 border-slate-200 hover:border-[#00E5FF]/40 shadow-sm"
                                  }`}
                                >
                                  {clueStart && (
                                    <span className="absolute top-1 left-1.5 text-[8px] font-black text-slate-400 leading-none">
                                      {clueStart.number}
                                    </span>
                                  )}
                                  <AnimatePresence mode="wait">
                                    {val ? (
                                      <motion.span
                                        key={val}
                                        initial={{ scale: 0.5, opacity: 0 }}
                                        animate={{ scale: 1, opacity: 1 }}
                                        exit={{ scale: 0.5, opacity: 0 }}
                                        transition={{ type: "spring", stiffness: 220, damping: 12 }}
                                        className="select-none"
                                      >
                                        {val}
                                      </motion.span>
                                    ) : null}
                                  </AnimatePresence>
                                </div>
                              );
                            })
                          )}
                        </div>
                        {/* Hidden input to support mobile virtual keyboards */}
                        <input
                          ref={hiddenInputRef}
                          type="text"
                          className="absolute opacity-0 pointer-events-none w-1 h-1"
                          value=""
                          onChange={(e) => {
                            const key = e.target.value.slice(-1).toUpperCase();
                            if (/^[A-Z]$/.test(key) && focusedCell && !gameOver && !gameWon) {
                              playClick();
                              const { r, c } = focusedCell;
                              const nextInput = [...userInput.map(row => [...row])];
                              nextInput[r][c] = key;
                              setUserInput(nextInput);
                              moveCursor("forward");
                            }
                            e.target.value = ""; // Clear input immediately
                          }}
                        />
                      </div>
                    )}
                  </div>

                  {/* Right: Futuristic interactive clues board */}
                  <div className="space-y-6">
                    {/* Selected Clue Indicator */}
                    <div className="bg-[#00E5FF]/5 border border-[#00E5FF]/20 rounded-2xl p-5 shadow-sm space-y-2.5">
                      <div className="flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-[#00E5FF]" />
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">PETUNJUK AKTIF:</span>
                      </div>
                      <p className="text-sm font-black text-slate-700 leading-relaxed">
                        {getActiveClueText()}
                      </p>
                    </div>

                    {/* All clues panel list */}
                    <div className="bg-slate-50 border border-slate-100 rounded-2xl p-5 space-y-4 max-h-[180px] overflow-y-auto shadow-inner scrollbar-thin">
                      <div className="grid grid-cols-1 gap-4 text-xs">
                        <div className="space-y-2">
                          <h4 className="font-black text-[#00E5FF] tracking-wider uppercase border-b border-slate-150 pb-1">Mendatar (Across)</h4>
                          <ul className="space-y-1.5 text-slate-500 font-medium">
                            {puzzle?.clues.filter(c => c.direction === "across").map(clue => (
                              <li 
                                key={`ac-${clue.number}`}
                                onClick={() => {
                                  playClick();
                                  setFocusedCell(clue.startCell);
                                  setSelectedDirection("across");
                                }}
                                className="hover:text-slate-800 cursor-pointer transition-colors"
                              >
                                <strong>{clue.number}.</strong> {clue.clueText} ({clue.answerLength} huruf)
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div className="space-y-2 pt-2">
                          <h4 className="font-black text-[#00E5FF] tracking-wider uppercase border-b border-slate-150 pb-1">Menurun (Down)</h4>
                          <ul className="space-y-1.5 text-slate-500 font-medium">
                            {puzzle?.clues.filter(c => c.direction === "down").map(clue => (
                              <li 
                                key={`dn-${clue.number}`}
                                onClick={() => {
                                  playClick();
                                  setFocusedCell(clue.startCell);
                                  setSelectedDirection("down");
                                }}
                                className="hover:text-slate-800 cursor-pointer transition-colors"
                              >
                                <strong>{clue.number}.</strong> {clue.clueText} ({clue.answerLength} huruf)
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Verify / Action Grid controls */}
                <div className="flex justify-center pt-6 border-t border-slate-100 max-w-sm mx-auto">
                  <Button 
                    onClick={handleVerifyGrid}
                    className="w-full h-13 bg-slate-900 text-white rounded-xl font-bold tracking-wide hover:bg-slate-800 shadow-[0_10px_25px_rgba(0,0,0,0.1)] cursor-pointer flex items-center justify-center gap-2"
                  >
                    <ShieldCheck className="w-5 h-5 text-[#00E5FF]" /> Verifikasi Enkripsi Grid
                  </Button>
                </div>

                <div className="text-center text-[10px] text-slate-400 italic">
                  Tip: Klik sel lalu ketik langsung dari keyboard Anda. Gunakan Backspace untuk menghapus huruf.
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
        title="Enkripsi TTS Selesai!"
        subtitle="Crossword Decryption Report"
      >
        <div className="text-center space-y-6 py-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-slate-50 border flex items-center justify-center shadow-inner">
            <ShieldCheck className="w-8 h-8 text-[#00E5FF] animate-bounce" />
          </div>

          <div className="space-y-2">
            <h3 className="text-2xl font-black text-slate-800">
              CROSSWORD_DECRYPT_OK
            </h3>
            <p className="text-sm text-slate-500 max-w-sm mx-auto leading-relaxed">
              Selamat! Anda berhasil mendepak teka-teki silang mini glosarium teknologi tingkat {selectedDifficulty} dengan akurasi 100%!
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
