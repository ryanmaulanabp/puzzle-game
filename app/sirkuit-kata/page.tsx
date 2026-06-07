"use client";

import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ModeSelection } from "@/components/shared/ModeSelection";
import { Cpu, RotateCcw, ArrowLeft, ShieldCheck, Trophy, Sparkles, AlertCircle, CircleDot } from "lucide-react";
import { playClick, playReveal, playSuccess, playError } from "@/lib/sound";
import { useStore } from "@/store/useStore";
import { SpaceModal } from "@/components/shared/SpaceModal";

type WordTarget = {
  word: string;
  found: boolean;
};

type PuzzleConfig = {
  letters: string[];
  targets: WordTarget[];
};

const PUZZLE_BANK: Record<"easy" | "medium" | "hard", PuzzleConfig[]> = {
  easy: [
    {
      letters: ["K", "A", "T", "A"],
      targets: [
        { word: "KATA", found: false },
        { word: "AKTA", found: false },
        { word: "ATAS", found: false }
      ]
    },
    {
      letters: ["D", "A", "T", "A"],
      targets: [
        { word: "DATA", found: false },
        { word: "ADAT", found: false },
        { word: "ATAP", found: false }
      ]
    }
  ],
  medium: [
    {
      letters: ["K", "O", "D", "E", "R"],
      targets: [
        { word: "KODE", found: false },
        { word: "DEKOR", found: false },
        { word: "EKOR", found: false },
        { word: "REK", found: false },
        { word: "KODER", found: false }
      ]
    },
    {
      letters: ["B", "A", "Y", "A", "R"],
      targets: [
        { word: "BAYAR", found: false },
        { word: "BARA", found: false },
        { word: "RAYA", found: false },
        { word: "BAR", found: false },
        { word: "ARAH", found: false }
      ]
    }
  ],
  hard: [
    {
      letters: ["S", "I", "N", "Y", "A", "L"],
      targets: [
        { word: "SINYAL", found: false },
        { word: "ASIL", found: false },
        { word: "LAIN", found: false },
        { word: "ASIN", found: false },
        { word: "SILA", found: false },
        { word: "NILA", found: false },
        { word: "LIAS", found: false }
      ]
    },
    {
      letters: ["S", "E", "N", "S", "O", "R"],
      targets: [
        { word: "SENSOR", found: false },
        { word: "SORE", found: false },
        { word: "EROS", found: false },
        { word: "SEON", found: false },
        { word: "SERO", found: false },
        { word: "ROSE", found: false },
        { word: "SNOB", found: false }
      ]
    }
  ]
};

