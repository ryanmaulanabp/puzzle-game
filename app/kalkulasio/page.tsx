"use client";

import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ModeSelection } from "@/components/shared/ModeSelection";
import { Cpu, RotateCcw, ArrowLeft, ShieldCheck, Trophy, Calculator, Plus, Minus, X, Percent, Delete, HelpCircle, AlertCircle } from "lucide-react";
import { playClick, playReveal, playSuccess, playError } from "@/lib/sound";
import { useStore } from "@/store/useStore";
import { SpaceModal } from "@/components/shared/SpaceModal";

type Puzzle = {
  numbers: number[];
  target: number;
  solutionFormula: string;
};

// Safe and basic expression evaluator
// Supports +, -, *, / with standard precedence, no brackets (keeps UI clean and simple)
const evaluateExpression = (tokens: string[]): number | null => {
  if (tokens.length === 0) return null;
  
  // Check if expression is syntactically valid (alternating number and operator)
  // Must start and end with a number
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    const isOperator = ["+", "-", "*", "/"].includes(token);
    if (i % 2 === 0) {
      if (isOperator) return null; // Expected a number
    } else {
      if (!isOperator) return null; // Expected an operator
    }
  }
  
  if (tokens.length % 2 === 0) return null; // Ends with operator

  try {
    // 1. Process Multiplication and Division
    const output: (string | number)[] = [];
    let i = 0;
    while (i < tokens.length) {
      const token = tokens[i];
      if (token === "*" || token === "/") {
        const prev = output.pop() as number;
        const next = parseFloat(tokens[i + 1]);
        if (token === "*") {
          output.push(prev * next);
        } else {
          if (next === 0) return null; // Division by zero
          output.push(prev / next);
        }
        i += 2;
      } else {
        output.push(["+", "-", "*", "/"].includes(token) ? token : parseFloat(token));
        i++;
      }
    }

    // 2. Process Addition and Subtraction
    let result = output[0] as number;
    let j = 1;
    while (j < output.length) {
      const op = output[j] as string;
      const val = output[j + 1] as number;
      if (op === "+") {
        result += val;
      } else if (op === "-") {
        result -= val;
      }
      j += 2;
    }

    return Number.isInteger(result) ? result : parseFloat(result.toFixed(2));
  } catch (err) {
    return null;
  }
};

// Simple solver to ensure a generated puzzle actually has a solution
const hasSolution = (numbers: number[], target: number, maxNumbers: number): boolean => {
  // To avoid heavy computation on client side, we generate puzzles
  // by starting from a formula and working backwards, ensuring a solution always exists.
  return true;
};

// Generator for arithmetic puzzles
const generatePuzzle = (diff: "easy" | "medium" | "hard"): Puzzle => {
  let loops = 0;
  while (loops < 500) {
    loops++;
    const count = diff === "easy" ? 3 : diff === "medium" ? 4 : 5;
    
    // Choose numbers
    const numbers: number[] = [];
    const minVal = diff === "easy" ? 2 : diff === "medium" ? 3 : 4;
    const maxVal = diff === "easy" ? 12 : diff === "medium" ? 15 : 24;
    
    for (let i = 0; i < count; i++) {
      numbers.push(Math.floor(Math.random() * (maxVal - minVal + 1)) + minVal);
    }

    // Pick operators
    const ops = diff === "easy" ? ["+", "-"] : diff === "medium" ? ["+", "-", "*"] : ["+", "-", "*", "/"];
    
    // Build a random expression using all numbers in order
    // (We shuffle the presentation numbers, but this proves a formula exists!)
    const formulaTokens: string[] = [numbers[0].toString()];
    for (let i = 1; i < count; i++) {
      const op = ops[Math.floor(Math.random() * ops.length)];
      formulaTokens.push(op);
      formulaTokens.push(numbers[i].toString());
    }

    // Evaluate
    const val = evaluateExpression(formulaTokens);
    if (val !== null && Number.isInteger(val) && val > 0) {
      // Validate boundaries
      if (diff === "easy" && val <= 30) {
        return { numbers: [...numbers].sort(() => Math.random() - 0.5), target: val, solutionFormula: formulaTokens.join(" ") };
      }
      if (diff === "medium" && val > 10 && val <= 100) {
        return { numbers: [...numbers].sort(() => Math.random() - 0.5), target: val, solutionFormula: formulaTokens.join(" ") };
      }
      if (diff === "hard" && val > 30 && val <= 250) {
        return { numbers: [...numbers].sort(() => Math.random() - 0.5), target: val, solutionFormula: formulaTokens.join(" ") };
      }
    }
  }

  // Fallback puzzles if loop fails
  if (diff === "easy") return { numbers: [4, 9, 2], target: 11, solutionFormula: "9 + 4 - 2" };
  if (diff === "medium") return { numbers: [5, 3, 8, 2], target: 38, solutionFormula: "5 * 8 - 3 + 2" };
  return { numbers: [12, 3, 5, 2, 4], target: 44, solutionFormula: "12 * 3 + 5 * 2 - 2" }; // arbitrary fallback
};

