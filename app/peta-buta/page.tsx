"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ModeSelection } from "@/components/shared/ModeSelection";
import { Cpu, RotateCcw, ArrowLeft, ShieldCheck, Trophy, Sparkles, Volume2, Globe } from "lucide-react";
import { playClick, playReveal, playSuccess, playError } from "@/lib/sound";
import { useStore } from "@/store/useStore";
import { SpaceModal } from "@/components/shared/SpaceModal";

type Sector = {
  id: string;
  name: string;
  points: string; // SVG polygon points
  labelPos: { x: number; y: number };
};

const SECTORS: Sector[] = [
  { id: "centauri", name: "Alpha Centauri", points: "20,20 180,20 120,120 20,100", labelPos: { x: 70, y: 50 } },
  { id: "orion", name: "Orion Nebula", points: "180,20 380,20 380,140 120,120", labelPos: { x: 260, y: 70 } },
  { id: "pegasus", name: "Pegasus Galaxy", points: "380,20 480,20 480,180 380,140", labelPos: { x: 420, y: 80 } },
  { id: "andromeda", name: "Andromeda Hub", points: "20,100 120,120 140,240 20,240", labelPos: { x: 60, y: 170 } },
  { id: "cassiopeia", name: "Cassiopeia Void", points: "120,120 380,140 340,280 140,240", labelPos: { x: 240, y: 200 } },
  { id: "sirius", name: "Sirius Prime", points: "380,140 480,180 480,380 340,380", labelPos: { x: 410, y: 270 } },
  { id: "ursa", name: "Ursa Major Grid", points: "20,240 140,240 100,380 20,380", labelPos: { x: 60, y: 310 } },
  { id: "scorpius", name: "Scorpius Cluster", points: "140,240 340,280 340,380 100,380", labelPos: { x: 220, y: 320 } }
];