export default function SirkuitKataPage() {
  const updateGameProgress = useStore((state) => state.updateGameProgress);

  const [playing, setPlaying] = useState(false);
  const [selectedMode, setSelectedMode] = useState<"daily" | "random" | null>(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState<"easy" | "medium" | "hard" | null>(null);

  const [letters, setLetters] = useState<string[]>([]);
  const [targets, setTargets] = useState<WordTarget[]>([]);
  const [currentWord, setCurrentWord] = useState<string>("");
  const [selectedIndex, setSelectedIndex] = useState<number[]>([]);
  const [message, setMessage] = useState<string>("");
  const [messageType, setMessageType] = useState<"success" | "error" | "info">("info");

  const [gameOver, setGameOver] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Advanced dragging and gesture mechanics
  const isDraggingRef = useRef(false);
  const selectedIndexRef = useRef<number[]>([]);
  const lettersRef = useRef<string[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  
  const [isDraggingState, setIsDraggingState] = useState(false);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null);
  const [connectionError, setConnectionError] = useState(false);

  useEffect(() => {
    lettersRef.current = letters;
  }, [letters]);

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
    setCurrentWord("");
    setSelectedIndex([]);
    selectedIndexRef.current = [];
    setMessage("");

    const bank = PUZZLE_BANK[diff];
    const puzzle = bank[Math.floor(Math.random() * bank.length)];
    
    // Deep clone targets
    setLetters(puzzle.letters);
    setTargets(puzzle.targets.map(t => ({ ...t, found: false })));
  };

  const handleDragOverLetter = (idx: number) => {
    const lettersList = lettersRef.current;
    if (!lettersList || lettersList.length === 0) return;

    // If already selected
    if (selectedIndexRef.current.includes(idx)) {
      // If it's the second-to-last, allow backward dragging undo
      const len = selectedIndexRef.current.length;
      if (len > 1 && selectedIndexRef.current[len - 2] === idx) {
        playClick();
        const nextSelected = selectedIndexRef.current.slice(0, -1);
        selectedIndexRef.current = nextSelected;
        setSelectedIndex(nextSelected);
        setCurrentWord(nextSelected.map(i => lettersList[i]).join(""));
      }
      return;
    }

    // Add to path
    playClick();
    const nextSelected = [...selectedIndexRef.current, idx];
    selectedIndexRef.current = nextSelected;
    setSelectedIndex(nextSelected);
    setCurrentWord(nextSelected.map(i => lettersList[i]).join(""));
  };

  const startConnection = (idx: number) => {
    playClick();
    isDraggingRef.current = true;
    setIsDraggingState(true);
    const nextSelected = [idx];
    selectedIndexRef.current = nextSelected;
    setSelectedIndex(nextSelected);
    setCurrentWord(lettersRef.current[idx]);
  };

  const submitWord = (word: string) => {
    if (word.length <= 1) {
      setCurrentWord("");
      setSelectedIndex([]);
      selectedIndexRef.current = [];
      return;
    }

    // Check if matches any target
    const targetIdx = targets.findIndex(t => t.word === word);
    
    if (targetIdx !== -1) {
      if (targets[targetIdx].found) {
        playError();
        setMessage(`KATA "${word}" SUDAH DITEMUKAN!`);
        setMessageType("info");
      } else {
        playSuccess();
        const nextTargets = [...targets];
        nextTargets[targetIdx].found = true;
        setTargets(nextTargets);
        setMessage(`DEKRIPSI SUKSES: "${word}"!`);
        setMessageType("success");

        // Check if all found
        if (nextTargets.every(t => t.found)) {
          setTimeout(() => {
            setGameOver(true);
            setIsModalOpen(true);
            const xp = getDifficultyXP();
            updateGameProgress("sirkuit-kata", xp, true);
          }, 800);
        }
      }
    } else {
      playError();
      setMessage(`KATA "${word}" TIDAK ADA DALAM DATA!`);
      setMessageType("error");
      setConnectionError(true);
      setTimeout(() => {
        setConnectionError(false);
      }, 500);
    }

    // Auto clear input
    setCurrentWord("");
    setSelectedIndex([]);
    selectedIndexRef.current = [];
  };

  const endConnection = () => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    setIsDraggingState(false);
    setCursorPos(null);

    const word = selectedIndexRef.current.map(i => lettersRef.current[i]).join("");
    submitWord(word);
  };

  useEffect(() => {
    const handleGlobalMouseUp = () => {
      if (isDraggingRef.current) {
        endConnection();
      }
    };
    window.addEventListener("mouseup", handleGlobalMouseUp);
    window.addEventListener("touchend", handleGlobalMouseUp);
    return () => {
      window.removeEventListener("mouseup", handleGlobalMouseUp);
      window.removeEventListener("touchend", handleGlobalMouseUp);
    };
  }, []);

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDraggingRef.current) return;
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      setCursorPos({ x, y });
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDraggingRef.current) return;
    const touch = e.touches[0];
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const x = touch.clientX - rect.left;
      const y = touch.clientY - rect.top;
      setCursorPos({ x, y });
    }

    // Get element under touch coordinate
    const element = document.elementFromPoint(touch.clientX, touch.clientY);
    if (!element) return;
    const button = element.closest("[data-letter-index]");
    if (button) {
      const idx = parseInt(button.getAttribute("data-letter-index") || "", 10);
      if (!isNaN(idx)) {
        handleDragOverLetter(idx);
      }
    }
  };

  const handleClear = () => {
    playClick();
    setCurrentWord("");
    setSelectedIndex([]);
    selectedIndexRef.current = [];
    setMessage("");
  };

  const handleExit = () => {
    playClick();
    setPlaying(false);
    setSelectedMode(null);
    setSelectedDifficulty(null);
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
                    <CircleDot className="w-8 h-8 text-[#00E5FF] animate-pulse" />
                  </div>
                  <h2 className="text-3xl font-black text-slate-800 tracking-tight">Sirkuit Kata</h2>
                  <span className="text-[10px] font-black bg-blue-50 text-blue-500 border border-blue-100 rounded-full px-3 py-1 uppercase tracking-widest">
                    Linguistic • Node Connection
                  </span>
                </div>

                <div className="bg-slate-50 border border-slate-100 rounded-xl p-6 text-left space-y-4 max-w-md mx-auto">
                  <p className="text-sm text-slate-500 leading-relaxed">
                    Hubungkan simpul huruf pada sirkuit melingkar untuk memecahkan sandi data tersembunyi. Temukan seluruh kombinasi kata teknologi untuk mendekripsi mainframe!
                  </p>
                </div>

                <Button 
                  onClick={() => {
                    playClick();
                    setPlaying(true);
                  }} 
                  className="w-full max-w-sm h-14 bg-slate-900 text-white rounded-xl font-bold tracking-wide hover:bg-slate-800 shadow-[0_10px_25px_rgba(0,0,0,0.1)] hover:-translate-y-0.5 transition-all cursor-pointer"
                >
                  Mulai Kalibrasi Sirkuit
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
                gameName="Sirkuit Kata"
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
                      <h2 className="text-lg font-black text-slate-800 tracking-tight">Sirkuit Kata</h2>
                      <span className="text-[9px] font-bold text-[#00E5FF] tracking-widest uppercase">Target: {targets.filter(t => t.found).length}/{targets.length} Kata ({selectedDifficulty})</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center py-4">
                  {/* Left Column: Word Blanks list */}
                  <div className="space-y-4">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Daftar Kata Terdekripsi:</span>
                    <div className="space-y-2">
                      {targets.map((t, idx) => (
                        <div 
                          key={idx} 
                          className={`h-12 px-4 rounded-xl border flex items-center justify-between font-mono font-bold text-sm tracking-wider transition-all duration-300 ${
                            t.found 
                              ? "bg-emerald-500/5 border-emerald-300/40 text-emerald-600 shadow-sm" 
                              : "bg-slate-50/60 border-slate-200/60 text-slate-400"
                          }`}
                        >
                          <span>{t.found ? t.word : t.word.replace(/./g, "_ ")}</span>
                          <span className="text-[9px] font-bold uppercase">
                            {t.found ? "RESOLVED ✓" : "ENCRYPTED •"}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Right Column: Node Connection Dial */}
                  <div className="flex flex-col items-center justify-center space-y-6">
                    {/* Active Input Workspace */}
                    <div className="w-full max-w-[240px] text-center min-h-[40px] flex items-center justify-center border-b border-[#00E5FF]/20 py-2">
                      <span className={`text-2xl font-black tracking-widest font-mono transition-colors duration-200 ${connectionError ? "text-rose-600 animate-shake" : "text-slate-800"}`}>
                        {currentWord || "DRAG HURUF..."}
                      </span>
                    </div>

                    {/* Circular Letters Panel */}
                    <div 
                      ref={containerRef}
                      onMouseMove={handleMouseMove}
                      onTouchMove={handleTouchMove}
                      className="relative w-48 h-48 rounded-full border border-slate-200/60 bg-white/40 backdrop-blur-md flex items-center justify-center shadow-inner select-none touch-none"
                    >
                      {/* Laser pointer lines connecting active nodes */}
                      <svg className="absolute inset-0 w-full h-full pointer-events-none">
                        {selectedIndex.map((sIdx, idx) => {
                          if (idx === 0) return null;
                          const prevIdx = selectedIndex[idx - 1];
                          const total = letters.length;
                          const angle1 = (prevIdx * 360) / total - 90;
                          const angle2 = (sIdx * 360) / total - 90;
                          const rad1 = (angle1 * Math.PI) / 180;
                          const rad2 = (angle2 * Math.PI) / 180;
                          const radius = 64; // Distance from center
                          const cx = 96; // center x (48px = 12rem / 2)
                          const cy = 96; // center y
                          const x1 = cx + radius * Math.cos(rad1);
                          const y1 = cy + radius * Math.sin(rad1);
                          const x2 = cx + radius * Math.cos(rad2);
                          const y2 = cy + radius * Math.sin(rad2);

                          return (
                            <line 
                              key={idx} 
                              x1={x1} 
                              y1={y1} 
                              x2={x2} 
                              y2={y2} 
                              stroke={connectionError ? "#FF3B30" : "#00E5FF"} 
                              strokeWidth="3.5" 
                              strokeLinecap="round"
                              className="animate-pulse"
                              opacity="0.8"
                            />
                          );
                        })}

                        {/* Dynamic line to cursor */}
                        {isDraggingState && cursorPos && selectedIndex.length > 0 && (() => {
                          const lastIdx = selectedIndex[selectedIndex.length - 1];
                          const total = letters.length;
                          const angle = (lastIdx * 360) / total - 90;
                          const rad = (angle * Math.PI) / 180;
                          const radius = 64; // Distance from center
                          const cx = 96; // center x
                          const cy = 96; // center y
                          const x1 = cx + radius * Math.cos(rad);
                          const y1 = cy + radius * Math.sin(rad);

                          return (
                            <line 
                              x1={x1} 
                              y1={y1} 
                              x2={cursorPos.x} 
                              y2={cursorPos.y} 
                              stroke={connectionError ? "#FF3B30" : "#00E5FF"} 
                              strokeWidth="3.5" 
                              strokeLinecap="round"
                              opacity="0.6"
                            />
                          );
                        })()}
                      </svg>

                      {/* Letter Buttons around ring */}
                      {letters.map((letter, idx) => {
                        const total = letters.length;
                        const angle = (idx * 360) / total - 90; // Align starting top
                        const rad = (angle * Math.PI) / 180;
                        const radius = 64; // px
                        const x = radius * Math.cos(rad);
                        const y = radius * Math.sin(rad);

                        const isSelected = selectedIndex.includes(idx);
                        
                        return (
                          <motion.button
                            key={idx}
                            data-letter-index={idx}
                            whileHover={{ scale: 1.15 }}
                            whileTap={{ scale: 0.95 }}
                            onMouseDown={() => startConnection(idx)}
                            onMouseEnter={() => {
                              if (isDraggingState) {
                                handleDragOverLetter(idx);
                              }
                            }}
                            onTouchStart={() => startConnection(idx)}
                            className={`absolute w-11 h-11 rounded-full font-mono font-black text-base flex items-center justify-center select-none cursor-pointer shadow-sm transition-colors duration-200 ${
                              isSelected 
                                ? "bg-[#00E5FF] text-white border-none shadow-[0_0_12px_rgba(0,229,255,0.4)]" 
                                : "bg-white text-slate-700 border border-slate-200/80 hover:border-blue-400"
                            }`}
                            style={{
                              left: `calc(50% + ${x}px - 22px)`,
                              top: `calc(50% + ${y}px - 22px)`
                            }}
                          >
                            {letter}
                          </motion.button>
                        );
                      })}
                    </div>

                    {/* Verification & Clear Action Grid */}
                    <div className="flex gap-3 w-full max-w-[240px]">
                      <Button 
                        variant="outline"
                        onClick={handleClear}
                        className="flex-1 h-11 rounded-xl font-bold cursor-pointer"
                      >
                        Batal
                      </Button>
                      <Button 
                        onClick={() => submitWord(currentWord)}
                        disabled={currentWord.length === 0}
                        className="flex-1 h-11 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold cursor-pointer"
                      >
                        Submit
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Message display panel */}
                {message && (
                  <div className={`p-4 rounded-xl border text-center font-mono font-bold text-xs ${
                    messageType === "success" 
                      ? "bg-emerald-500/5 border-emerald-500/20 text-emerald-600" 
                      : messageType === "error" 
                      ? "bg-rose-500/5 border-rose-500/20 text-rose-600" 
                      : "bg-blue-50/60 border-blue-200/50 text-blue-600"
                  }`}>
                    {message}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Completion SpaceModal */}
      <SpaceModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Sirkuit Kata Terdekripsi!"
        subtitle="Decoder Circuit Calibration Report"
      >
        <div className="text-center space-y-6 py-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-slate-50 border flex items-center justify-center shadow-inner">
            <ShieldCheck className="w-8 h-8 text-[#00E5FF] animate-bounce" />
          </div>

          <div className="space-y-2">
            <h3 className="text-2xl font-black text-slate-800">
              CIRCUIT_DECRYPTION_SUCCESS
            </h3>
            <p className="text-sm text-slate-500 max-w-sm mx-auto leading-relaxed">
              Hebat! Anda berhasil menghubungkan seluruh simpul huruf sirkuit dan menemukan {targets.length} kombinasi kata tersembunyi tingkat {selectedDifficulty}!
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
