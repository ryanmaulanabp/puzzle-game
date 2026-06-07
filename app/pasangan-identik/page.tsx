"use client";

import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ModeSelection } from "@/components/shared/ModeSelection";
import { Cpu, RotateCcw, ArrowLeft, ShieldCheck, Trophy, Sparkles, AlertCircle, Eye } from "lucide-react";
import { playClick, playReveal, playSuccess, playError, getAudioContext, getMuteState } from "@/lib/sound";
import { useStore } from "@/store/useStore";
import { SpaceModal } from "@/components/shared/SpaceModal";

// Emojis list representing space-deck cyber components
const SYMBOLS = [
  "🚀", "👽", "👾", "🛸", "🛰️", "🌌", "☄️", "🔬", 
  "🧬", "💻", "🔋", "⚙️", "🛡️", "🔑", "📡", "🪐", 
  "🧠", "🤖", "🔥", "🔮", "💎", "🧩", "⚡", "🌈"
];

type MemoryCard = {
  id: number;
  symbol: string;
  isFlipped: boolean;
  isMatched: boolean;
};

export default function PasanganIdentikPage() {
  const updateGameProgress = useStore((state) => state.updateGameProgress);

  const [playing, setPlaying] = useState(false);
  const [selectedMode, setSelectedMode] = useState<"daily" | "random" | null>(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState<"easy" | "medium" | "hard" | null>(null);

  const [cards, setCards] = useState<MemoryCard[]>([]);
  const [flippedIndexes, setFlippedIndexes] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [matches, setMatches] = useState(0);
  const [streak, setStreak] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const getGridConfig = () => {
    if (selectedDifficulty === "easy") return { rows: 3, cols: 4, pairs: 6, gridClass: "grid-cols-4" };
    if (selectedDifficulty === "hard") return { rows: 6, cols: 6, pairs: 18, gridClass: "grid-cols-6" };
    return { rows: 4, cols: 4, pairs: 8, gridClass: "grid-cols-4" }; // medium
  };

  const getDifficultyXP = () => {
    if (selectedDifficulty === "hard") return 150;
    if (selectedDifficulty === "medium") return 100;
    return 50;
  };

  // Play a dynamic sound frequency for matches based on streak
  const playStreakMatchSound = (currentStreak: number) => {
    if (getMuteState()) return;
    try {
      const audioCtx = getAudioContext();
      if (!audioCtx) return;
      const now = audioCtx.currentTime;
      
      // Calculate multiplier based on streak (pitch increases!)
      const baseFreq = 523.25; // C5 note
      const multiplier = 1 + currentStreak * 0.12; // 12% pitch raise per streak
      
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      
      osc.type = "sine";
      osc.frequency.setValueAtTime(baseFreq * multiplier, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * multiplier * 1.5, now + 0.15);
      
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      
      osc.start(now);
      osc.stop(now + 0.25);
    } catch (e) {
      playSuccess();
    }
  };

  const initGame = (mode: "daily" | "random", diff: "easy" | "medium" | "hard") => {
    playReveal();
    setMoves(0);
    setMatches(0);
    setStreak(0);
    setFlippedIndexes([]);
    setGameOver(false);
    setIsModalOpen(false);
    setPlaying(true);

    const config = diff === "easy" 
      ? { pairs: 6 } 
      : diff === "hard" 
      ? { pairs: 18 } 
      : { pairs: 8 };

    // Select random symbols
    const selectedSymbols = [...SYMBOLS]
      .sort(() => Math.random() - 0.5)
      .slice(0, config.pairs);

    // Duplicate symbols for matching pairs
    const deckSymbols = [...selectedSymbols, ...selectedSymbols]
      .sort(() => Math.random() - 0.5);

    const deck: MemoryCard[] = deckSymbols.map((sym, idx) => ({
      id: idx,
      symbol: sym,
      isFlipped: false,
      isMatched: false
    }));

    setCards(deck);
  };

  const handleCardClick = (index: number) => {
    if (cards[index].isFlipped || cards[index].isMatched || flippedIndexes.length >= 2) return;

    playClick();

    const newCards = [...cards];
    newCards[index].isFlipped = true;
    setCards(newCards);

    const nextFlipped = [...flippedIndexes, index];
    setFlippedIndexes(nextFlipped);

    if (nextFlipped.length === 2) {
      setMoves(prev => prev + 1);
      const [firstIdx, secondIdx] = nextFlipped;

      if (cards[firstIdx].symbol === cards[secondIdx].symbol) {
        // MATCH!
        const nextStreak = streak + 1;
        setStreak(nextStreak);
        playStreakMatchSound(nextStreak);

        setTimeout(() => {
          const matchedCards = [...cards];
          matchedCards[firstIdx].isMatched = true;
          matchedCards[secondIdx].isMatched = true;
          setCards(matchedCards);
          setFlippedIndexes([]);

          const nextMatches = matches + 1;
          setMatches(nextMatches);

          // Check Win
          const config = getGridConfig();
          if (nextMatches >= config.pairs) {
            setTimeout(() => {
              playStreakMatchSound(nextStreak + 2);
              setGameOver(true);
              setIsModalOpen(true);
              const xp = getDifficultyXP();
              updateGameProgress("pasangan-identik", xp, true);
            }, 300);
          }
        }, 400);

      } else {
        // MISMATCH
        setStreak(0);
        setTimeout(() => {
          playError();
          const resetCards = [...cards];
          resetCards[firstIdx].isFlipped = false;
          resetCards[secondIdx].isFlipped = false;
          setCards(resetCards);
          setFlippedIndexes([]);
        }, 1000);
      }
    }
  };

  const handleExit = () => {
    playClick();
    setPlaying(false);
    setSelectedMode(null);
    setSelectedDifficulty(null);
    setCards([]);
  };

  const gridConfig = getGridConfig();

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
                    <Eye className="w-8 h-8 text-[#00E5FF] animate-pulse" />
                  </div>
                  <h2 className="text-3xl font-black text-slate-800 tracking-tight">Pasangan Identik</h2>
                  <span className="text-[10px] font-black bg-blue-50 text-blue-500 border border-blue-100 rounded-full px-3 py-1 uppercase tracking-widest">
                    Cognitive • Memory Matching Module
                  </span>
                </div>

                <div className="bg-slate-50 border border-slate-100 rounded-xl p-6 text-left space-y-4 max-w-md mx-auto">
                  <p className="text-sm text-slate-500 leading-relaxed">
                    Uji memori visual Anda dengan mencocokkan pasangan kartu cybernetic bernilai identik. Membuka pasangan secara beruntun (streak) akan melipatgandakan kepuasan frekuensi audio portal!
                  </p>
                </div>

                <Button 
                  onClick={() => {
                    playClick();
                    setPlaying(true);
                  }} 
                  className="w-full max-w-sm h-14 bg-slate-900 text-white rounded-xl font-bold tracking-wide hover:bg-slate-800 shadow-[0_10px_25px_rgba(0,0,0,0.1)] hover:-translate-y-0.5 transition-all cursor-pointer"
                >
                  Mulai Pencocokan Kartu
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
                gameName="Pasangan Identik"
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
                      <h2 className="text-lg font-black text-slate-800 tracking-tight">Pasangan Identik</h2>
                      <span className="text-[9px] font-bold text-[#00E5FF] tracking-widest uppercase">Target: {matches}/{gridConfig.pairs} Pasangan ({selectedDifficulty})</span>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    {streak > 0 && (
                      <div className="px-3 py-1.5 bg-[#00E5FF]/10 border border-[#00E5FF]/30 text-[#00E5FF] rounded-xl text-center flex items-center gap-1.5 shadow-sm animate-pulse">
                        <Sparkles className="w-3.5 h-3.5 fill-current" />
                        <span className="text-xs font-black">STREAK x{streak}</span>
                      </div>
                    )}
                    <div className="px-3 py-1.5 bg-slate-50 border border-slate-200/60 rounded-xl text-center shadow-inner">
                      <div className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Langkah</div>
                      <div className="text-sm font-black text-slate-700">{moves}</div>
                    </div>
                  </div>
                </div>

                {/* 3D Cards Matrix Arena */}
                <div className="flex justify-center py-4">
                  <div 
                    className={`grid gap-4 w-full max-w-2xl ${gridConfig.gridClass}`}
                  >
                    {cards.map((card, index) => {
                      const isFlipped = card.isFlipped || card.isMatched;
                      
                      return (
                        <div 
                          key={card.id} 
                          onClick={() => handleCardClick(index)}
                          className="aspect-square relative cursor-pointer [perspective:1000px] h-20 md:h-24 w-full"
                        >
                          <div 
                            className={`w-full h-full rounded-2xl border transition-all duration-500 [transform-style:preserve-3d] ${
                              isFlipped 
                                ? "[transform:rotateY(180deg)] border-[#00E5FF]/40 shadow-[0_0_15px_rgba(0,229,255,0.08)]" 
                                : "border-slate-200 hover:border-[#00E5FF]/40 bg-white shadow-sm hover:shadow-md hover:-translate-y-0.5"
                            }`}
                          >
                            {/* Card Front Face (Space Backdoor Pattern) */}
                            <div className="absolute inset-0 w-full h-full rounded-2xl bg-slate-900 [backface-visibility:hidden] flex items-center justify-center p-2 relative overflow-hidden select-none">
                              <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.15)_50%)] bg-[size:100%_4px] pointer-events-none" />
                              <Cpu className="w-6 h-6 text-[#00E5FF]/40 animate-pulse" />
                            </div>

                            {/* Card Back Face (Symbol Content) */}
                            <div className="absolute inset-0 w-full h-full rounded-2xl bg-slate-50 [backface-visibility:hidden] [transform:rotateY(180deg)] flex items-center justify-center select-none text-3xl">
                              {card.symbol}
                              {card.isMatched && (
                                <div className="absolute inset-0 bg-emerald-500/5 rounded-2xl border-2 border-emerald-400/40 flex items-center justify-center">
                                  <div className="absolute bottom-1 right-1 w-3.5 h-3.5 rounded-full bg-emerald-500 border border-white flex items-center justify-center shadow-sm">
                                    <span className="text-[7px] text-white font-black">✓</span>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="text-center text-[10px] text-slate-400 italic">
                  Tip: Pertahankan rantai pencocokan tanpa salah untuk melipatgandakan visual chimes!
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
        title="Enkripsi Memori Terbuka!"
        subtitle="Memory Decryption Report"
      >
        <div className="text-center space-y-6 py-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-slate-50 border flex items-center justify-center shadow-inner">
            <ShieldCheck className="w-8 h-8 text-[#00E5FF] animate-bounce" />
          </div>

          <div className="space-y-2">
            <h3 className="text-2xl font-black text-slate-800">
              DECRYPTION_SUCCESS
            </h3>
            <p className="text-sm text-slate-500 max-w-sm mx-auto leading-relaxed">
              Luar biasa! Anda berhasil mencocokkan seluruh {gridConfig.pairs} pasangan kartu tingkat {selectedDifficulty} dalam total {moves} langkah!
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