export default function PetaButaPage() {
  const updateGameProgress = useStore((state) => state.updateGameProgress);

  const [playing, setPlaying] = useState(false);
  const [selectedMode, setSelectedMode] = useState<"daily" | "random" | null>(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState<"easy" | "medium" | "hard" | null>(null);

  const [targets, setTargets] = useState<string[]>([]);
  const [currentTarget, setCurrentTarget] = useState<string>("");
  const [calibratedCount, setCalibratedCount] = useState(0);
  const [activeSectors, setActiveSectors] = useState<string[]>([]); // correctly calibrated sectors
  const [wrongSectorId, setWrongSectorId] = useState<string | null>(null);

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
    setCalibratedCount(0);
    setActiveSectors([]);
    setWrongSectorId(null);

    // Pick random target constellation sequences based on difficulty
    const targetSize = diff === "easy" ? 3 : diff === "hard" ? 6 : 4;
    const shuffled = [...SECTORS]
      .sort(() => Math.random() - 0.5)
      .slice(0, targetSize)
      .map(s => s.name);

    setTargets(shuffled);
    setCurrentTarget(shuffled[0]);
  };

  const handleSectorClick = (sector: Sector) => {
    if (gameOver) return;

    if (sector.name === currentTarget) {
      // CORRECT SECTOR CLICK
      playSuccess();
      const nextCalibrated = calibratedCount + 1;
      setCalibratedCount(nextCalibrated);
      setActiveSectors(prev => [...prev, sector.id]);
      setWrongSectorId(null);

      if (nextCalibrated >= targets.length) {
        // Complete game
        setTimeout(() => {
          setGameOver(true);
          setIsModalOpen(true);
          const xp = getDifficultyXP();
          updateGameProgress("peta-buta", xp, true);
        }, 500);
      } else {
        setCurrentTarget(targets[nextCalibrated]);
      }
    } else {
      // WRONG SECTOR CLICK
      playError();
      setWrongSectorId(sector.id);
      setTimeout(() => setWrongSectorId(null), 800);
    }
  };

  const handleExit = () => {
    playClick();
    setPlaying(false);
    setSelectedMode(null);
    setSelectedDifficulty(null);
    setTargets([]);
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
                    <Globe className="w-8 h-8 text-[#00E5FF] animate-pulse" />
                  </div>
                  <h2 className="text-3xl font-black text-slate-800 tracking-tight">Peta Buta</h2>
                  <span className="text-[10px] font-black bg-blue-50 text-blue-500 border border-blue-100 rounded-full px-3 py-1 uppercase tracking-widest">
                    Cognitive • Sector Calibration Quiz
                  </span>
                </div>

                <div className="bg-slate-50 border border-slate-100 rounded-xl p-6 text-left space-y-4 max-w-md mx-auto">
                  <p className="text-sm text-slate-500 leading-relaxed">
                    Sistem meminta Anda menyelaraskan koordinat rasi bintang/sektor galaksi pada peta buta navigasi mainframe. Klik wilayah/sektor rasi bintang target yang berkedip di panel atas dengan tepat!
                  </p>
                </div>

                <Button 
                  onClick={() => {
                    playClick();
                    setPlaying(true);
                  }} 
                  className="w-full max-w-sm h-14 bg-slate-900 text-white rounded-xl font-bold tracking-wide hover:bg-slate-800 shadow-[0_10px_25px_rgba(0,0,0,0.1)] hover:-translate-y-0.5 transition-all cursor-pointer"
                >
                  Mulai Navigasi Koordinat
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
                gameName="Peta Buta"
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
                      <h2 className="text-lg font-black text-slate-800 tracking-tight">Peta Buta</h2>
                      <span className="text-[9px] font-bold text-[#00E5FF] tracking-widest uppercase">Pencocokan Sektor: {calibratedCount}/{targets.length} Calibrated</span>
                    </div>
                  </div>
                </div>

                {/* Target Prompt Display Panel */}
                <div className="bg-[#00E5FF]/5 border border-[#00E5FF]/20 rounded-2xl p-5 text-center shadow-sm space-y-2.5 max-w-md mx-auto relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-blue-400 to-[#00E5FF]" />
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block animate-pulse">LOKASIKAN TARGET SEKTOR KOORDINAT BERIKUT:</span>
                  <p className="text-2xl font-black text-slate-800 tracking-wide uppercase font-mono">
                    {currentTarget || "DECRYPTION COMPLETE"}
                  </p>
                </div>

                {/* Blind Interactive SVG Map Star Chart */}
                <div className="flex items-center justify-center py-6">
                  <div className="bg-slate-950 p-6 rounded-3xl border border-slate-800 shadow-2xl relative max-w-lg w-full aspect-square">
                    <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.15)_50%)] bg-[size:100%_4px] pointer-events-none rounded-3xl" />
                    <div className="absolute inset-0 border border-[#00E5FF]/10 rounded-3xl pointer-events-none animate-pulse" />
                    
                    <svg className="w-full h-full select-none" viewBox="0 0 500 400">
                      {SECTORS.map(sector => {
                        const isActive = activeSectors.includes(sector.id);
                        const isWrong = wrongSectorId === sector.id;

                        return (
                          <g key={sector.id} onClick={() => handleSectorClick(sector)} className="cursor-pointer group">
                            <polygon
                              points={sector.points}
                              className={`transition-all duration-300 ${
                                isActive 
                                  ? "fill-cyan-500/25 stroke-cyan-400 stroke-2" 
                                  : isWrong 
                                  ? "fill-red-500/40 stroke-red-500 stroke-2"
                                  : "fill-slate-900/80 stroke-slate-800 hover:fill-slate-800/80 hover:stroke-[#00E5FF]/40"
                              }`}
                            />
                            
                            {/* Sector code identifier labels */}
                            <text
                              x={sector.labelPos.x}
                              y={sector.labelPos.y}
                              className={`font-mono text-[9px] font-black pointer-events-none transition-colors duration-300 ${
                                isActive 
                                  ? "fill-cyan-400" 
                                  : "fill-slate-600 group-hover:fill-slate-400"
                              }`}
                              textAnchor="middle"
                            >
                              {sector.id.toUpperCase()}
                            </text>
                          </g>
                        );
                      })}

                      {/* Dynamic Scan sweep radar line */}
                      <line x1="0" y1="200" x2="500" y2="200" stroke="#00E5FF" strokeWidth="1" opacity="0.12" className="animate-pulse" />
                    </svg>
                  </div>
                </div>

                <div className="text-center text-[10px] text-slate-400 italic">
                  Tip: Rasi bintang tersebar secara geografis. Cocokkan ID sektor kode dengan peta navigasi Anda!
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
        title="Peta Navigasi Terkalibrasi!"
        subtitle="Blind Map Calibration Report"
      >
        <div className="text-center space-y-6 py-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-slate-50 border flex items-center justify-center shadow-inner">
            <ShieldCheck className="w-8 h-8 text-[#00E5FF] animate-bounce" />
          </div>

          <div className="space-y-2">
            <h3 className="text-2xl font-black text-slate-800">
              STAR_CHART_LOCK_OK
            </h3>
            <p className="text-sm text-slate-500 max-w-sm mx-auto leading-relaxed">
              Luar biasa! Koordinat buta seluruh {targets.length} rasi bintang tingkat {selectedDifficulty} berhasil diselaraskan dengan sempurna!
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
