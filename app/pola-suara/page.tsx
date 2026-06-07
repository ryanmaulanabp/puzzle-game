"use client";

import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ModeSelection } from "@/components/shared/ModeSelection";
import { Cpu, RotateCcw, ArrowLeft, ShieldCheck, Trophy, Volume2, AlertCircle, Heart } from "lucide-react";
import { playClick, playReveal, playSuccess, playError, getAudioContext, getMuteState } from "@/lib/sound";
import { useStore } from "@/store/useStore";
import { SpaceModal } from "@/components/shared/SpaceModal";

type SoundNode = {
  id: number;
  name: string;
  color: string;
  glowColor: string;
  frequency: number;
  shadowClass: string;
};

const NODES_DATA: SoundNode[] = [
  { id: 0, name: "ALPHA", color: "bg-red-500 border-red-600", glowColor: "bg-red-400", frequency: 261.63, shadowClass: "shadow-[0_0_20px_rgba(239,68,68,0.5)]" }, // C4
  { id: 1, name: "BETA", color: "bg-blue-500 border-blue-600", glowColor: "bg-blue-400", frequency: 329.63, shadowClass: "shadow-[0_0_20px_rgba(59,130,246,0.5)]" }, // E4
  { id: 2, name: "GAMMA", color: "bg-emerald-500 border-emerald-600", glowColor: "bg-emerald-400", frequency: 392.00, shadowClass: "shadow-[0_0_20px_rgba(16,185,129,0.5)]" }, // G4
  { id: 3, name: "DELTA", color: "bg-amber-400 border-amber-500", glowColor: "bg-amber-300", frequency: 523.25, shadowClass: "shadow-[0_0_20px_rgba(245,158,11,0.5)]" }, // C5
  { id: 4, name: "EPSILON", color: "bg-purple-500 border-purple-600", glowColor: "bg-purple-400", frequency: 587.33, shadowClass: "shadow-[0_0_20px_rgba(168,85,247,0.5)]" }, // D5
  { id: 5, name: "ZETA", color: "bg-cyan-400 border-cyan-500", glowColor: "bg-cyan-300", frequency: 659.25, shadowClass: "shadow-[0_0_20px_rgba(6,182,212,0.5)]" }  // E5
];

