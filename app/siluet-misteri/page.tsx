"use client";

import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ModeSelection } from "@/components/shared/ModeSelection";
import { Cpu, RotateCcw, ArrowLeft, ShieldCheck, Trophy, Sparkles, User, AlertTriangle } from "lucide-react";
import { playClick, playReveal, playSuccess, playError } from "@/lib/sound";
import { useStore } from "@/store/useStore";
import { SpaceModal } from "@/components/shared/SpaceModal";

type SilhouetteType = "roket" | "astronot" | "ufo";

type StageConfig = {
  type: SilhouetteType;
  name: string;
  options: string[];
  correct: string;
  targetFocus: number;
  targetContrast: number;
  targetFrequency: number;
  tolerance: number;
};

const STAGES: Record<"easy" | "medium" | "hard", StageConfig> = {
  easy: {
    type: "roket",
    name: "Roket Pendorong",
    options: ["Kapsul Ruang Angkasa", "Roket Pendorong", "Satelit Telemetri", "Stasiun Orbit"],
    correct: "Roket Pendorong",
    targetFocus: 75,
    targetContrast: 45,
    targetFrequency: 60,
    tolerance: 10 // Wide tolerance (±10%)
  },
  medium: {
    type: "astronot",
    name: "Astronot EVA",
    options: ["Unit Robotik", "Astronot EVA", "Makhluk Asing", "Satelit Voyager"],
    correct: "Astronot EVA",
    targetFocus: 30,
    targetContrast: 80,
    targetFrequency: 50,
    tolerance: 5 // Medium tolerance (±5%)
  },
  hard: {
    type: "ufo",
    name: "UFO (Piring Terbang)",
    options: ["UFO (Piring Terbang)", "Satelit Cuaca", "Stasiun ISS", "Teleskop Hubble"],
    correct: "UFO (Piring Terbang)",
    targetFocus: 85,
    targetContrast: 25,
    targetFrequency: 75,
    tolerance: 2 // Tight tolerance (±2%)
  }
};

