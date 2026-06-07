"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useKataKunciStore } from "@/store/useKataKunciStore";
import { useStore } from "@/store/useStore";
import { Button } from "@/components/ui/button";
import { SpaceModal } from "../shared/SpaceModal";
import { Delete, RotateCcw, Cpu, Terminal, Key, ShieldCheck, BarChart3, Share2 } from "lucide-react";
import { playClick, playReveal, playSuccess, playError } from "@/lib/sound";

const KEYBOARD_ROWS = [
  ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
  ["A", "S", "D", "F", "G", "H", "J", "K", "L"],
  ["ENTER", "Z", "X", "C", "V", "B", "N", "M", "DELETE"],
];

interface DecryptionStats {
  played: number;
  won: number;
  streak: number;
  maxStreak: number;
  distribution: number[];
}

const DEFAULT_STATS: DecryptionStats = {
  played: 0,
  won: 0,
  streak: 0,
  maxStreak: 0,
  distribution: [0, 0, 0, 0, 0, 0],
};

export function KataKunciGame() {
  const store = useKataKunciStore();
  const updateGameProgress = useStore((state) => state.updateGameProgress);
  const mode = store.activeMode;
  
  const [stats, setStats] = useState<DecryptionStats>(DEFAULT_STATS);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [copiedText, setCopiedText] = useState("");

  if (!mode) return null;
  
  const gameState = store[mode];
  const { guesses, currentGuess, targetWord } = gameState.progress;
  const status = gameState.status;
  const difficulty = gameState.difficulty || 'easy';
  const maxGuesses = difficulty === 'hard' ? 4 : difficulty === 'medium' ? 5 : 6;

  // Load stats from LocalStorage
  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("katakunci-stats");
      if (saved) {
        try {
          setStats(JSON.parse(saved));
        } catch (e) {
          console.error(e);
        }
      }
    }
  }, []);

  // Handle game-over sound triggers and stats recording
  useEffect(() => {
    if (status === "won" || status === "lost") {
      setIsModalOpen(true);
      
      // Update statistics exactly once
      setStats((prev) => {
        const isWon = status === "won";
        const newStreak = isWon ? prev.streak + 1 : 0;
        const newMaxStreak = Math.max(prev.maxStreak, newStreak);
        
        const newDistribution = [...prev.distribution];
        if (isWon && guesses.length >= 1 && guesses.length <= 6) {
          newDistribution[guesses.length - 1] += 1;
        }

        const updated: DecryptionStats = {
          played: prev.played + 1,
          won: prev.won + (isWon ? 1 : 0),
          streak: newStreak,
          maxStreak: newMaxStreak,
          distribution: newDistribution,
        };

        if (typeof window !== "undefined") {
          localStorage.setItem("katakunci-stats", JSON.stringify(updated));
        }

        return updated;
      });

      if (status === "won") {
        playSuccess();
        const scoreReward = difficulty === 'easy' ? 50 : difficulty === 'medium' ? 100 : 150;
        updateGameProgress("katakunci", scoreReward, true);
      } else if (status === "lost") {
        playError();
      }
    }
  }, [status, guesses.length, updateGameProgress, difficulty]);

  // Handle physical keyboard
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (status !== 'playing') return;
      
      if (e.key === 'Enter') {
        playClick();
        store.submitGuess();
      } else if (e.key === 'Backspace') {
        playClick();
        store.removeLetter();
      } else if (/^[a-zA-Z]$/.test(e.key)) {
        playClick();
        store.addLetter(e.key.toUpperCase());
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [status, store]);

  const getLetterStatus = (letter: string, index: number) => {
    if (targetWord[index] === letter) return 'correct';
    if (targetWord.includes(letter)) return 'present';
    return 'absent';
  };

  const getKeyStatus = (key: string) => {
    let stat = 'default';
    for (const guess of guesses) {
      for (let i = 0; i < guess.length; i++) {
        if (guess[i] === key) {
          if (targetWord[i] === key) return 'correct';
          if (targetWord.includes(key)) stat = 'present';
          else if (stat === 'default') stat = 'absent';
        }
      }
    }
    return stat;
  };

  const getTileStyles = (letterStatus: string) => {
    switch (letterStatus) {
      case 'correct': 
        return 'bg-[#00E5FF] text-white border-[#00E5FF] shadow-[0_0_20px_rgba(0,229,255,0.4)] text-shadow-glow';
      case 'present': 
        return 'bg-amber-400 text-white border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.3)]';
      case 'absent': 
        return 'bg-slate-100 text-slate-400 border-slate-200/60 opacity-60';
      default: 
        return 'bg-white/60 border-slate-200 text-slate-800 backdrop-blur-md';
    }
  };

  const getKeyStyles = (key: string) => {
    const s = getKeyStatus(key);
    switch (s) {
      case 'correct': 
        return 'bg-[#00E5FF] text-white shadow-[0_0_12px_rgba(0,229,255,0.3)] border-[#00E5FF]/40';
      case 'present': 
        return 'bg-amber-400 text-white border-amber-400/40 shadow-[0_0_8px_rgba(245,158,11,0.2)]';
      case 'absent': 
        return 'bg-slate-200 text-slate-400 opacity-40 border-slate-300';
      default: 
        return 'bg-white/70 text-slate-700 hover:bg-slate-100 border-slate-200/80 shadow-sm';
    }
  };

  const handleVirtualKey = (key: string) => {
    if (status !== 'playing') return;
    playClick();
    if (key === "ENTER") {
      store.submitGuess();
    } else if (key === "DELETE") {
      store.removeLetter();
    } else {
      store.addLetter(key);
    }
  };

  const handleRestart = () => {
    playReveal();
    setIsModalOpen(false);
    store.initRandomGame(difficulty);
  };

  // Generate grid share summary
  const shareGridText = () => {
    let result = `PortalSains KataKunci (${difficulty.toUpperCase()} Threat): ${guesses.length}/${maxGuesses}\n\n`;
    guesses.forEach((guess) => {
      let rowEmojis = "";
      for (let i = 0; i < guess.length; i++) {
        if (targetWord[i] === guess[i]) {
          rowEmojis += "🟦"; // cyan (correct)
        } else if (targetWord.includes(guess[i])) {
          rowEmojis += "🟨"; // amber (present)
        } else {
          rowEmojis += "⬜"; // absent
        }
      }
      result += rowEmojis + "\n";
    });
    result += "\nMainkan di PortalSains!";
    navigator.clipboard.writeText(result);
    setCopiedText("KODE DEKRIPSI DISALIN!");
    setTimeout(() => setCopiedText(""), 2000);
  };

  const winRatio = stats.played > 0 ? Math.round((stats.won / stats.played) * 100) : 0;
  const maxDist = Math.max(...stats.distribution, 1);

  return (
    <div className="flex flex-col items-center justify-between max-w-lg mx-auto min-h-[75vh] py-6 px-4">
      
      {/* Game Header Panel */}
      <div className="w-full glass-panel border-[#00E5FF]/20 rounded-2xl p-4 flex items-center justify-between mb-8 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#00E5FF]/10 flex items-center justify-center border border-[#00E5FF]/20">
            <Cpu className="w-5 h-5 text-[#00E5FF] animate-pulse" />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-800 leading-none">KataKunci</h2>
            <span className="text-[9px] font-black text-[#00E5FF] tracking-widest uppercase">
              {mode === 'daily' ? 'DAILY DECRYPTION' : 'UNLIMITED RANDOM'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            onClick={() => { playClick(); setIsModalOpen(true); }}
            variant="ghost"
            size="icon"
            className="w-10 h-10 rounded-xl border border-slate-200 text-slate-500 hover:text-[#00E5FF] hover:border-[#00E5FF]/30 hover:bg-[#00E5FF]/5"
            title="Lihat Telemetri Statistik"
          >
            <BarChart3 className="w-4 h-4" />
          </Button>

          {mode === 'random' && (
            <Button 
              onClick={handleRestart} 
              variant="outline" 
              size="sm" 
              className="gap-2 border-[#00E5FF]/30 hover:border-[#00E5FF]/50 text-slate-700 bg-white/50 rounded-xl hover:bg-[#00E5FF]/5 h-10"
            >
              <RotateCcw className="w-4 h-4 text-[#00E5FF]" /> Play Again
            </Button>
          )}
        </div>
      </div>

      {/* Decoding Matrix Grid */}
      <div className="grid gap-2.5 mb-8 relative" style={{ gridTemplateRows: `repeat(${maxGuesses}, minmax(0, 1fr))` }}>
        {Array.from({ length: maxGuesses }).map((_, rowIndex) => {
          const isCurrentRow = rowIndex === guesses.length;
          const guess = guesses[rowIndex] || (isCurrentRow ? currentGuess : "");
          const isSubmitted = rowIndex < guesses.length;

          return (
            <div key={rowIndex} className="grid grid-cols-5 gap-2.5">
              {Array.from({ length: 5 }).map((_, colIndex) => {
                const letter = guess[colIndex] || "";
                let letterStatus = 'default';
                if (isSubmitted) {
                  letterStatus = getLetterStatus(letter, colIndex);
                }

                return (
                  <motion.div
                    key={colIndex}
                    initial={false}
                    animate={{
                      scale: letter && !isSubmitted ? 1.08 : 1,
                      rotateX: isSubmitted ? 360 : 0,
                    }}
                    transition={{ 
                      delay: isSubmitted ? colIndex * 0.12 : 0,
                      type: "spring",
                      stiffness: 180,
                      damping: 15
                    }}
                    className={`w-14 h-14 flex items-center justify-center text-2xl font-black rounded-2xl border-2 transition-all duration-300 select-none ${getTileStyles(letterStatus)} ${letter && !isSubmitted ? 'border-blue-400/80 shadow-[0_0_10px_rgba(59,130,246,0.2)]' : ''}`}
                  >
                    <span className={isSubmitted ? "rotate-x-0" : ""}>{letter}</span>
                  </motion.div>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Spacer or simple current status alert */}
      <div className="h-10 flex items-center justify-center mb-6" />

      {/* Cybernetic On-Screen Keyboard */}
      <div className="w-full space-y-2 select-none">
        {KEYBOARD_ROWS.map((row, i) => (
          <div key={i} className="flex justify-center gap-1.5">
            {row.map((key) => {
              const isEnter = key === "ENTER";
              const isDelete = key === "DELETE";
              
              const keyStyle = getKeyStyles(key);

              return (
                <motion.button
                  key={key}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleVirtualKey(key)}
                  className={`h-12 md:h-13 rounded-xl font-black text-xs flex items-center justify-center transition-all border border-slate-200 cursor-pointer
                    ${isEnter || isDelete ? "px-3 md:px-4 text-[10px] bg-slate-200/80 hover:bg-slate-300/80 border-slate-300 text-slate-700 font-black uppercase tracking-wider" : "w-10"} 
                    ${keyStyle}
                  `}
                >
                  {isDelete ? <Delete className="w-4 h-4" /> : key}
                </motion.button>
              );
            })}
          </div>
        ))}
      </div>

      {/* Decryption Diagnostics SpaceModal Pop-Up */}
      <SpaceModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Laporan Diagnostics Sandi"
        subtitle="Decryption Diagnostics Dashboard"
        size="md"
      >
        <div className="space-y-6">
          {/* Status Header */}
          {status !== 'playing' && status !== 'idle' ? (
            <div className={`p-4 rounded-2xl border text-center space-y-1.5 relative overflow-hidden
              ${status === 'won' 
                ? 'bg-emerald-500/5 border-emerald-500/20 text-emerald-600' 
                : 'bg-rose-500/5 border-rose-500/20 text-rose-600'
              }`}
            >
              <h4 className="text-xs font-black uppercase tracking-widest">
                {status === 'won' ? "🔐 STATUS: DECRIPSY OVERRIDDEN" : "🚨 STATUS: ACCESS TIMEOUT"}
              </h4>
              <div className="text-2xl font-black tracking-widest text-slate-800 uppercase">
                {targetWord}
              </div>
              <p className="text-[10px] text-slate-400 font-bold">
                {status === 'won' 
                  ? `Sandi terpecahkan dalam ${guesses.length} baris kalibrasi. +${difficulty === 'easy' ? 50 : difficulty === 'medium' ? 100 : 150} XP ditambahkan.` 
                  : `Firewall mainframe memblokir akses setelah batas ${maxGuesses} tebakan terlampaui.`
                }
              </p>
            </div>
          ) : (
            <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl text-center">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Target Kalibrasi Aktif</span>
              <div className="text-lg font-black text-slate-700 tracking-widest uppercase">?????</div>
            </div>
          )}

          {/* Quick Metrics Grid */}
          <div className="grid grid-cols-4 gap-3 text-center">
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
              <div className="text-xl font-black text-slate-800">{stats.played}</div>
              <div className="text-[7px] font-black text-slate-400 uppercase tracking-widest">Played</div>
            </div>
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
              <div className="text-xl font-black text-[#00E5FF] holo-glow">{winRatio}%</div>
              <div className="text-[7px] font-black text-slate-400 uppercase tracking-widest">Win Rate</div>
            </div>
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
              <div className="text-xl font-black text-slate-800">{stats.streak}</div>
              <div className="text-[7px] font-black text-slate-400 uppercase tracking-widest">Streak</div>
            </div>
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
              <div className="text-xl font-black text-slate-800">{stats.maxStreak}</div>
              <div className="text-[7px] font-black text-slate-400 uppercase tracking-widest">Max Streak</div>
            </div>
          </div>

          {/* Guess Distribution Bars */}
          <div className="space-y-2">
            <h5 className="text-[9px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">
              <Terminal className="w-3.5 h-3.5 text-[#00E5FF]" /> Sebaran Tebakan Kalibrasi
            </h5>
            
            <div className="space-y-1.5 font-mono text-xs">
              {stats.distribution.map((count, idx) => {
                const percentage = Math.max(8, Math.round((count / maxDist) * 100));
                const isHighlight = status === "won" && guesses.length === idx + 1;

                return (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="text-[10px] font-black text-slate-400 w-3">{idx + 1}</span>
                    <div className="flex-1 h-5 bg-slate-100 rounded-md overflow-hidden relative">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${percentage}%` }}
                        transition={{ duration: 0.8, ease: "easeOut" }}
                        className={`h-full flex items-center justify-end pr-2 font-black text-[9px] text-white rounded-md
                          ${isHighlight 
                            ? "bg-gradient-to-r from-blue-400 to-[#00E5FF] shadow-[0_0_8px_rgba(0,229,255,0.3)]" 
                            : "bg-slate-400"
                          }`}
                      >
                        {count}
                      </motion.div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Share Grid & Actions */}
          <div className="pt-4 border-t border-slate-100 flex gap-3">
            {status !== 'playing' && status !== 'idle' && (
              <Button
                onClick={shareGridText}
                className="flex-1 h-11 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold tracking-wide transition-all gap-2"
              >
                <Share2 className="w-4 h-4" /> 
                {copiedText ? copiedText : "Bagikan Hasil Override"}
              </Button>
            )}

            {mode === 'random' && status !== 'playing' && (
              <Button 
                onClick={handleRestart} 
                className="flex-1 h-11 bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 rounded-xl font-bold tracking-wide transition-all gap-2"
              >
                <RotateCcw className="w-4 h-4 text-[#00E5FF]" /> Kalibrasi Ulang (Replay)
              </Button>
            )}
          </div>
        </div>
      </SpaceModal>

    </div>
  );
}

