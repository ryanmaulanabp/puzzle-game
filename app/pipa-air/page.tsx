"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ModeSelection } from "@/components/shared/ModeSelection";
import { Cpu, RotateCcw, ArrowLeft, ShieldCheck, Trophy, Sparkles, Volume2, Wrench } from "lucide-react";
import { playClick, playReveal, playSuccess, playError } from "@/lib/sound";
import { useStore } from "@/store/useStore";
import { SpaceModal } from "@/components/shared/SpaceModal";

type PipeType = "straight" | "elbow" | "tjunction" | "cross";

type PipeCell = {
  r: number;
  c: number;
  type: PipeType;
  rotation: number; // 0: 0deg, 1: 90deg, 2: 180deg, 3: 270deg
  isSource?: boolean;
  isTarget?: boolean;
};

export default function PipaAirPage() {
  const updateGameProgress = useStore((state) => state.updateGameProgress);

  const [playing, setPlaying] = useState(false);
  const [selectedMode, setSelectedMode] = useState<"daily" | "random" | null>(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState<"easy" | "medium" | "hard" | null>(null);

  const [gridSize, setGridSize] = useState(4);
  const [grid, setGrid] = useState<PipeCell[][]>([]);
  const [poweredCells, setPoweredCells] = useState<string[]>([]); // "r-c" formatted ids
  const [moves, setMoves] = useState(0);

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
    setMoves(0);

    const size = diff === "easy" ? 3 : diff === "hard" ? 5 : 4;
    setGridSize(size);

    const types: PipeType[] = ["straight", "elbow", "tjunction", "cross"];
    const tempGrid: PipeCell[][] = Array.from({ length: size }, (_, r) =>
      Array.from({ length: size }, (_, c) => {
        // Random pipe type and rotation
        const randomType = types[Math.floor(Math.random() * types.length)];
        return {
          r,
          c,
          type: randomType,
          rotation: Math.floor(Math.random() * 4)
        };
      })
    );

    // Pick top-left as source, bottom-right as target
    tempGrid[0][0].isSource = true;
    tempGrid[0][0].type = "cross"; // source connects easily
    
    tempGrid[size - 1][size - 1].isTarget = true;
    tempGrid[size - 1][size - 1].type = "cross"; // target connects easily

    setGrid(tempGrid);
    recalculateFlow(tempGrid, size);
  };

  // Get matching boundary connection openings based on pipe type and active rotation
  // Openings are represented as: [Top, Right, Bottom, Left] -> indices [0, 1, 2, 3]
  const getCellOpenings = (cell: PipeCell): boolean[] => {
    let base: boolean[] = [false, false, false, false];
    
    if (cell.type === "straight") {
      base = [true, false, true, false]; // vertical initially
    } else if (cell.type === "elbow") {
      base = [true, true, false, false]; // Top and Right initially
    } else if (cell.type === "tjunction") {
      base = [true, true, true, false]; // Top, Right, Bottom initially
    } else if (cell.type === "cross") {
      base = [true, true, true, true]; // all sides open
    }

    // Shift array based on rotation (0: 0deg, 1: 90deg, 2: 180deg, 3: 270deg)
    const shifted = [...base];
    for (let rot = 0; rot < cell.rotation; rot++) {
      const last = shifted.pop()!;
      shifted.unshift(last);
    }
    return shifted;
  };

  const recalculateFlow = (currentGrid: PipeCell[][], size: number) => {
    const visited: string[] = [];
    const queue: PipeCell[] = [currentGrid[0][0]];

    while (queue.length > 0) {
      const curr = queue.shift()!;
      const key = `${curr.r}-${curr.c}`;
      if (visited.includes(key)) continue;
      visited.push(key);

      const openings = getCellOpenings(curr);

      // Check all 4 adjacent neighbors: Top, Right, Bottom, Left
      const directions = [
        { dr: -1, dc: 0, fromDir: 0, toDir: 2 }, // Top neighbor
        { dr: 0, dc: 1, fromDir: 1, toDir: 3 }, // Right neighbor
        { dr: 1, dc: 0, fromDir: 2, toDir: 0 }, // Bottom neighbor
        { dr: 0, dc: -1, fromDir: 3, toDir: 1 } // Left neighbor
      ];

      directions.forEach(({ dr, dc, fromDir, toDir }) => {
        const nr = curr.r + dr;
        const nc = curr.c + dc;

        if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
          const neighbor = currentGrid[nr][nc];
          const neighborOpenings = getCellOpenings(neighbor);

          // If BOTH current pipe is open toward neighbor and neighbor is open toward current
          if (openings[fromDir] && neighborOpenings[toDir]) {
            queue.push(neighbor);
          }
        }
      });
    }

    setPoweredCells(visited);

    // If target (bottom-right) reached
    const targetKey = `${size - 1}-${size - 1}`;
    if (visited.includes(targetKey)) {
      playSuccess();
      setGameOver(true);
      setTimeout(() => {
        setIsModalOpen(true);
        const xp = getDifficultyXP();
        updateGameProgress("pipa-air", xp, true);
      }, 500);
    }
  };

  const handleCellClick = (r: number, c: number) => {
    if (gameOver) return;
    playClick();
    setMoves(prev => prev + 1);

    const updated = grid.map(row => 
      row.map(cell => {
        if (cell.r === r && cell.c === c) {
          return { ...cell, rotation: (cell.rotation + 1) % 4 };
        }
        return cell;
      })
    );

    setGrid(updated);
    recalculateFlow(updated, gridSize);
  };

  const handleExit = () => {
    playClick();
    setPlaying(false);
    setSelectedMode(null);
    setSelectedDifficulty(null);
    setGrid([]);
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
                    <Wrench className="w-8 h-8 text-[#00E5FF] animate-pulse" />
                  </div>
                  <h2 className="text-3xl font-black text-slate-800 tracking-tight">Pipa Air</h2>
                  <span className="text-[10px] font-black bg-blue-50 text-blue-500 border border-blue-100 rounded-full px-3 py-1 uppercase tracking-widest">
                    Cognitive • Pipeline Connection Flow
                  </span>
                </div>

                <div className="bg-slate-50 border border-slate-100 rounded-xl p-6 text-left space-y-4 max-w-md mx-auto">
                  <p className="text-sm text-slate-500 leading-relaxed">
                    Putar segmen-segmen saluran pipa sirkuit untuk menyalurkan energi laser cyan dari simpul kiri atas menuju lubang target penerima data utama di kanan bawah.
                  </p>
                </div>

                <Button 
                  onClick={() => {
                    playClick();
                    setPlaying(true);
                  }} 
                  className="w-full max-w-sm h-14 bg-slate-900 text-white rounded-xl font-bold tracking-wide hover:bg-slate-800 shadow-[0_10px_25px_rgba(0,0,0,0.1)] hover:-translate-y-0.5 transition-all cursor-pointer"
                >
                  Mulai Penyelarasan Pipa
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
                gameName="Pipa Air"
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
                      <h2 className="text-lg font-black text-slate-800 tracking-tight">Pipa Air</h2>
                      <span className="text-[9px] font-bold text-[#00E5FF] tracking-widest uppercase">Grid: {gridSize}x{gridSize} ({selectedDifficulty})</span>
                    </div>
                  </div>

                  <div className="px-3 py-1.5 bg-slate-50 border border-slate-200/60 rounded-xl text-center shadow-inner">
                    <div className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Rotasi</div>
                    <div className="text-sm font-black text-slate-700">{moves}</div>
                  </div>
                </div>

                {/* Pipes Interactive Conduit Grid */}
                <div className="flex items-center justify-center py-8">
                  <div className="bg-slate-900 p-6 rounded-3xl border border-slate-800 shadow-2xl relative">
                    <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.1)_50%)] bg-[size:100%_4px] pointer-events-none rounded-3xl" />
                    
                    <div 
                      className="grid gap-3 select-none"
                      style={{
                        gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
                        gridTemplateRows: `repeat(${gridSize}, minmax(0, 1fr))`,
                        width: gridSize === 3 ? "240px" : gridSize === 4 ? "280px" : "320px",
                        height: gridSize === 3 ? "240px" : gridSize === 4 ? "280px" : "320px"
                      }}
                    >
                      {grid.flatMap((row, r) =>
                        row.map((cell, c) => {
                          const isPowered = poweredCells.includes(`${r}-${c}`);
                          const strokeColor = isPowered ? "#00E5FF" : "#334155";
                          const fillOpacity = isPowered ? "0.15" : "0";

                          return (
                            <div
                              key={`${r}-${c}`}
                              onClick={() => handleCellClick(r, c)}
                              className={`rounded-xl border relative cursor-pointer flex items-center justify-center transition-all bg-slate-950 ${
                                isPowered 
                                  ? "border-cyan-500/40 shadow-[0_0_12px_rgba(0,229,255,0.12)] scale-102" 
                                  : "border-slate-800 hover:border-slate-700"
                              }`}
                            >
                              {/* Draw conduit pathways using SVG vectors inside cell */}
                              <svg 
                                className="w-full h-full p-2 transition-transform duration-300 pointer-events-none"
                                style={{
                                  transform: `rotate(${cell.rotation * 90}deg)`
                                }}
                                viewBox="0 0 100 100"
                              >
                                {cell.type === "straight" && (
                                  <line x1="50" y1="0" x2="50" y2="100" stroke={strokeColor} strokeWidth="12" strokeLinecap="round" />
                                )}

                                {cell.type === "elbow" && (
                                  <path d="M 50 0 L 50 50 L 100 50" fill="none" stroke={strokeColor} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
                                )}

                                {cell.type === "tjunction" && (
                                  <path d="M 50 0 L 50 100 M 50 50 L 100 50" fill="none" stroke={strokeColor} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
                                )}

                                {cell.type === "cross" && (
                                  <path d="M 50 0 L 50 100 M 0 50 L 100 50" fill="none" stroke={strokeColor} strokeWidth="12" strokeLinecap="round" />
                                )}

                                {/* Source decoration node */}
                                {cell.isSource && (
                                  <circle cx="50" cy="50" r="16" fill="#EF4444" stroke="#FFFFFF" strokeWidth="3" className="animate-pulse" />
                                )}

                                {/* Target decoration node */}
                                {cell.isTarget && (
                                  <circle cx="50" cy="50" r="16" fill={isPowered ? "#00E5FF" : "#334155"} stroke="#FFFFFF" strokeWidth="3" />
                                )}
                              </svg>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>

                <div className="text-center text-[10px] text-slate-400 italic">
                  Tip: Sambungkan daya dari simpul merah (kiri atas) ke simpul receiver di kanan bawah!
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
        title="Pipa Sirkuit Terkunci!"
        subtitle="Conduit System Calibration Report"
      >
        <div className="text-center space-y-6 py-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-slate-50 border flex items-center justify-center shadow-inner">
            <ShieldCheck className="w-8 h-8 text-[#00E5FF] animate-bounce" />
          </div>

          <div className="space-y-2">
            <h3 className="text-2xl font-black text-slate-800">
              CONDUIT_LINE_STABILIZED
            </h3>
            <p className="text-sm text-slate-500 max-w-sm mx-auto leading-relaxed">
              Luar biasa! Aliran laser cyan berhasil terhubung dengan aman melintasi {gridSize}x{gridSize} sirkuit tingkat {selectedDifficulty} dalam {moves} rotasi langkah!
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