export default function KalkulasioPage() {
  const updateGameProgress = useStore((state) => state.updateGameProgress);

  const [playing, setPlaying] = useState(false);
  const [selectedMode, setSelectedMode] = useState<"daily" | "random" | null>(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState<"easy" | "medium" | "hard" | null>(null);

  const [score, setScore] = useState(0);
  const [currentLevel, setCurrentLevel] = useState(1);
  const [targetLevel, setTargetLevel] = useState(3); // Solve 3 puzzles to win
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  
  // Workspace Formula Builder
  const [workspace, setWorkspace] = useState<string[]>([]);
  // Store indexes of numbers used from the puzzle.numbers list
  const [usedNumberIndexes, setUsedNumberIndexes] = useState<number[]>([]);

  const [gameOver, setGameOver] = useState(false);
  const [gameWon, setGameWon] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const initGame = (mode: "daily" | "random", diff: "easy" | "medium" | "hard") => {
    playReveal();
    setScore(0);
    setCurrentLevel(1);
    setGameOver(false);
    setGameWon(false);
    setIsModalOpen(false);
    setPlaying(true);
    setTargetLevel(diff === "easy" ? 3 : diff === "medium" ? 4 : 5);

    const firstPuzzle = generatePuzzle(diff);
    setPuzzle(firstPuzzle);
    setWorkspace([]);
    setUsedNumberIndexes([]);
  };

  const loadNextPuzzle = () => {
    playReveal();
    const nextPuzzle = generatePuzzle(selectedDifficulty!);
    setPuzzle(nextPuzzle);
    setWorkspace([]);
    setUsedNumberIndexes([]);
  };

  const getDifficultyXP = () => {
    if (selectedDifficulty === "hard") return 150;
    if (selectedDifficulty === "medium") return 100;
    return 50;
  };

  const handleNumberClick = (num: number, originalIndex: number) => {
    if (usedNumberIndexes.includes(originalIndex)) return;
    
    // Can only place number after operator or in empty workspace
    if (workspace.length > 0 && !["+", "-", "*", "/"].includes(workspace[workspace.length - 1])) {
      playError();
      return;
    }

    playClick();
    setWorkspace([...workspace, num.toString()]);
    setUsedNumberIndexes([...usedNumberIndexes, originalIndex]);
  };

  const handleOperatorClick = (op: string) => {
    // Can only place operator after number card
    if (workspace.length === 0 || ["+", "-", "*", "/"].includes(workspace[workspace.length - 1])) {
      playError();
      return;
    }

    playClick();
    setWorkspace([...workspace, op]);
  };

  const handleUndo = () => {
    if (workspace.length === 0) return;
    playClick();
    
    const lastToken = workspace[workspace.length - 1];
    const isNum = !["+", "-", "*", "/"].includes(lastToken);

    if (isNum) {
      // Find the number in puzzle.numbers and remove from used index
      const val = parseInt(lastToken);
      // Find index in puzzle.numbers that is in usedNumberIndexes
      const targetIdx = usedNumberIndexes.find(idx => puzzle?.numbers[idx] === val);
      if (targetIdx !== undefined) {
        setUsedNumberIndexes(usedNumberIndexes.filter(idx => idx !== targetIdx));
      }
    }

    setWorkspace(workspace.slice(0, -1));
  };

  const handleReset = () => {
    playClick();
    setWorkspace([]);
    setUsedNumberIndexes([]);
  };

  const handleSubmit = () => {
    if (!puzzle) return;
    
    // Evaluate workspace
    const val = evaluateExpression(workspace);

    // Rule: Must use ALL numbers in the puzzle
    if (usedNumberIndexes.length < puzzle.numbers.length) {
      playError();
      alert("Operasi Gagal: Semua kartu angka harus digunakan!");
      return;
    }

    if (val === puzzle.target) {
      playSuccess();
      const points = 100 * currentLevel;
      setScore(prev => prev + points);

      if (currentLevel >= targetLevel) {
        // Complete game
        setGameWon(true);
        setGameOver(true);
        setIsModalOpen(true);
        const xp = getDifficultyXP();
        updateGameProgress("kalkulasio", xp, true);
      } else {
        setCurrentLevel(prev => prev + 1);
        // Load next level puzzle
        setTimeout(() => {
          loadNextPuzzle();
        }, 100);
      }
    } else {
      playError();
      // Flash error animation or reset
      alert(`Hasil evaluasi (${val ?? "tidak valid"}) tidak cocok dengan target ${puzzle.target}!`);
      setWorkspace([]);
      setUsedNumberIndexes([]);
    }
  };

  const handleExit = () => {
    playClick();
    setPlaying(false);
    setSelectedMode(null);
    setSelectedDifficulty(null);
    setPuzzle(null);
  };

  // Evaluate dynamic formula for live view
  const currentResult = evaluateExpression(workspace);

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
                    <Calculator className="w-8 h-8 text-[#00E5FF] animate-pulse" />
                  </div>
                  <h2 className="text-3xl font-black text-slate-800 tracking-tight">Kalkulasio</h2>
                  <span className="text-[10px] font-black bg-blue-50 text-blue-500 border border-blue-100 rounded-full px-3 py-1 uppercase tracking-widest">
                    Logic • Arithmetic Sequencer
                  </span>
                </div>

                <div className="bg-slate-50 border border-slate-100 rounded-xl p-6 text-left space-y-4 max-w-md mx-auto">
                  <p className="text-sm text-slate-500 leading-relaxed">
                    Susun angka-angka terapung dan operator aritmatika menjadi persamaan logis yang menghasilkan target nilai yang ditentukan! <strong>Semua kartu angka wajib digunakan.</strong> Prioritas perkalian/pembagian berlaku otomatis.
                  </p>
                </div>

                <Button 
                  onClick={() => {
                    playClick();
                    setPlaying(true);
                  }} 
                  className="w-full max-w-sm h-14 bg-slate-900 text-white rounded-xl font-bold tracking-wide hover:bg-slate-800 shadow-[0_10px_25px_rgba(0,0,0,0.1)] hover:-translate-y-0.5 transition-all cursor-pointer"
                >
                  Mulai Kalibrasi Aritmatika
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
                gameName="Kalkulasio"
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
                      <h2 className="text-lg font-black text-slate-800 tracking-tight">Kalkulasio</h2>
                      <span className="text-[9px] font-bold text-[#00E5FF] tracking-widest uppercase">Tingkat: {currentLevel}/{targetLevel} ({selectedDifficulty})</span>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <div className="px-3 py-1.5 bg-slate-50 border border-slate-200/60 rounded-xl text-center shadow-inner">
                      <div className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Score</div>
                      <div className="text-sm font-black text-slate-700">{score}</div>
                    </div>
                  </div>
                </div>

                {/* Target & Equation Arena */}
                <div className="flex flex-col items-center justify-center py-6 space-y-6">
                  {/* Target Node */}
                  <div className="text-center space-y-1">
                    <span className="text-[10px] font-black tracking-widest text-[#00E5FF] uppercase">TARGET VALUE</span>
                    <div className="w-24 h-24 rounded-3xl bg-slate-900 border border-slate-800 flex items-center justify-center shadow-2xl relative">
                      <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.1)_50%)] bg-[size:100%_4px] pointer-events-none rounded-3xl" />
                      <span className="text-3xl font-black text-white font-mono tracking-tight">{puzzle?.target}</span>
                    </div>
                  </div>

                  {/* Active Workspace Formula Builder */}
                  <div className="w-full max-w-md bg-slate-50 border border-slate-100 rounded-2xl p-5 shadow-inner space-y-3 min-h-[80px]">
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {workspace.length === 0 ? (
                        <span className="text-xs text-slate-400 italic">Klik kartu angka dan operator di bawah...</span>
                      ) : (
                        workspace.map((token, idx) => {
                          const isOperator = ["+", "-", "*", "/"].includes(token);
                          return (
                            <motion.span
                              key={idx}
                              layoutId={`token-${idx}`}
                              className={`px-3 py-1.5 rounded-xl border font-mono font-black text-sm select-none ${
                                isOperator
                                  ? "bg-slate-900 text-[#00E5FF] border-slate-950"
                                  : "bg-white text-slate-800 border-slate-200 shadow-sm"
                              }`}
                            >
                              {token === "*" ? "×" : token === "/" ? "÷" : token}
                            </motion.span>
                          );
                        })
                      )}
                    </div>
                    
                    {/* Live Evaluation Indicator */}
                    {workspace.length > 0 && (
                      <div className="text-center text-xs">
                        <span className="text-slate-400 font-medium">Hasil saat ini: </span>
                        <span className={`font-black ${currentResult === puzzle?.target ? "text-emerald-500 animate-pulse" : "text-slate-700"}`}>
                          {currentResult !== null ? currentResult : "?"}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Grid of floating Number Cards and Operators */}
                <div className="space-y-6 max-w-md mx-auto pt-4 border-t border-slate-100">
                  {/* Number Cards Deck */}
                  <div className="space-y-2">
                    <div className="text-[10px] font-black text-slate-400 tracking-wider uppercase text-center">Papan Kartu Angka</div>
                    <div className="flex items-center justify-center gap-3 flex-wrap">
                      {puzzle?.numbers.map((num, idx) => {
                        const used = usedNumberIndexes.includes(idx);
                        return (
                          <motion.button
                            key={idx}
                            whileHover={{ scale: used ? 1 : 1.05 }}
                            whileTap={{ scale: used ? 1 : 0.95 }}
                            onClick={() => handleNumberClick(num, idx)}
                            disabled={used}
                            className={`w-14 h-14 rounded-2xl border text-xl font-bold select-none transition-all flex items-center justify-center cursor-pointer ${
                              used
                                ? "bg-slate-100 text-slate-300 border-slate-200/50 shadow-inner scale-95 opacity-55 cursor-not-allowed"
                                : "bg-white text-slate-800 hover:bg-slate-50 border-slate-200 shadow-md hover:shadow-lg"
                            }`}
                          >
                            {num}
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Operator Buttons Deck */}
                  <div className="space-y-2">
                    <div className="text-[10px] font-black text-slate-400 tracking-wider uppercase text-center">Operator Aritmatika</div>
                    <div className="flex items-center justify-center gap-3">
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => handleOperatorClick("+")}
                        className="w-12 h-12 rounded-xl bg-slate-900 border-slate-950 text-white hover:bg-slate-800 hover:text-white cursor-pointer"
                      >
                        <Plus className="w-5 h-5 text-[#00E5FF]" />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => handleOperatorClick("-")}
                        className="w-12 h-12 rounded-xl bg-slate-900 border-slate-950 text-white hover:bg-slate-800 hover:text-white cursor-pointer"
                      >
                        <Minus className="w-5 h-5 text-[#00E5FF]" />
                      </Button>
                      {selectedDifficulty !== "easy" && (
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => handleOperatorClick("*")}
                          className="w-12 h-12 rounded-xl bg-slate-900 border-slate-950 text-white hover:bg-slate-800 hover:text-white cursor-pointer"
                        >
                          <X className="w-4 h-4 text-[#00E5FF]" />
                        </Button>
                      )}
                      {selectedDifficulty === "hard" && (
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => handleOperatorClick("/")}
                          className="w-12 h-12 rounded-xl bg-slate-900 border-slate-950 text-white hover:bg-slate-800 hover:text-white cursor-pointer"
                        >
                          <span className="text-lg font-black text-[#00E5FF] font-mono">÷</span>
                        </Button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Workspace Action Buttons */}
                <div className="flex items-center justify-center gap-3 pt-6 border-t border-slate-100 max-w-sm mx-auto">
                  <Button 
                    variant="outline" 
                    onClick={handleReset} 
                    className="flex-1 h-12 rounded-xl flex items-center justify-center gap-2 border-slate-200 text-slate-600 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" /> Reset
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={handleUndo}
                    className="flex-1 h-12 rounded-xl flex items-center justify-center gap-2 border-slate-200 text-slate-600 cursor-pointer"
                  >
                    <Delete className="w-4 h-4" /> Hapus
                  </Button>
                  <Button 
                    onClick={handleSubmit}
                    disabled={workspace.length === 0 || currentResult !== puzzle?.target || usedNumberIndexes.length < (puzzle?.numbers.length || 0)}
                    className="flex-1 h-12 bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-40 disabled:hover:bg-slate-900 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" /> Verifikasi
                  </Button>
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
        title={gameWon ? "Enkripsi Aritmatika Sukses!" : "Kalibrasi Gagal"}
        subtitle="Arithmetic Decryption Report"
      >
        <div className="text-center space-y-6 py-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-slate-50 border flex items-center justify-center shadow-inner">
            {gameWon ? (
              <ShieldCheck className="w-8 h-8 text-[#00E5FF] animate-bounce" />
            ) : (
              <AlertCircle className="w-8 h-8 text-red-500 animate-pulse" />
            )}
          </div>

          <div className="space-y-2">
            <h3 className="text-2xl font-black text-slate-800">
              {gameWon ? "CALIBRATION_OK" : "SYS_ERROR_LIMIT"}
            </h3>
            <p className="text-sm text-slate-500 max-w-sm mx-auto leading-relaxed">
              {gameWon 
                ? `Hebat! Anda berhasil menyelesaikan ${targetLevel} level dekripsi aritmatika dengan total skor akhir ${score}!`
                : "Persamaan Anda tidak stabil. Tingkatkan akurasi logika perhitungan Anda!"}
            </p>
          </div>

          {gameWon && (
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-[#00E5FF]/10 border border-[#00E5FF]/30 text-[#00E5FF] rounded-2xl shadow-sm">
              <Trophy className="w-4 h-4 text-yellow-500 fill-current" />
              <span className="text-xs font-black tracking-wider uppercase">
                +{getDifficultyXP()} XP RECORDED
              </span>
            </div>
          )}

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
