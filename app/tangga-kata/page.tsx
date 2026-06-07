"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ModeSelection } from "@/components/shared/ModeSelection";
import { Cpu, RotateCcw, ArrowLeft, ShieldCheck, Trophy, Sparkles, Plus, AlertCircle, HelpCircle } from "lucide-react";
import { playClick, playReveal, playSuccess, playError } from "@/lib/sound";
import { useStore } from "@/store/useStore";
import { SpaceModal } from "@/components/shared/SpaceModal";

type PuzzleConfig = {
  startWord: string;
  targetWord: string;
  wordLength: number;
};

const PUZZLE_BANK: Record<"easy" | "medium" | "hard", PuzzleConfig[]> = {
  easy: [
    { startWord: "DATA", targetWord: "KACA", wordLength: 4 },
    { startWord: "SINI", targetWord: "SANA", wordLength: 4 },
    { startWord: "PITA", targetWord: "KATA", wordLength: 4 }
  ],
  medium: [
    { startWord: "ROBOT", targetWord: "DEBAT", wordLength: 5 },
    { startWord: "KABEL", targetWord: "TEBAK", wordLength: 5 },
    { startWord: "BARIS", targetWord: "KARIER", wordLength: 5 }
  ],
  hard: [
    { startWord: "MEMORI", targetWord: "MELODI", wordLength: 6 },
    { startWord: "SINYAL", targetWord: "SENSUS", wordLength: 6 }
  ]
};

// Simple list of accepted Indonesian words for step validation
const VALID_WORDS = [
  "DATA", "DANA", "KATA", "KACA", "KASA", "BATA", "RATA", "SINI", "SINA", "SANA", "MANA", "MINA", 
  "PITA", "PETA", "META", "KITA", "ROBOT", "REBOT", "REBAT", "DEBAT", "DEKAT", "TEKAT", "TEBAK", 
  "KABEL", "TABEL", "TEBEL", "TEBEK", "TEBAK", "BARIS", "BARUS", "KARIER", "KARIS", "KARIER", 
  "MEMORI", "MEMORI", "MELODI", "MELODI", "SINYAL", "SINTAL", "SENTAL", "SENTIL", "SENSIL", "SENSUS"
];

