"use client";

import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ModeSelection } from "@/components/shared/ModeSelection";
import { Cpu, RotateCcw, ArrowLeft, ShieldCheck, Trophy, Clock, Sparkles, Send, Delete, AlertCircle } from "lucide-react";
import { playClick, playReveal, playSuccess, playError } from "@/lib/sound";
import { useStore } from "@/store/useStore";
import { SpaceModal } from "@/components/shared/SpaceModal";

// Word pool by difficulty
const WORD_POOLS = {
  easy: [
    "ATOM", "DATA", "CHIP", "KODE", "SUHU", "TEKS", "MODEM", "ROBOT", "KABEL", "FOTON", "RADAR", "PIXEL", "BUMI", "GAYA", "TEKNO"
  ],
  medium: [
    "ROKET", "LOGIKA", "ENERGI", "SENSING", "PROSES", "MATRIKS", "GRAFIK", "AKURAT", "SISTEM", "DINAMO", "PROGRAM", "AKSES", "ANTENA"
  ],
  hard: [
    "ALGORITMA", "KILOBYTE", "TELEMETRI", "KAPASITOR", "TEKNOLOGI", "GRAVITASI", "SPASIAL", "KOMPUTER", "KOSMOS", "SIMULASI", "TRANSMISI", "INTEGRASI"
  ]
};

// Help to scramble a string
const scrambleWord = (word: string): string => {
  let scrambled = word.split("");
  let loops = 0;
  while (loops < 50) {
    scrambled.sort(() => Math.random() - 0.5);
    if (scrambled.join("") !== word) break;
    loops++;
  }
  return scrambled.join("");
};

