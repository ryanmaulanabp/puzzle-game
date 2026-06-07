"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Cpu, Terminal, ArrowLeft, RotateCcw, CheckCircle, ShieldCheck } from "lucide-react";
import { playClick, playReveal, playSuccess, playError } from "@/lib/sound";
import { useStore } from "@/store/useStore";
import { ModeSelection } from "./ModeSelection";
import { seededRandom, getDailySeed } from "@/lib/seededRandom";

interface CyberDecryptionConsoleProps {
  gameName: string;
  gameId: string;
  category: string;
}

interface DecryptionNode {
  id: number;
  num: number;
  row: number;
  col: number;
  status: "idle" | "active" | "solved" | "error";
}

export function CyberDecryptionConsole({ gameName, gameId, category }: CyberDecryptionConsoleProps) {
  const updateGameProgress = useStore((state) => state.updateGameProgress);
  
  const [playing, setPlaying] = useState(false);
  const [selectedMode, setSelectedMode] = useState<"daily" | "random" | null>(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState<"easy" | "medium" | "hard" | null>(null);
  const [nodes, setNodes] = useState<DecryptionNode[]>([]);
  const [currentNum, setCurrentNum] = useState(1);
  const [status, setStatus] = useState<"decryption" | "hacking" | "solved" | "failed">("decryption");
  const [logs, setLogs] = useState<string[]>([]);
  const [attempts, setAttempts] = useState(0);

  const addLog = (msg: string) => {
    setLogs((prev) => [msg, ...prev.slice(0, 4)]);
  };

  const initHackingGameWithParams = (mode: "daily" | "random", diff: "easy" | "medium" | "hard") => {
    playReveal();
    setPlaying(true);
    setCurrentNum(1);
    setStatus("hacking");
    setAttempts((a) => a + 1);

    const generatedNodes: DecryptionNode[] = [];
    const gridSize = 4;
    const positions = new Set<string>();

    const nodeCount = diff === "hard" ? 9 : diff === "medium" ? 7 : 5;
    const useRng = mode === "daily";
    const randFn = useRng ? seededRandom(getDailySeed() + "-" + gameId + "-" + diff) : Math.random;

    for (let i = 1; i <= nodeCount; i++) {
      let r, c, posKey;
      do {
        r = Math.floor(randFn() * gridSize);
        c = Math.floor(randFn() * gridSize);
        posKey = `${r}-${c}`;
      } while (positions.has(posKey));

      positions.add(posKey);
      generatedNodes.push({
        id: i,
        num: i,
        row: r,
        col: c,
        status: "idle",
      });
    }

    setNodes(generatedNodes);
    setLogs([]);
    addLog("CONSTRUCTING QUANTUM LATTICE MATRIX...");
    addLog(`DECRYPTION ACCESS ATTEMPT #${attempts + 1}`);
  };

  const initHackingGame = () => {
    if (selectedMode && selectedDifficulty) {
      initHackingGameWithParams(selectedMode, selectedDifficulty);
    }
  };

  const handleNodeClick = (node: DecryptionNode) => {
    if (status !== "hacking" || node.status === "solved") return;

    if (node.num === currentNum) {
      // Correct node clicked
      playClick();
      setNodes((prev) =>
        prev.map((n) => (n.id === node.id ? { ...n, status: "solved" } : n))
      );
      addLog(`NODE [${node.num}] ONLINE - ALIGNED.`);
      
      const nextNum = currentNum + 1;
      const nodeCount = selectedDifficulty === "hard" ? 9 : selectedDifficulty === "medium" ? 7 : 5;
      
      if (nextNum > nodeCount) {
        // Hacking Complete!
        playSuccess();
        setStatus("solved");
        addLog("SYSTEM DECRYPTED - DATA CONGRUENCE LOCKED!");
        const scoreReward = selectedDifficulty === "hard" ? 150 : selectedDifficulty === "medium" ? 100 : 50;
        updateGameProgress(gameId, scoreReward, true);
      } else {
        setCurrentNum(nextNum);
      }
    } else {
      // Incorrect node clicked
      playError();
      setNodes((prev) =>
        prev.map((n) =>
          n.id === node.id ? { ...n, status: "error" } : { ...n, status: "idle" }
        )
      );
      addLog(`MISTACK ALIGNMENT ERROR AT NODE [${node.num}]!`);
      addLog("LATTICE RESETTING...");
      
      // Reset sequence
      setTimeout(() => {
        setNodes((prev) =>
          prev.map((n) => ({ ...n, status: "idle" }))
        );
        setCurrentNum(1);
      }, 500);
    }
  };

  const handleExit = () => {
    playClick();
    setPlaying(false);
    setSelectedMode(null);
    setSelectedDifficulty(null);
    setStatus("decryption");
  };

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
                  <div className="w-16 h-16 mx-auto rounded-2xl bg-slate-50 flex items-center justify-center border border-slate-200/50 shadow-inner group">
                    <Cpu className="w-8 h-8 text-[#00E5FF] animate-pulse" />
                  </div>
                  <h2 className="text-3xl font-black text-slate-800 tracking-tight">{gameName}</h2>
                  <span className="text-[10px] font-black bg-blue-50 text-blue-500 border border-blue-100 rounded-full px-3 py-1 uppercase tracking-widest">
                    {category} • Interface Module
                  </span>
                </div>

                <div className="bg-slate-50 border border-slate-100 rounded-xl p-6 text-left space-y-4 max-w-md mx-auto relative overflow-hidden">
                  <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                    <Terminal className="w-4 h-4 text-[#00E5FF]" /> OVERRIDE LOGISTICS
                  </h3>
                  <p className="text-sm text-slate-500 leading-relaxed">
                    Sistem mengenkripsi modul <strong>{gameName}</strong> untuk keamanan mainframe. Selesaikan kalibrasi node berurutan untuk memecahkan sandi data dan mentransfer data latihan ke portal Anda.
                  </p>
                  <div className="text-[10px] font-mono text-slate-400 border-t border-slate-200/50 pt-3">
                    STATUS: LOCKED // SYS_READY_FOR_OVERRIDE
                  </div>
                </div>

                <Button 
                  onClick={() => {
                    playClick();
                    setPlaying(true);
                  }} 
                  className="w-full max-w-sm h-14 bg-slate-900 text-white rounded-xl font-bold tracking-wide hover:bg-slate-800 shadow-[0_10px_25px_rgba(0,0,0,0.1)] hover:-translate-y-0.5 transition-all animate-pulse"
                >
                  Otorisasi Override Dekripsi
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
                gameName={gameName}
                hasDifficulty={true}
                onSelect={(mode, diff) => {
                  setSelectedMode(mode as "daily" | "random");
                  setSelectedDifficulty(diff as "easy" | "medium" | "hard" || "easy");
                  initHackingGameWithParams(mode as "daily" | "random", (diff as "easy" | "medium" | "hard") || "easy");
                }}
              />
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="hacking-console"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
          >
            <Card className="glass-panel border-[#00E5FF]/20 shadow-[0_24px_60px_rgba(0,229,255,0.06)] overflow-hidden relative">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-400 to-[#00E5FF]" />
              
              <CardContent className="p-6 md:p-8 space-y-6">
                {/* Console Header */}
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-3">
                    <button 
                      onClick={handleExit} 
                      className="text-slate-400 hover:text-slate-900 transition-colors p-1"
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div>
                      <h2 className="text-lg font-black text-slate-800 tracking-tight">{gameName} Override</h2>
                      <span className="text-[9px] font-bold text-[#00E5FF] tracking-widest uppercase">Decryption Core Active ({selectedDifficulty})</span>
                    </div>
                  </div>

                  <div className="px-3 py-1 bg-slate-50 border border-slate-200/60 rounded-lg text-[10px] font-black text-slate-500 uppercase tracking-widest">
                    Attempts: {attempts}
                  </div>
                </div>

                {/* Sub-State Overlay or Gameplay Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                  
                  {/* Left Column: Cyber Grid Hacking Lattice */}
                  <div className="flex justify-center">
                    <div className="bg-slate-900 p-4 rounded-2xl shadow-inner border border-slate-800 relative w-64 h-64 flex items-center justify-center">
                      <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%)] bg-[size:100%_4px] pointer-events-none" />
                      
                      <AnimatePresence mode="wait">
                        {status === "solved" ? (
                          <motion.div 
                            key="success"
                            initial={{ scale: 0.8, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            className="text-center space-y-3 flex flex-col items-center justify-center z-10"
                          >
                            <CheckCircle className="w-16 h-16 text-[#00E5FF] drop-shadow-[0_0_10px_rgba(0,229,255,0.4)] animate-bounce" />
                            <div className="text-white font-black text-sm tracking-widest">SYS_DECRYPTED</div>
                            <div className="text-slate-400 text-xs">
                              +{selectedDifficulty === "hard" ? 150 : selectedDifficulty === "medium" ? 100 : 50} XP RECORDED
                            </div>
                          </motion.div>
                        ) : (
                          <motion.div 
                            key="grid"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="grid grid-cols-4 grid-rows-4 gap-3 w-full h-full"
                          >
                            {Array.from({ length: 16 }).map((_, idx) => {
                              const r = Math.floor(idx / 4);
                              const c = idx % 4;
                              const node = nodes.find((n) => n.row === r && n.col === c);

                              if (!node) {
                                return (
                                  <div 
                                    key={idx} 
                                    className="border border-slate-800/40 rounded-full flex items-center justify-center w-full h-full bg-slate-950/20"
                                  />
                                );
                              }

                              let nodeStyle = "border-slate-700 bg-slate-800 text-slate-400";
                              if (node.status === "solved") {
                                nodeStyle = "border-[#00E5FF] bg-[#00E5FF]/20 text-[#00E5FF] shadow-[0_0_15px_rgba(0,229,255,0.3)]";
                              } else if (node.status === "error") {
                                nodeStyle = "border-red-500 bg-red-500/20 text-red-500 shadow-[0_0_15px_rgba(239,68,68,0.3)]";
                              }

                              return (
                                <motion.button
                                  key={idx}
                                  whileHover={{ scale: 1.05 }}
                                  whileTap={{ scale: 0.95 }}
                                  onClick={() => handleNodeClick(node)}
                                  className={`rounded-full border-2 text-xs font-black flex items-center justify-center transition-all ${nodeStyle} w-full h-full cursor-pointer`}
                                >
                                  {node.status === "solved" ? "✓" : node.num}
                                </motion.button>
                              );
                            })}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>

                  {/* Right Column: Console Log Feed & Targets */}
                  <div className="flex flex-col h-full justify-between gap-4">
                    <div className="space-y-2">
                      <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Target Alignment Sequence</div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {Array.from({ length: selectedDifficulty === "hard" ? 9 : selectedDifficulty === "medium" ? 7 : 5 }).map((_, i) => {
                          const n = i + 1;
                          return (
                            <div 
                              key={n} 
                              className={`w-8 h-8 rounded-lg flex items-center justify-center border font-black text-xs transition-colors
                                ${n < currentNum || status === "solved" 
                                  ? "bg-[#00E5FF]/10 border-[#00E5FF]/30 text-[#00E5FF]" 
                                  : n === currentNum && status === "hacking"
                                  ? "bg-slate-100 border-[#00E5FF] text-slate-800 animate-pulse" 
                                  : "bg-slate-50 border-slate-200 text-slate-400"
                                }`}
                            >
                              {n}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Active Log Box */}
                    <div className="bg-slate-900 rounded-xl p-4 font-mono text-[10px] text-[#00E5FF]/80 space-y-1.5 border border-slate-800 h-32 overflow-y-auto">
                      <div className="text-slate-500 border-b border-slate-800 pb-1 flex items-center justify-between">
                        <span>LATTICE_LOG_FEED</span>
                        <span className="w-1.5 h-3 bg-[#00E5FF]/60 animate-pulse" />
                      </div>
                      {logs.length === 0 ? (
                        <div className="text-slate-600">SYS READY. NO OVERRIDES REGISTERED.</div>
                      ) : (
                        logs.map((log, idx) => (
                          <div key={idx} className={log.includes("ERROR") ? "text-red-400" : ""}>
                            &gt; {log}
                          </div>
                        ))
                      )}
                    </div>

                    <div className="pt-2">
                      {status === "solved" ? (
                        <Button 
                          onClick={initHackingGame} 
                          className="w-full gap-2 border-[#00E5FF]/30 hover:border-[#00E5FF]/50 text-slate-800 rounded-xl h-12 bg-white border shadow-sm hover:bg-slate-50"
                        >
                          <RotateCcw className="w-4 h-4" /> Decrypt Another Module
                        </Button>
                      ) : (
                        <div className="text-[10px] text-slate-400 italic">
                          Panduan: Hubungkan node numerik berurutan 1 sampai {selectedDifficulty === "hard" ? 9 : selectedDifficulty === "medium" ? 7 : 5} untuk membobol enkripsi data.
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-4 flex justify-between items-center text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  <span>Interface: Command Line v4.0</span>
                  <span className="flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-500" /> SECURED
                  </span>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