export default function SiluetMisteriPage() {
  const updateGameProgress = useStore((state) => state.updateGameProgress);

  const [playing, setPlaying] = useState(false);
  const [selectedMode, setSelectedMode] = useState<"daily" | "random" | null>(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState<"easy" | "medium" | "hard" | null>(null);

  // Quantum slider parameters
  const [focus, setFocus] = useState<number>(50);
  const [contrast, setContrast] = useState<number>(50);
  const [frequency, setFrequency] = useState<number>(50);

  const [gameOver, setGameOver] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string>("");

  const hasPlayedLockSound = useRef<boolean>(false);

  const currentStage = selectedDifficulty ? STAGES[selectedDifficulty] : null;

  // Calculate deviation deltas
  const focusDelta = currentStage ? Math.abs(focus - currentStage.targetFocus) : 0;
  const contrastDelta = currentStage ? Math.abs(contrast - currentStage.targetContrast) : 0;
  const freqDelta = currentStage ? Math.abs(frequency - currentStage.targetFrequency) : 0;

  // Sinyal locked status
  const isSignalLocked = currentStage 
    ? focusDelta <= currentStage.tolerance &&
      contrastDelta <= currentStage.tolerance &&
      freqDelta <= currentStage.tolerance
    : false;

  useEffect(() => {
    if (isSignalLocked && !hasPlayedLockSound.current && !gameOver) {
      hasPlayedLockSound.current = true;
      // Play a soft click or alert sound if signal gets locked
      playClick();
    } else if (!isSignalLocked) {
      hasPlayedLockSound.current = false;
    }
  }, [isSignalLocked, gameOver]);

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
    setErrorMessage("");
    hasPlayedLockSound.current = false;

    // Reset sliders to neutral 50
    setFocus(50);
    setContrast(50);
    setFrequency(50);
  };

  const handleGuess = (answer: string) => {
    if (!currentStage || gameOver) return;

    if (answer === currentStage.correct) {
      playSuccess();
      setGameOver(true);
      setTimeout(() => {
        setIsModalOpen(true);
        const xp = getDifficultyXP();
        updateGameProgress("siluet-misteri", xp, true);
      }, 500);
    } else {
      playError();
      setErrorMessage("LOGIKA DEKRIPSI GAGAL: Objek tidak cocok dengan tanda radiasi siluet!");
      setTimeout(() => setErrorMessage(""), 3000);
    }
  };

  const handleExit = () => {
    playClick();
    setPlaying(false);
    setSelectedMode(null);
    setSelectedDifficulty(null);
  };

  // Render vector silhouette SVG
  const renderSilhouette = (type: SilhouetteType) => {
    switch (type) {
      case "roket":
        return (
          <svg viewBox="0 0 100 100" className="w-36 h-36 fill-slate-800 stroke-slate-600 stroke-[0.5]">
            <path d="M50,10 C50,10 65,35 65,65 C65,75 60,85 50,85 C40,85 35,75 35,65 C35,35 50,10 50,10 Z" />
            <path d="M35,60 C25,65 20,78 20,85 C30,85 35,78 35,72" />
            <path d="M65,60 C75,65 80,78 80,85 C70,85 65,78 65,72" />
            <circle cx="50" cy="45" r="4.5" fill="white" />
          </svg>
        );
      case "astronot":
        return (
          <svg viewBox="0 0 100 100" className="w-36 h-36 fill-slate-800 stroke-slate-600 stroke-[0.5]">
            <circle cx="50" cy="42" r="21" />
            <rect x="34" y="31" width="32" height="18" rx="6" fill="white" />
            <path d="M25,85 C25,70 35,62 50,62 C65,62 75,70 75,85 L25,85 Z" />
            <rect x="42" y="69" width="16" height="9" rx="2" fill="white" />
          </svg>
        );
      case "ufo":
        return (
          <svg viewBox="0 0 100 100" className="w-36 h-36 fill-slate-800 stroke-slate-600 stroke-[0.5]">
            <path d="M30,50 C30,30 70,30 70,50 Z" />
            <ellipse cx="50" cy="54" rx="38" ry="11" />
            <circle cx="50" cy="42" r="4" fill="white" />
            <path d="M40,65 L22,90 L78,90 L60,65 Z" fill="white" opacity="0.15" />
          </svg>
        );
    }
  };

  // Filter effect params
  const blurVal = Math.min(25, focusDelta * 0.4);
  const contrastVal = Math.max(10, 100 + (contrast - (currentStage?.targetContrast || 50)) * 2);
  const opacityVal = Math.max(0.15, (100 - freqDelta * 1.5) / 100);

  return (
    <div className="max-w-4xl mx-auto py-8 px-4">
      {/* Dynamic SVG Hologram Distortion Filter definitions */}
      {currentStage && (
        <svg style={{ position: "absolute", width: 0, height: 0 }}>
          <defs>
            <filter id="hologram-turb">
              {/* Noise frequency is affected by wavelength delta */}
              <feTurbulence 
                type="fractalNoise" 
                baseFrequency={0.01 + freqDelta * 0.012} 
                numOctaves="2" 
                result="noise" 
              />
              {/* Displacement distance is scaled by focus offset */}
              <feDisplacementMap 
                in="SourceGraphic" 
                in2="noise" 
                scale={focusDelta * 0.85} 
                xChannelSelector="R" 
                yChannelSelector="G" 
              />
            </filter>
          </defs>
        </svg>
      )}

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
                    <User className="w-8 h-8 text-[#00E5FF] animate-pulse" />
                  </div>
                  <h2 className="text-3xl font-black text-slate-800 tracking-tight">Siluet Misteri</h2>
                  <span className="text-[10px] font-black bg-blue-50 text-blue-500 border border-blue-100 rounded-full px-3 py-1 uppercase tracking-widest">
                    Trivia • Quantum Focus Calibration
                  </span>
                </div>

                <div className="bg-slate-50 border border-slate-100 rounded-xl p-6 text-left space-y-4 max-w-md mx-auto">
                  <p className="text-sm text-slate-500 leading-relaxed">
                    Kalibrasikan penerima citra satelit kuantum dengan menggeser parameter fokus, kontras, dan frekuensi gelombang untuk menstabilkan gambar objek misterius, lalu tebak identitas siluet tersebut secara tepat!
                  </p>
                </div>

                <Button 
                  onClick={() => {
                    playClick();
                    setPlaying(true);
                  }} 
                  className="w-full max-w-sm h-14 bg-slate-900 text-white rounded-xl font-bold tracking-wide hover:bg-slate-800 shadow-[0_10px_25px_rgba(0,0,0,0.1)] hover:-translate-y-0.5 transition-all cursor-pointer"
                >
                  Mulai Kalibrasi Satelit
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
                gameName="Siluet Misteri"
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
                      <h2 className="text-lg font-black text-slate-800 tracking-tight">Siluet Misteri</h2>
                      <span className="text-[9px] font-bold text-[#00E5FF] tracking-widest uppercase">Misi Satelit ({selectedDifficulty})</span>
                    </div>
                  </div>
                </div>

                {/* Main Content Layout */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center py-4">
                  
                  {/* Left Column: Hologram viewscreen */}
                  <div className="flex flex-col items-center justify-center space-y-4">
                    <div className={`w-64 h-64 rounded-full border-2 transition-all flex items-center justify-center relative overflow-hidden bg-slate-950 ${
                      isSignalLocked
                        ? "border-emerald-500 shadow-[0_0_25px_rgba(16,185,129,0.3)] bg-emerald-950/5"
                        : "border-[#00E5FF]/25 shadow-inner"
                    }`}>
                      {/* Scanline CRT noise overlay */}
                      <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.2)_50%)] bg-[size:100%_4px] pointer-events-none z-10" />
                      
                      {/* Grid screen telemetry overlay */}
                      <div className="absolute inset-0 opacity-15 bg-[linear-gradient(to_right,#00E5FF_1px,transparent_1px),linear-gradient(to_bottom,#00E5FF_1px,transparent_1px)] bg-[size:20px_20px] pointer-events-none" />

                      {/* Display silhouette vector with filters applied */}
                      {currentStage && (
                        <div 
                          style={{
                            filter: `url(#hologram-turb) blur(${blurVal}px) contrast(${contrastVal}%)`,
                            opacity: opacityVal,
                            transition: "filter 0.15s ease-out, opacity 0.15s ease-out"
                          }}
                          className="transform transition-transform duration-300"
                        >
                          {renderSilhouette(currentStage.type)}
                        </div>
                      )}

                      {/* Status display ticker */}
                      <div className="absolute bottom-4 left-0 w-full text-center z-15">
                        <span className={`text-[9px] font-mono font-black uppercase tracking-wider px-2 py-0.5 rounded border ${
                          isSignalLocked
                            ? "bg-emerald-50/10 border-emerald-500 text-emerald-400 animate-pulse"
                             : "bg-slate-900/60 border-slate-800 text-slate-400"
                        }`}>
                          {isSignalLocked ? "SINYAL TERKUNCI ✓" : "MENCARI TRANSDUSER..."}
                        </span>
                      </div>
                    </div>

                    <div className="text-center font-mono text-[9px] text-slate-400">
                      Hologram Projections Viewscreen
                    </div>
                  </div>

                  {/* Right Column: Interactive cyber sliders */}
                  <div className="space-y-6 bg-slate-50/50 p-6 rounded-2xl border border-slate-200/50">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block border-b border-slate-200 pb-2">Quantum Slider Deck:</span>
                    
                    {/* Slider 1: Focus */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs font-black font-mono">
                        <span className="text-slate-500 uppercase tracking-wider">Fokus Optik</span>
                        <span className={isSignalLocked ? "text-emerald-500 font-bold" : "text-[#00E5FF] font-bold"}>{focus}%</span>
                      </div>
                      <input 
                        type="range" 
                        min="0" 
                        max="100" 
                        value={focus} 
                        onChange={(e) => {
                          playClick();
                          setFocus(Number(e.target.value));
                        }}
                        className="w-full h-2 bg-slate-900 border border-slate-800 rounded-lg appearance-none cursor-pointer accent-[#00E5FF]"
                      />
                    </div>

                    {/* Slider 2: Contrast */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs font-black font-mono">
                        <span className="text-slate-500 uppercase tracking-wider">Kontras Radiasi</span>
                        <span className={isSignalLocked ? "text-emerald-500 font-bold" : "text-[#00E5FF] font-bold"}>{contrast}%</span>
                      </div>
                      <input 
                        type="range" 
                        min="0" 
                        max="100" 
                        value={contrast} 
                        onChange={(e) => {
                          playClick();
                          setContrast(Number(e.target.value));
                        }}
                        className="w-full h-2 bg-slate-900 border border-slate-800 rounded-lg appearance-none cursor-pointer accent-[#00E5FF]"
                      />
                    </div>

                    {/* Slider 3: Frequency */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs font-black font-mono">
                        <span className="text-slate-500 uppercase tracking-wider">Frekuensi Gelombang</span>
                        <span className={isSignalLocked ? "text-emerald-500 font-bold" : "text-[#00E5FF] font-bold"}>{frequency}%</span>
                      </div>
                      <input 
                        type="range" 
                        min="0" 
                        max="100" 
                        value={frequency} 
                        onChange={(e) => {
                          playClick();
                          setFrequency(Number(e.target.value));
                        }}
                        className="w-full h-2 bg-slate-900 border border-slate-800 rounded-lg appearance-none cursor-pointer accent-[#00E5FF]"
                      />
                    </div>
                  </div>

                </div>

                {/* Multiple choices or Locked indicator alert */}
                <div className="pt-4 border-t border-slate-100 space-y-4">
                  <div className="text-center">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Guess Object Identity:</span>
                  </div>

                  <AnimatePresence mode="wait">
                    {isSignalLocked ? (
                      <motion.div 
                        key="choices"
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -15 }}
                        transition={{ type: "spring", stiffness: 140, damping: 12 }}
                        className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg mx-auto"
                      >
                        {currentStage?.options.map((opt, idx) => (
                          <button
                            key={idx}
                            onClick={() => handleGuess(opt)}
                            className="h-12 rounded-xl border border-[#00E5FF]/20 hover:border-[#00E5FF] bg-white hover:bg-[#00E5FF]/5 text-slate-700 hover:text-[#00E5FF] font-bold text-xs uppercase tracking-wider shadow-sm transition-all transform hover:-translate-y-0.5 cursor-pointer flex items-center justify-center"
                          >
                            {opt}
                          </button>
                        ))}
                      </motion.div>
                    ) : (
                      <motion.div 
                        key="locked-alert"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="p-4 bg-slate-50 border border-slate-200/50 rounded-xl text-center max-w-md mx-auto flex items-center gap-3 text-left"
                      >
                        <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 animate-pulse" />
                        <span className="text-[11px] font-medium text-slate-500 leading-normal">
                          Sinyal visual terlalu lemah atau terdistorsi! Sesuaikan ketiga quantum slider (Fokus, Kontras, Frekuensi) agar sinyal stabil dan nama tebakan dapat dipilih.
                        </span>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Error telemetry alert */}
                {errorMessage && (
                  <div className="p-4 bg-rose-500/5 border border-rose-500/20 rounded-xl text-center text-rose-600 font-mono font-bold text-xs">
                    {errorMessage}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Completion SpaceModal */}
      <SpaceModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Kalibrasi Siluet Berhasil!"
        subtitle="Quantum Signal Resolution Report"
      >
        <div className="text-center space-y-6 py-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-slate-50 border flex items-center justify-center shadow-inner">
            <ShieldCheck className="w-8 h-8 text-[#00E5FF] animate-bounce" />
          </div>

          <div className="space-y-2">
            <h3 className="text-2xl font-black text-slate-800">
              SILUET_DECRYPT_OK
            </h3>
            <p className="text-sm text-slate-500 max-w-sm mx-auto leading-relaxed">
              Luar biasa! Citra radiasi siluet {currentStage?.name} berhasil dipecahkan dengan tingkat kecocokan 100% dan sinyal kuantum stabil!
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
