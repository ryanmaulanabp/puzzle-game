"use client";

import { GAMES_LIST } from "@/lib/constants";
import { Card, CardContent } from "@/components/ui/card";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { Play, Cpu, CheckCircle2, ShieldCheck, Terminal, Compass } from "lucide-react";
import { useStore } from "@/store/useStore";
import { useEffect, useState } from "react";
import { playClick } from "@/lib/sound";

// Group games by category
const groupedGames = GAMES_LIST.reduce((acc, game) => {
  if (!acc[game.category]) acc[game.category] = [];
  acc[game.category].push(game);
  return acc;
}, {} as Record<string, typeof GAMES_LIST>);

export default function Home() {
  const { totalScore, gamesProgress } = useStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleGameClick = () => {
    playClick();
  };

  const computedScore = mounted ? totalScore : 0;
  const progressList = mounted ? gamesProgress : {};

  // Compute ranks & levels
  const level = Math.floor(computedScore / 150) + 1;
  const completedCount = Object.values(progressList).filter(g => g.completed).length;

  return (
    <div className="space-y-12 pb-24">
      
      {/* Pristine Space Deck Telemetry Header */}
      <header className="text-center max-w-3xl mx-auto pt-6 space-y-4">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, type: "spring" }}
          className="space-y-3"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#00E5FF]/10 border border-[#00E5FF]/20 text-[#00E5FF] rounded-full text-[10px] font-black uppercase tracking-widest animate-pulse">
            <Cpu className="w-3.5 h-3.5" /> Space-Deck Mainframe v1.0
          </div>
          
          <h1 className="text-5xl md:text-6xl font-black tracking-tight text-slate-900 leading-tight">
            Portal<span className="text-[#00E5FF] holo-glow">Sains</span>
          </h1>
          <p className="text-lg text-slate-500 font-medium max-w-xl mx-auto leading-relaxed">
            Koleksi modul puzzle interaktif berteknologi tinggi untuk melatih kognisi, logika, dan analisis spasial Anda.
          </p>
        </motion.div>
      </header>

      {/* Dynamic Player Status Panel */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15, duration: 0.5 }}
        className="max-w-4xl mx-auto"
      >
        <div className="glass-panel border-[#00E5FF]/20 rounded-3xl p-6 md:p-8 shadow-[0_20px_50px_rgba(0,229,255,0.04)] relative overflow-hidden grid grid-cols-1 sm:grid-cols-3 gap-6 items-center">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-400 to-[#00E5FF]" />
          
          <div className="text-center sm:text-left space-y-1">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5 justify-center sm:justify-start">
              <Terminal className="w-3.5 h-3.5 text-[#00E5FF]" /> COGNITIVE STANDING
            </span>
            <div className="text-2xl font-black text-slate-800">LEVEL {level}</div>
            <div className="text-xs text-slate-400 font-bold">Deck Officer Cadet</div>
          </div>

          <div className="text-center space-y-1">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5 justify-center">
              <ShieldCheck className="w-3.5 h-3.5 text-[#00E5FF]" /> OVERALL POINTS
            </span>
            <div className="text-3xl font-black text-[#00E5FF] holo-glow">{computedScore.toLocaleString()} <span className="text-xs text-slate-400 font-black">XP</span></div>
            <div className="text-xs text-slate-400 font-bold">Accumulated Experience</div>
          </div>

          <div className="text-center sm:text-right space-y-1">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5 justify-center sm:justify-end">
              <Compass className="w-3.5 h-3.5 text-[#00E5FF]" /> DECIPHERED NODES
            </span>
            <div className="text-2xl font-black text-slate-800">
              {completedCount} / {GAMES_LIST.length}
            </div>
            <div className="text-xs text-slate-400 font-bold">Modules Completed</div>
          </div>
        </div>
      </motion.div>

      {/* Games list sorted by Categories */}
      <div className="space-y-16 max-w-7xl mx-auto">
        {Object.entries(groupedGames).map(([category, games], categoryIndex) => (
          <div key={category} className="space-y-6">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: categoryIndex * 0.1, duration: 0.5 }}
              className="flex items-center gap-4"
            >
              <h2 className="text-2xl font-black text-slate-800 tracking-tight">{category}</h2>
              <div className="h-px bg-slate-200/80 flex-1" />
              <span className="text-[9px] font-black bg-slate-100 text-slate-400 border border-slate-200/50 rounded-full px-2 py-0.5 uppercase tracking-widest">
                {games.length} Modules
              </span>
            </motion.div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {games.map((game, index) => {
                const isCompleted = progressList[game.id]?.completed;
                const highscore = progressList[game.id]?.score || 0;

                return (
                  <Link key={game.id} href={game.href} onClick={handleGameClick}>
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: (categoryIndex * 0.1) + (index * 0.04), type: "spring", stiffness: 180 }}
                      className="h-full"
                    >
                      <Card className="glass-panel glass-panel-hover h-full flex flex-col justify-between group cursor-pointer border-[#00E5FF]/10 overflow-hidden relative">
                        {/* Interactive border glow for solved items */}
                        {isCompleted && (
                          <div className="absolute top-0 right-0 w-2 h-2 rounded-bl-lg bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                        )}

                        <CardContent className="p-6 flex flex-col h-full justify-between">
                          <div>
                            <div className="w-12 h-12 rounded-xl bg-slate-50 shadow-inner border border-slate-200/50 flex items-center justify-center mb-5 group-hover:bg-[#00E5FF]/10 group-hover:border-[#00E5FF]/30 transition-all duration-300 transform group-hover:scale-105">
                              <game.icon className="w-6 h-6 text-slate-500 group-hover:text-[#00E5FF] transition-colors" />
                            </div>
                            
                            <h3 className="text-lg font-black text-slate-800 mb-1 group-hover:text-slate-900 transition-colors flex items-center gap-1.5 justify-between">
                              {game.name}
                              {isCompleted && (
                                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                              )}
                            </h3>
                            
                            <p className="text-xs text-slate-400 font-medium leading-relaxed">
                              {isCompleted 
                                ? `Sandi modul terpecahkan! Skor Tertinggi Anda.` 
                                : `Hubungkan modul dekripsi logika spasial ${game.name}.`}
                            </p>
                          </div>
                          
                          <div className="flex items-center justify-between mt-6 pt-4 border-t border-slate-100/80">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest group-hover:text-[#00E5FF] transition-colors">
                              {isCompleted ? `REPLAY [${highscore} XP]` : "ENGAGE MODULE"}
                            </span>
                            <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-slate-50 text-slate-400 group-hover:bg-[#00E5FF] group-hover:text-white border border-slate-200/50 group-hover:border-transparent transition-all duration-300 transform group-hover:rotate-12 shadow-sm">
                              <Play className="w-3.5 h-3.5 ml-0.5 fill-current" />
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