export default function PolaSuaraPage() {
  const updateGameProgress = useStore((state) => state.updateGameProgress);

  const [playing, setPlaying] = useState(false);
  const [selectedMode, setSelectedMode] = useState<"daily" | "random" | null>(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState<"easy" | "medium" | "hard" | null>(null);

  const [sequence, setSequence] = useState<number[]>([]);
  const [userSequence, setUserSequence] = useState<number[]>([]);
  const [activeNode, setActiveNode] = useState<number | null>(null);
  const [isPlayingPattern, setIsPlayingPattern] = useState(false);
  
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [level, setLevel] = useState(1);
  const [targetLevel, setTargetLevel] = useState(5); // Reach sequence length target to win

  const [gameOver, setGameOver] = useState(false);
  const [gameWon, setGameWon] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const getNodes = () => {
    return selectedDifficulty === "hard" ? NODES_DATA : NODES_DATA.slice(0, 4);
  };

  const getDifficultyXP = () => {
    if (selectedDifficulty === "hard") return 150;
    if (selectedDifficulty === "medium") return 100;
    return 50;
  };

  const playOscillatorNode = (freq: number) => {
    if (getMuteState()) return;
    try {
      const audioCtx = getAudioContext();
      if (!audioCtx) return;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      
      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.4);
      
      osc.start(audioCtx.currentTime);
      osc.stop(audioCtx.currentTime + 0.4);
    } catch (e) {
      console.error(e);
    }
  };

  // Trigger computer display pattern sequence
  const playPattern = (targetSeq: number[]) => {
    setIsPlayingPattern(true);
    let i = 0;
    
    const interval = setInterval(() => {
      const nodeId = targetSeq[i];
      const node = NODES_DATA.find(n => n.id === nodeId);
      
      if (node) {
        setActiveNode(nodeId);
        playOscillatorNode(node.frequency);
        
        setTimeout(() => {
          setActiveNode(null);
        }, 300);
      }

      i++;
      if (i >= targetSeq.length) {
        clearInterval(interval);
        setTimeout(() => {
          setIsPlayingPattern(false);
          setUserSequence([]);
        }, 400);
      }
    }, 600);
  };

  const initGame = (mode: "daily" | "random", diff: "easy" | "medium" | "hard") => {
    playReveal();
    setScore(0);
    setLives(3);
    setLevel(1);
    setGameOver(false);
    setGameWon(false);
    setIsModalOpen(false);
    setPlaying(true);

    const target = diff === "easy" ? 5 : diff === "medium" ? 7 : 9;
    setTargetLevel(target);

    // Initial sequence of length 2
    const totalNodes = diff === "hard" ? 6 : 4;
    const firstSeq = [
      Math.floor(Math.random() * totalNodes),
      Math.floor(Math.random() * totalNodes)
    ];

    setSequence(firstSeq);
    setTimeout(() => {
      playPattern(firstSeq);
    }, 600);
  };

  const handleNodeClick = (nodeId: number) => {
    if (isPlayingPattern || gameOver || gameWon) return;

    const node = NODES_DATA.find(n => n.id === nodeId);
    if (!node) return;

    // Flash & Play Sound
    setActiveNode(nodeId);
    playOscillatorNode(node.frequency);
    setTimeout(() => {
      setActiveNode(null);
    }, 150);

    const nextUserSeq = [...userSequence, nodeId];
    setUserSequence(nextUserSeq);

    // Check Match
    const currentIdx = nextUserSeq.length - 1;
    if (nodeId !== sequence[currentIdx]) {
      // WRONG STEP!
      playError();
      const remainingLives = lives - 1;
      setLives(remainingLives);
      
      if (remainingLives <= 0) {
        // Lose
        setGameOver(true);
        setGameWon(false);
        setIsModalOpen(true);
      } else {
        // Visual indicator and Replay current pattern
        setIsPlayingPattern(true);
        setTimeout(() => {
          playPattern(sequence);
        }, 800);
      }
      return;
    }

    // Correct step!
    if (nextUserSeq.length === sequence.length) {
      // Completed current pattern successfully
      const currentLevel = level + 1;
      setScore(prev => prev + level * 50);

      if (level >= targetLevel) {
        // Game Win!
        setTimeout(() => {
          playSuccess();
          setGameWon(true);
          setGameOver(true);
          setIsModalOpen(true);
          const xp = getDifficultyXP();
          updateGameProgress("pola-suara", xp, true);
        }, 400);
      } else {
        setLevel(currentLevel);
        // Add new random node to sequence
        const totalNodes = selectedDifficulty === "hard" ? 6 : 4;
        const nextSequence = [...sequence, Math.floor(Math.random() * totalNodes)];
        setSequence(nextSequence);

        setTimeout(() => {
          playPattern(nextSequence);
        }, 1000);
      }
    }
  };

  const handleExit = () => {
    playClick();
    setPlaying(false);
    setSelectedMode(null);
    setSelectedDifficulty(null);
    setSequence([]);
  };

  const nodes = getNodes();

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
                    <Volume2 className="w-8 h-8 text-[#00E5FF] animate-pulse" />
                  </div>
                  <h2 className="text-3xl font-black text-slate-800 tracking-tight">Pola Suara</h2>
                  <span className="text-[10px] font-black bg-blue-50 text-blue-500 border border-blue-100 rounded-full px-3 py-1 uppercase tracking-widest">
                    Auditory • Simon-Says Repeater
                  </span>
                </div>

                <div className="bg-slate-50 border border-slate-100 rounded-xl p-6 text-left space-y-4 max-w-md mx-auto">
                  <p className="text-sm text-slate-500 leading-relaxed">
                    Perhatikan kedipan frekuensi node audio-visual mainframe, lalu tiru urutan nadanya dengan presisi mutlak! Panjang pola melodi akan bertambah rumit pada setiap iterasi yang berhasil.
                  </p>
                </div>

                <Button 
                  onClick={() => {
                    playClick();
                    setPlaying(true);
                  }} 
                  className="w-full max-w-sm h-14 bg-slate-900 text-white rounded-xl font-bold tracking-wide hover:bg-slate-800 shadow-[0_10px_25px_rgba(0,0,0,0.1)] hover:-translate-y-0.5 transition-all cursor-pointer"
                >
                  Mulai Telemetri Suara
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
                gameName="Pola Suara"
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
                      <h2 className="text-lg font-black text-slate-800 tracking-tight">Pola Suara</h2>
                      <span className="text-[9px] font-bold text-[#00E5FF] tracking-widest uppercase">Target: Seq {level}/{targetLevel} ({selectedDifficulty})</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {/* Lives Counter */}
                    <div className="flex gap-1">
                      {Array.from({ length: 3 }).map((_, idx) => (
                        <Heart
                          key={idx}
                          className={`w-5 h-5 transition-colors duration-300 ${
                            idx < lives 
                              ? "text-red-500 fill-current" 
                              : "text-slate-200"
                          }`}
                        />
                      ))}
                    </div>
                    <div className="px-3 py-1.5 bg-slate-50 border border-slate-200/60 rounded-xl text-center shadow-inner">
                      <div className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Score</div>
                      <div className="text-sm font-black text-slate-700">{score}</div>
                    </div>
                  </div>
                </div>

                {/* Status Indicator */}
                <div className="text-center pt-2">
                  <span className={`text-xs font-black uppercase tracking-wider ${
                    isPlayingPattern 
                      ? "text-amber-500 animate-pulse" 
                      : "text-emerald-500"
                  }`}>
                    {isPlayingPattern ? "MEMUTAR POLA UTAMA..." : "SEKARANG GILIRAN ANDA!"}
                  </span>
                </div>

                {/* Nodes Panel Grid */}
                <div className="flex justify-center py-6">
                  <div className="bg-slate-900 p-8 rounded-3xl border border-slate-800 shadow-2xl relative max-w-sm w-full aspect-square flex items-center justify-center">
                    <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.15)_50%)] bg-[size:100%_4px] pointer-events-none rounded-3xl" />
                    
                    {/* Outer Circle Ring */}
                    <div 
                      className={`grid gap-5 w-full h-full ${
                        selectedDifficulty === "hard" ? "grid-cols-3" : "grid-cols-2"
                      }`}
                    >
                      {nodes.map((node) => {
                        const isActive = activeNode === node.id;
                        return (
                          <motion.button
                            key={node.id}
                            whileHover={{ scale: isPlayingPattern ? 1 : 1.05 }}
                            whileTap={{ scale: isPlayingPattern ? 1 : 0.95 }}
                            onClick={() => handleNodeClick(node.id)}
                            disabled={isPlayingPattern}
                            className={`rounded-2xl border-2 transition-all duration-200 select-none flex flex-col items-center justify-center p-4 relative cursor-pointer ${
                              isActive 
                                ? `${node.glowColor} border-white ${node.shadowClass} scale-105` 
                                : `${node.color} opacity-85 hover:opacity-100`
                            }`}
                          >
                            <span className="text-[9px] font-mono font-black text-white bg-black/40 px-2 py-0.5 rounded-full uppercase tracking-wider shadow-sm">
                              {node.name}
                            </span>
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="text-center text-[10px] text-slate-400 italic">
                  Gunakan visual kedipan warna dan frekuensi nada untuk membantu menghafal sequence!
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
        title={gameWon ? "Telemetri Suara Selesai!" : "Enkripsi Gagal"}
        subtitle="Audio Sequence Report"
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
              {gameWon ? "TELEMETRY_COMPLETE" : "SYS_LIVES_DEPLETED"}
            </h3>
            <p className="text-sm text-slate-500 max-w-sm mx-auto leading-relaxed">
              {gameWon 
                ? `Luar biasa! Anda berhasil mereplikasi pola melodi sepanjang ${targetLevel} nada pada tingkat ${selectedDifficulty} dengan total skor ${score}!`
                : `Sayang sekali. Daya lives Anda habis setelah salah meniru sequence nada. Coba dengarkan lebih teliti!`}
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