export default function AnagramCepatPage() {
  const updateGameProgress = useStore((state) => state.updateGameProgress);

  const [playing, setPlaying] = useState(false);
  const [selectedMode, setSelectedMode] = useState<"daily" | "random" | null>(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState<"easy" | "medium" | "hard" | null>(null);

  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(45);
  const [targetCount, setTargetCount] = useState(0);
  const [solvedCount, setSolvedCount] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [gameWon, setGameWon] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Gameplay state for current word
  const [originalWord, setOriginalWord] = useState("");
  const [scrambledWord, setScrambledWord] = useState("");
  const [userGuess, setUserGuess] = useState<string[]>([]);
  const [letterUsed, setLetterUsed] = useState<boolean[]>([]); // indexes of letters in scrambledWord used

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Setup game requirements based on difficulty
  const getTargetCount = (diff: "easy" | "medium" | "hard") => {
    if (diff === "easy") return 3;
    if (diff === "medium") return 5;
    return 7;
  };

  const getDifficultyXP = () => {
    if (selectedDifficulty === "hard") return 150;
    if (selectedDifficulty === "medium") return 100;
    return 50;
  };

  // Select next word and scramble it
  const selectNextWord = (diff: "easy" | "medium" | "hard") => {
    const pool = WORD_POOLS[diff];
    const randWord = pool[Math.floor(Math.random() * pool.length)];
    const scrambled = scrambleWord(randWord);
    
    setOriginalWord(randWord);
    setScrambledWord(scrambled);
    setUserGuess([]);
    setLetterUsed(new Array(scrambled.length).fill(false));
  };

  const initGame = (mode: "daily" | "random", diff: "easy" | "medium" | "hard") => {
    playReveal();
    setScore(0);
    setSolvedCount(0);
    setTimeLeft(45);
    setGameOver(false);
    setGameWon(false);
    setIsModalOpen(false);
    setPlaying(true);
    setTargetCount(getTargetCount(diff));

    selectNextWord(diff);

    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          handleGameEnd(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleGameEnd = (won: boolean) => {
    if (timerRef.current) clearInterval(timerRef.current);
    setGameWon(won);
    setGameOver(true);
    setIsModalOpen(true);
    
    if (won) {
      playSuccess();
      const xp = getDifficultyXP();
      updateGameProgress("anagram-cepat", xp, true);
    } else {
      playError();
    }
  };

  // Keyboard support: allow typing the letters directly
  useEffect(() => {
    if (!playing || gameOver || gameWon) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toUpperCase();
      if (key === "ENTER") {
        e.preventDefault();
        handleSubmit();
      } else if (e.key === "Backspace") {
        e.preventDefault();
        handleRemoveLast();
      } else if (key === "ESCAPE") {
        e.preventDefault();
        handleClear();
      } else if (/^[A-Z]$/.test(key)) {
        // Find unused instance of this letter
        const idx = scrambledWord.split("").findIndex((char, i) => char === key && !letterUsed[i]);
        if (idx !== -1) {
          playClick();
          handleSelectLetter(key, idx);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [playing, scrambledWord, letterUsed, userGuess, gameOver, gameWon]);

  const handleSelectLetter = (char: string, index: number) => {
    if (letterUsed[index]) return;
    playClick();
    setUserGuess([...userGuess, char]);
    const nextUsed = [...letterUsed];
    nextUsed[index] = true;
    setLetterUsed(nextUsed);
  };

  const handleRemoveLast = () => {
    if (userGuess.length === 0) return;
    playClick();
    
    const lastChar = userGuess[userGuess.length - 1];
    // Find last matching index that was marked used
    let matchIdx = -1;
    for (let i = scrambledWord.length - 1; i >= 0; i--) {
      if (scrambledWord[i] === lastChar && letterUsed[i]) {
        matchIdx = i;
        break;
      }
    }

    if (matchIdx !== -1) {
      const nextUsed = [...letterUsed];
      nextUsed[matchIdx] = false;
      setLetterUsed(nextUsed);
    }
    setUserGuess(userGuess.slice(0, -1));
  };

  const handleClear = () => {
    playClick();
    setUserGuess([]);
    setLetterUsed(new Array(scrambledWord.length).fill(false));
  };

  const handleSubmit = () => {
    const guessStr = userGuess.join("");
    if (guessStr === originalWord) {
      playSuccess();
      const points = originalWord.length * 10;
      setScore((prev) => prev + points);
      
      const newSolved = solvedCount + 1;
      setSolvedCount(newSolved);
      
      // Award time bonus
      setTimeLeft((prev) => Math.min(prev + 5, 60));

      if (newSolved >= targetCount) {
        handleGameEnd(true);
      } else {
        selectNextWord(selectedDifficulty!);
      }
    } else {
      playError();
      // Visual feedback or penalty (e.g. lose 3 seconds)
      setTimeLeft((prev) => Math.max(prev - 3, 0));
      setUserGuess([]);
      setLetterUsed(new Array(scrambledWord.length).fill(false));
    }
  };

  const handleExit = () => {
    playClick();
    if (timerRef.current) clearInterval(timerRef.current);
    setPlaying(false);
    setSelectedMode(null);
    setSelectedDifficulty(null);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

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
            <Card className="glass-panel border-[#00E5FF]/20 shadow-[0_24px_60px_rgba(0,229,255,0.06)] overflow-hidden relative animate-fadeIn">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-400 to-[#00E5FF]" />
              
              <CardContent className="p-8 text-center space-y-8">
                <div className="space-y-3">
                  <div className="w-16 h-16 mx-auto rounded-2xl bg-slate-50 flex items-center justify-center border border-slate-200/50 shadow-inner">
                    <Sparkles className="w-8 h-8 text-[#00E5FF] animate-pulse" />
                  </div>
                  <h2 className="text-3xl font-black text-slate-800 tracking-tight">Anagram Cepat</h2>
                  <span className="text-[10px] font-black bg-blue-50 text-blue-500 border border-blue-100 rounded-full px-3 py-1 uppercase tracking-widest">
                    Linguistic • Decryption Module
                  </span>
                </div>

                <div className="bg-slate-50 border border-slate-100 rounded-xl p-6 text-left space-y-4 max-w-md mx-auto">
                  <p className="text-sm text-slate-500 leading-relaxed">
                    Uraikan huruf-huruf sains/teknologi yang diacak di layar untuk mengembalikan kata sandi aslinya! Selesaikan sebelum modul kehabisan daya. Setiap kata benar memberikan skor tambahan dan bonus durasi.
                  </p>
                </div>

                <Button 
                  onClick={() => {
                    playClick();
                    setPlaying(true);
                  }} 
                  className="w-full max-w-sm h-14 bg-slate-900 text-white rounded-xl font-bold tracking-wide hover:bg-slate-800 shadow-[0_10px_25px_rgba(0,0,0,0.1)] hover:-translate-y-0.5 transition-all cursor-pointer"
                >
                  Mulai Dekripsi Kata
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
                gameName="Anagram Cepat"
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
                      <h2 className="text-lg font-black text-slate-800 tracking-tight">Anagram Cepat</h2>
                      <span className="text-[9px] font-bold text-[#00E5FF] tracking-widest uppercase">Target: {solvedCount}/{targetCount} Kata ({selectedDifficulty})</span>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <div className="px-3 py-1.5 bg-slate-50 border border-slate-200/60 rounded-xl text-center shadow-inner flex items-center gap-2">
                      <Clock className="w-4 h-4 text-amber-500 animate-pulse" />
                      <div>
                        <div className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Waktu</div>
                        <div className={`text-sm font-black ${timeLeft <= 10 ? "text-red-500 animate-bounce" : "text-slate-700"}`}>{timeLeft}s</div>
                      </div>
                    </div>
                    <div className="px-3 py-1.5 bg-slate-50 border border-slate-200/60 rounded-xl text-center shadow-inner">
                      <div className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Score</div>
                      <div className="text-sm font-black text-[#00E5FF]">{score}</div>
                    </div>
                  </div>
                </div>

                {/* Question & Guess Display */}
                <div className="flex flex-col items-center justify-center py-6 space-y-6">
                  {/* Target Slot display */}
                  <div className="flex items-center justify-center gap-2 flex-wrap min-h-16 w-full max-w-md bg-slate-50/50 rounded-2xl border border-slate-200/40 p-4 shadow-inner">
                    {Array.from({ length: scrambledWord.length }).map((_, idx) => {
                      const letter = userGuess[idx];
                      return (
                        <motion.div
                          key={idx}
                          initial={{ scale: 0.8 }}
                          animate={{ scale: letter ? 1.05 : 1 }}
                          className={`w-12 h-12 rounded-xl border flex items-center justify-center text-lg font-black select-none ${
                            letter 
                              ? "bg-[#00E5FF]/5 text-cyan-600 border-[#00E5FF]/30 shadow-md"
                              : "bg-white/80 border-dashed border-slate-200 text-transparent"
                          }`}
                        >
                          {letter || ""}
                        </motion.div>
                      );
                    })}
                  </div>

                  {/* Scrambled source letter buttons */}
                  <div className="flex items-center justify-center gap-2.5 flex-wrap max-w-md pt-4">
                    {scrambledWord.split("").map((char, index) => {
                      const used = letterUsed[index];
                      return (
                        <motion.button
                          key={index}
                          whileHover={{ scale: used ? 1 : 1.05 }}
                          whileTap={{ scale: used ? 1 : 0.95 }}
                          onClick={() => handleSelectLetter(char, index)}
                          disabled={used}
                          className={`w-12 h-12 rounded-xl border text-lg font-black transition-all flex items-center justify-center select-none cursor-pointer ${
                            used 
                              ? "bg-slate-100 text-slate-300 border-slate-200/50 shadow-inner scale-95 opacity-55 cursor-not-allowed" 
                              : "bg-slate-900 text-white hover:bg-slate-800 border-slate-950 shadow-sm"
                          }`}
                        >
                          {char}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {/* Gamepad / Controls */}
                <div className="flex items-center justify-center gap-3 pt-4 border-t border-slate-100 max-w-sm mx-auto">
                  <Button 
                    variant="outline" 
                    onClick={handleClear} 
                    className="flex-1 h-12 rounded-xl flex items-center justify-center gap-2 border-slate-200 text-slate-600 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" /> Reset
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={handleRemoveLast}
                    className="flex-1 h-12 rounded-xl flex items-center justify-center gap-2 border-slate-200 text-slate-600 cursor-pointer"
                  >
                    <Delete className="w-4 h-4" /> Hapus
                  </Button>
                  <Button 
                    onClick={handleSubmit}
                    disabled={userGuess.length !== scrambledWord.length}
                    className="flex-1 h-12 bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-40 disabled:hover:bg-slate-900 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Send className="w-4 h-4" /> Kirim
                  </Button>
                </div>

                <div className="text-center text-[10px] text-slate-400 italic">
                  Tip: Anda juga dapat mengetik huruf secara langsung dari keyboard Anda untuk menyusun kata sandi!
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
        title={gameWon ? "Enkripsi Berhasil Dipecahkan!" : "Dekripsi Gagal"}
        subtitle="Anagram Decryption Report"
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
              {gameWon ? "SYS_DECRYPT_OK" : "SYS_TIMEOUT_LIMIT"}
            </h3>
            <p className="text-sm text-slate-500 max-w-sm mx-auto leading-relaxed">
              {gameWon 
                ? `Selamat! Anda berhasil mengurai ${solvedCount} kata sandi tingkat ${selectedDifficulty} dengan skor akhir ${score}!`
                : `Waktu Anda habis. Anda baru berhasil mengurai ${solvedCount} dari ${targetCount} kata. Coba tingkatkan kecepatan analisa Anda!`}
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