export default function TanggaKataPage() {
  const updateGameProgress = useStore((state) => state.updateGameProgress);

  const [playing, setPlaying] = useState(false);
  const [selectedMode, setSelectedMode] = useState<"daily" | "random" | null>(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState<"easy" | "medium" | "hard" | null>(null);

  const [puzzle, setPuzzle] = useState<PuzzleConfig | null>(null);
  const [ladder, setLadder] = useState<string[]>([]);
  const [currentInput, setCurrentInput] = useState("");
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error">("error");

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
    setCurrentInput("");
    setMessage("");

    const bank = PUZZLE_BANK[diff];
    const selected = bank[Math.floor(Math.random() * bank.length)];
    setPuzzle(selected);
    setLadder([selected.startWord]);
  };

  // Helper to count character differences between two words
  const countDifferences = (w1: string, w2: string): number => {
    if (w1.length !== w2.length) return 99;
    let diff = 0;
    for (let i = 0; i < w1.length; i++) {
      if (w1[i] !== w2[i]) diff++;
    }
    return diff;
  };

  const handleSubmitWord = () => {
    if (!puzzle || currentInput.length === 0) return;

    const formattedInput = currentInput.toUpperCase().trim();

    if (formattedInput.length !== puzzle.wordLength) {
      playError();
      setMessage(`PANJANG KATA HARUS ${puzzle.wordLength} HURUF!`);
      setMessageType("error");
      return;
    }

    // Check difference with the last rung in the ladder
    const lastWord = ladder[ladder.length - 1];
    const diffCount = countDifferences(lastWord, formattedInput);

    if (diffCount !== 1) {
      playError();
      setMessage(`HARUS BERBEDA TEPAT 1 HURUF DARI KATA "${lastWord}"!`);
      setMessageType("error");
      return;
    }

    // Validate that the word is in our accepted vocab
    const isInVocab = VALID_WORDS.includes(formattedInput) || formattedInput === puzzle.targetWord;
    if (!isInVocab) {
      playError();
      setMessage(`KATA "${formattedInput}" TIDAK DIKENAL DALAM SISTEM!`);
      setMessageType("error");
      return;
    }

    // Success step!
    playSuccess();
    const nextLadder = [...ladder, formattedInput];
    setLadder(nextLadder);
    setCurrentInput("");
    setMessage(`LANGKAH VALID: "${formattedInput}" ditambahkan!`);
    setMessageType("success");

    // Check if target is reached
    if (formattedInput === puzzle.targetWord) {
      setTimeout(() => {
        setGameOver(true);
        setIsModalOpen(true);
        const xp = getDifficultyXP();
        updateGameProgress("tangga-kata", xp, true);
      }, 600);
    }
  };

  const handleExit = () => {
    playClick();
    setPlaying(false);
    setSelectedMode(null);
    setSelectedDifficulty(null);
    setPuzzle(null);
    setLadder([]);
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
                    <Sparkles className="w-8 h-8 text-[#00E5FF] animate-pulse" />
                  </div>
                  <h2 className="text-3xl font-black text-slate-800 tracking-tight">Tangga Kata</h2>
                  <span className="text-[10px] font-black bg-blue-50 text-blue-500 border border-blue-100 rounded-full px-3 py-1 uppercase tracking-widest">
                    Cognitive • Word Transformation
                  </span>
                </div>

                <div className="bg-slate-50 border border-slate-100 rounded-xl p-6 text-left space-y-4 max-w-md mx-auto">
                  <p className="text-sm text-slate-500 leading-relaxed">
                    Ubah kata awal menjadi kata target dengan mengganti tepat **satu huruf** pada setiap anak tangga. Pastikan setiap kata perantara bernilai valid dalam glosarium sistem!
                  </p>
                </div>

                <Button 
                  onClick={() => {
                    playClick();
                    setPlaying(true);
                  }} 
                  className="w-full max-w-sm h-14 bg-slate-900 text-white rounded-xl font-bold tracking-wide hover:bg-slate-800 shadow-[0_10px_25px_rgba(0,0,0,0.1)] hover:-translate-y-0.5 transition-all cursor-pointer"
                >
                  Mulai Kalibrasi Tangga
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
                gameName="Tangga Kata"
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
                      <h2 className="text-lg font-black text-slate-800 tracking-tight">Tangga Kata</h2>
                      <span className="text-[9px] font-bold text-[#00E5FF] tracking-widest uppercase">Target: {puzzle?.startWord} ➔ {puzzle?.targetWord}</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 py-4">
                  {/* Left: Beautiful Neon Ladder Display */}
                  <div className="flex flex-col items-center justify-center bg-slate-900 p-8 rounded-3xl border border-slate-800 shadow-2xl relative min-h-[300px]">
                    <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.1)_50%)] bg-[size:100%_4px] pointer-events-none rounded-3xl" />
                    
                    <div className="flex flex-col-reverse gap-4 w-full max-w-[200px] z-10">
                      {ladder.map((word, idx) => {
                        const isTarget = word === puzzle?.targetWord;
                        const isStart = idx === 0;

                        return (
                          <div
                            key={idx}
                            className={`h-11 rounded-xl border flex items-center justify-center font-mono font-black text-base tracking-widest select-none ${
                              isTarget
                                ? "bg-[#00E5FF]/10 text-[#00E5FF] border-[#00E5FF] shadow-[0_0_12px_rgba(0,229,255,0.3)] animate-pulse"
                                : isStart
                                ? "bg-slate-800 text-slate-300 border-slate-700"
                                : "bg-white text-slate-800 border-slate-200"
                            }`}
                          >
                            {word}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Right: Word Input and Clues workspace */}
                  <div className="flex flex-col justify-center space-y-6">
                    <div className="bg-slate-50 border border-slate-100 rounded-2xl p-5 space-y-2">
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">TELEMETRI TARGET</span>
                      <p className="text-sm font-bold text-slate-700 leading-relaxed">
                        Hubungkan kata awal <strong className="text-slate-800">"{puzzle?.startWord}"</strong> dengan kata tujuan <strong className="text-[#00E5FF]">"{puzzle?.targetWord}"</strong>. Setiap baris harus berbeda satu huruf.
                      </p>
                    </div>

                    <div className="space-y-3">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">MASUKKAN KATA BERIKUTNYA:</label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          maxLength={puzzle?.wordLength}
                          value={currentInput}
                          onChange={(e) => setCurrentInput(e.target.value.toUpperCase())}
                          placeholder={`Ketik ${puzzle?.wordLength} huruf...`}
                          className="flex-1 h-12 px-4 rounded-xl border border-slate-200/80 font-mono font-bold uppercase tracking-widest text-slate-700 focus:outline-none focus:border-blue-400 bg-white"
                        />
                        <Button 
                          onClick={handleSubmitWord}
                          className="h-12 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold px-6 cursor-pointer"
                        >
                          Kirim
                        </Button>
                      </div>
                    </div>

                    {message && (
                      <div className={`p-4 rounded-xl border text-center font-mono font-bold text-xs ${
                        messageType === "success" 
                          ? "bg-emerald-500/5 border-emerald-500/20 text-emerald-600" 
                          : "bg-rose-500/5 border-rose-500/20 text-rose-600"
                      }`}>
                        {message}
                      </div>
                    )}
                  </div>
                </div>

                <div className="text-center text-[10px] text-slate-400 italic">
                  Tip: E.g., DATA ➔ KATA (ubah D menjadi K). Gunakan kata sandi yang valid secara bertahap!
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
        title="Tangga Kata Terhubung!"
        subtitle="Word Ladder Decryption Report"
      >
        <div className="text-center space-y-6 py-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-slate-50 border flex items-center justify-center shadow-inner">
            <ShieldCheck className="w-8 h-8 text-[#00E5FF] animate-bounce" />
          </div>

          <div className="space-y-2">
            <h3 className="text-2xl font-black text-slate-800">
              LADDER_SOLVED_OK
            </h3>
            <p className="text-sm text-slate-500 max-w-sm mx-auto leading-relaxed">
              Hebat! Anda berhasil menghubungkan tangga transformasi kata tingkat {selectedDifficulty} dalam total {ladder.length - 1} langkah bertahap!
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
