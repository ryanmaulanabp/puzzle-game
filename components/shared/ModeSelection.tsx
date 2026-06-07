"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Calendar, Shuffle, ArrowLeft, ShieldCheck, ShieldAlert, Cpu } from "lucide-react";
import { GameMode, GameDifficulty } from "@/store/types";
import { playClick, playReveal } from "@/lib/sound";

interface ModeSelectionProps {
  onSelect: (mode: GameMode, difficulty?: GameDifficulty) => void;
  gameName: string;
  hasDifficulty?: boolean;
}

export function ModeSelection({ onSelect, gameName, hasDifficulty = false }: ModeSelectionProps) {
  const [selectedMode, setSelectedMode] = useState<GameMode | null>(null);

  const handleModeClick = (mode: GameMode) => {
    playReveal();
    if (hasDifficulty) {
      setSelectedMode(mode);
    } else {
      onSelect(mode);
    }
  };

  const handleDifficultyClick = (diff: GameDifficulty) => {
    playClick();
    if (selectedMode) {
      onSelect(selectedMode, diff);
    }
  };

  const handleBack = () => {
    playClick();
    setSelectedMode(null);
  };

  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <AnimatePresence mode="wait">
        {!selectedMode ? (
          <motion.div
            key="mode-selection"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, x: -20 }}
            className="w-full max-w-md"
          >
            <Card className="glass-panel border-[#00E5FF]/20 shadow-[0_20px_50px_rgba(0,229,255,0.06)] relative overflow-hidden">
              {/* High-tech border trim */}
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-400 to-[#00E5FF]" />
              
              <CardContent className="p-8 text-center space-y-8">
                <div className="space-y-2 relative">
                  <div className="w-12 h-12 mx-auto rounded-xl bg-[#00E5FF]/10 flex items-center justify-center border border-[#00E5FF]/20 mb-4 animate-pulse">
                    <Cpu className="w-6 h-6 text-[#00E5FF]" />
                  </div>
                  <h2 className="text-3xl font-black text-slate-800 tracking-tight">{gameName}</h2>
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Select Operation Interface</p>
                </div>
                
                <div className="grid gap-4">
                  <Button 
                    size="lg" 
                    variant="primary" 
                    className="w-full justify-start text-left h-20 px-6 gap-6 relative overflow-hidden group bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-xl shadow-md border-0"
                    onClick={() => handleModeClick('daily')}
                  >
                    <div className="bg-white/10 p-3 rounded-lg border border-white/20 group-hover:scale-105 transition-transform duration-300">
                      <Calendar className="w-6 h-6 text-[#00E5FF]" />
                    </div>
                    <div className="relative z-10">
                      <div className="font-black text-base tracking-wide flex items-center gap-2">
                        Daily Challenge
                        <span className="text-[9px] bg-[#00E5FF]/20 text-[#00E5FF] px-1.5 py-0.5 rounded font-black">ACTIVE</span>
                      </div>
                      <div className="text-white/60 text-xs font-normal mt-0.5">Satu modul puzzle sinkron harian</div>
                    </div>
                    {/* Glowing highlight strip */}
                    <div className="absolute top-0 right-0 w-1 h-full bg-[#00E5FF]" />
                  </Button>

                  <Button 
                    size="lg" 
                    variant="outline" 
                    className="w-full justify-start text-left h-20 px-6 gap-6 group hover:border-[#00E5FF]/40 hover:bg-[#00E5FF]/5 bg-white/50 border-slate-200/80 rounded-xl transition-all duration-300"
                    onClick={() => handleModeClick('random')}
                  >
                    <div className="bg-slate-100 group-hover:bg-[#00E5FF]/10 p-3 rounded-lg border border-slate-200/30 transition-colors">
                      <Shuffle className="w-6 h-6 text-slate-600 group-hover:text-[#00E5FF] transition-colors" />
                    </div>
                    <div>
                      <div className="font-black text-base text-slate-800 tracking-wide">Unlimited Random</div>
                      <div className="text-slate-400 text-xs font-normal mt-0.5">Latih modul puzzle tak terbatas</div>
                    </div>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ) : (
          <motion.div
            key="difficulty-selection"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="w-full max-w-md"
          >
            <Card className="glass-panel border-[#00E5FF]/20 shadow-[0_20px_50px_rgba(0,229,255,0.06)] relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-400 to-[#00E5FF]" />
              
              <CardContent className="p-8 text-center space-y-8">
                <div className="relative">
                  <button 
                    onClick={handleBack} 
                    className="absolute left-0 top-1 text-slate-400 hover:text-slate-900 transition-colors"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  <h2 className="text-2xl font-black text-slate-800 tracking-tight">Security Levels</h2>
                  <p className="text-xs text-[#00E5FF] font-bold tracking-widest uppercase mt-2">{selectedMode} Mode Configuration</p>
                </div>
                
                <div className="grid gap-3">
                  <Button 
                    variant="outline" 
                    className="h-16 text-base font-black tracking-wide hover:border-emerald-400 hover:bg-emerald-50/50 hover:text-emerald-600 bg-white/50 border-slate-200 rounded-xl transition-all duration-300 flex items-center justify-between px-6"
                    onClick={() => handleDifficultyClick('easy')}
                  >
                    <span className="flex items-center gap-3">
                      <ShieldCheck className="w-5 h-5 text-emerald-500" />
                      Low Threat (Easy)
                    </span>
                    <span className="text-[10px] bg-emerald-500/10 text-emerald-600 px-2 py-0.5 rounded-full font-bold">1.0x XP</span>
                  </Button>

                  <Button 
                    variant="outline" 
                    className="h-16 text-base font-black tracking-wide hover:border-amber-400 hover:bg-amber-50/50 hover:text-amber-600 bg-white/50 border-slate-200 rounded-xl transition-all duration-300 flex items-center justify-between px-6"
                    onClick={() => handleDifficultyClick('medium')}
                  >
                    <span className="flex items-center gap-3">
                      <ShieldAlert className="w-5 h-5 text-amber-500" />
                      Medium Threat (Medium)
                    </span>
                    <span className="text-[10px] bg-amber-500/10 text-amber-600 px-2 py-0.5 rounded-full font-bold">1.5x XP</span>
                  </Button>

                  <Button 
                    variant="outline" 
                    className="h-16 text-base font-black tracking-wide hover:border-rose-400 hover:bg-rose-50/50 hover:text-rose-600 bg-white/50 border-slate-200 rounded-xl transition-all duration-300 flex items-center justify-between px-6"
                    onClick={() => handleDifficultyClick('hard')}
                  >
                    <span className="flex items-center gap-3">
                      <ShieldAlert className="w-5 h-5 text-rose-500 animate-pulse" />
                      High Threat (Hard)
                    </span>
                    <span className="text-[10px] bg-rose-500/10 text-rose-600 px-2 py-0.5 rounded-full font-bold">2.5x XP</span>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
