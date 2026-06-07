"use client";

import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ModeSelection } from "@/components/shared/ModeSelection";
import { Cpu, RotateCcw, ArrowLeft, ArrowUp, ArrowDown, ArrowLeft as ArrowLeftIcon, ArrowRight, ShieldCheck, Trophy } from "lucide-react";
import { playClick, playReveal, playSuccess, playError } from "@/lib/sound";
import { useStore } from "@/store/useStore";
import { SpaceModal } from "@/components/shared/SpaceModal";

type Tile = {
  id: string;
  val: number;
  r: number;
  c: number;
  merged?: boolean;
};

export default function Gabung2048Page() {
  const updateGameProgress = useStore((state) => state.updateGameProgress);

  const [playing, setPlaying] = useState(false);
  const [selectedMode, setSelectedMode] = useState<"daily" | "random" | null>(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState<"easy" | "medium" | "hard" | null>(null);

  const [tiles, setTiles] = useState<Tile[]>([]);
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [gameWon, setGameWon] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const tilesRef = useRef<Tile[]>(tiles);
  tilesRef.current = tiles;

  const gameOverRef = useRef(gameOver);
  gameOverRef.current = gameOver;
  const gameWonRef = useRef(gameWon);
  gameWonRef.current = gameWon;

  const getGridSize = () => {
    return selectedDifficulty === "hard" ? 3 : 4;
  };

  const getTargetValue = () => {
    if (selectedDifficulty === "easy") return 512;
    if (selectedDifficulty === "hard") return 1024;
    return 2048;
  };

  // Helper to generate a unique random ID
  const makeId = () => Math.random().toString(36).substr(2, 9);

  // Initialize Game
  const initGame = (mode: "daily" | "random", diff: "easy" | "medium" | "hard") => {
    playReveal();
    setScore(0);
    setGameOver(false);
    setGameWon(false);
    setIsModalOpen(false);
    setPlaying(true);

    const size = diff === "hard" ? 3 : 4;
    // Spawn two initial tiles
    const firstTile = { id: makeId(), val: 2, r: Math.floor(Math.random() * size), c: Math.floor(Math.random() * size) };
    let secondR, secondC;
    do {
      secondR = Math.floor(Math.random() * size);
      secondC = Math.floor(Math.random() * size);
    } while (secondR === firstTile.r && secondC === firstTile.c);

    const secondTile = { id: makeId(), val: 2, r: secondR, c: secondC };
    const initialTiles = [firstTile, secondTile];
    tilesRef.current = initialTiles;
    setTiles(initialTiles);
  };

  // Check Game Over
  const checkGameOver = (currentTiles: Tile[]) => {
    const size = getGridSize();
    if (currentTiles.length < size * size) return false;

    // Check if any adjacent tiles have the same value
    const grid: number[][] = Array.from({ length: size }, () => Array(size).fill(0));
    currentTiles.forEach(t => {
      grid[t.r][t.c] = t.val;
    });

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const val = grid[r][c];
        if (r < size - 1 && grid[r + 1][c] === val) return false;
        if (c < size - 1 && grid[r][c + 1] === val) return false;
      }
    }
    return true;
  };

  // Pure 2048 matrix movement helper
  const moveBoard = (currentTiles: Tile[], dir: "up" | "down" | "left" | "right", size: number) => {
    let scoreGain = 0;
    let moved = false;
    const newTiles: Tile[] = [];

    // Clear previous transient animation flags
    const tilesToProcess = currentTiles.map(t => ({
      ...t,
      justMerged: false,
      justSpawned: false
    }));

    for (let i = 0; i < size; i++) {
      // Get tiles in this row/col in order from closest to destination to furthest
      const lineTiles: Tile[] = [];
      for (let j = 0; j < size; j++) {
        let r = 0, c = 0;
        if (dir === "left") { r = i; c = j; }
        else if (dir === "right") { r = i; c = size - 1 - j; }
        else if (dir === "up") { r = j; c = i; }
        else if (dir === "down") { r = size - 1 - j; c = i; }

        const found = tilesToProcess.find(t => t.r === r && t.c === c);
        if (found) {
          lineTiles.push({ ...found }); // clone
        }
      }

      // Merge adjacent identical tiles in the line
      const processedLine: Tile[] = [];
      for (let j = 0; j < lineTiles.length; j++) {
        const currentTile = lineTiles[j];
        
        if (processedLine.length > 0) {
          const lastTile = processedLine[processedLine.length - 1];
          if (lastTile.val === currentTile.val && !lastTile.merged) {
            lastTile.val *= 2;
            lastTile.merged = true;
            lastTile.justMerged = true; // Trigger satisfying pop transition
            scoreGain += lastTile.val;
            moved = true;
            continue; // Skip pushing currentTile, it merges into lastTile
          }
        }
        processedLine.push(currentTile);
      }

      // Assign new physical coordinates to the merged/slid tiles
      for (let j = 0; j < processedLine.length; j++) {
        const tile = processedLine[j];
        let newR = 0, newC = 0;
        if (dir === "left") { newR = i; newC = j; }
        else if (dir === "right") { newR = i; newC = size - 1 - j; }
        else if (dir === "up") { newR = j; newC = i; }
        else if (dir === "down") { newR = size - 1 - j; newC = i; }

        if (tile.r !== newR || tile.c !== newC) {
          tile.r = newR;
          tile.c = newC;
          moved = true;
        }

        delete tile.merged;
        newTiles.push(tile);
      }
    }

    return { newTiles, scoreGain, moved };
  };

  // Slide Logic
  const move = (dir: "up" | "down" | "left" | "right") => {
    if (gameOverRef.current || gameWonRef.current) return;

    const size = getGridSize();
    const current = tilesRef.current;
    
    const { newTiles, scoreGain, moved } = moveBoard(current, dir, size);

    if (moved) {
      playClick();
      setScore(prev => prev + scoreGain);

      // Spawn a new tile (2 or 4) in an empty coordinate
      const busy = new Set(newTiles.map(t => `${t.r}-${t.c}`));
      const empties: { r: number; c: number }[] = [];

      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (!busy.has(`${r}-${c}`)) {
            empties.push({ r, c });
          }
        }
      }

      const finalTiles = [...newTiles];
      if (empties.length > 0) {
        const spot = empties[Math.floor(Math.random() * empties.length)];
        const newVal = Math.random() < 0.9 ? 2 : 4;
        finalTiles.push({ id: makeId(), val: newVal, r: spot.r, c: spot.c, justSpawned: true });
      }

      tilesRef.current = finalTiles;
      setTiles(finalTiles);

      // Check for victory or game over states
      const reachedTarget = finalTiles.some(t => t.val >= getTargetValue());
      if (reachedTarget && !gameWonRef.current) {
        playSuccess();
        setGameWon(true);
        setIsModalOpen(true);

        const xp = selectedDifficulty === "hard" ? 150 : selectedDifficulty === "medium" ? 100 : 50;
        updateGameProgress("gabung-2048", xp, true);
      } else if (checkGameOver(finalTiles)) {
        playError();
        setGameOver(true);
        setIsModalOpen(true);
      }
    }
  };

  // Keyboard controls listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!playing) return;
      if (e.key === "ArrowUp" || e.key === "w") {
        e.preventDefault();
        move("up");
      } else if (e.key === "ArrowDown" || e.key === "s") {
        e.preventDefault();
        move("down");
      } else if (e.key === "ArrowLeft" || e.key === "a") {
        e.preventDefault();
        move("left");
      } else if (e.key === "ArrowRight" || e.key === "d") {
        e.preventDefault();
        move("right");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [playing, selectedDifficulty]);

  const handleExit = () => {
    playClick();
    setPlaying(false);
    setSelectedMode(null);
    setSelectedDifficulty(null);
  };

  // Tile background colors mapped to space-deck neon tones
  const getTileStyles = (val: number) => {
    switch (val) {
      case 2: return "bg-slate-50 text-slate-700 border-slate-200/50 shadow-inner";
      case 4: return "bg-slate-100 text-slate-800 border-slate-200 shadow-sm";
      case 8: return "bg-blue-50 text-blue-600 border-blue-200/60 shadow-[0_2px_8px_rgba(59,130,246,0.05)]";
      case 16: return "bg-indigo-50 text-indigo-600 border-indigo-200/60 shadow-[0_2px_8px_rgba(99,102,241,0.05)]";
      case 32: return "bg-purple-50 text-purple-600 border-purple-200/60 shadow-[0_2px_8px_rgba(168,85,247,0.05)]";
      case 64: return "bg-pink-50 text-pink-600 border-pink-200/60 shadow-[0_2px_8px_rgba(236,72,153,0.05)]";
      case 128: return "bg-[#00E5FF]/5 text-cyan-600 border-[#00E5FF]/30 shadow-[0_0_12px_rgba(0,229,255,0.1)] font-extrabold";
      case 256: return "bg-[#00E5FF]/10 text-cyan-600 border-[#00E5FF]/40 shadow-[0_0_15px_rgba(0,229,255,0.15)] font-black";
      case 512: return "bg-emerald-50 text-emerald-600 border-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.15)] font-black";
      case 1024: return "bg-amber-50 text-amber-600 border-amber-300 shadow-[0_0_18px_rgba(245,158,11,0.2)] font-black";
      case 2048: return "bg-gradient-to-tr from-yellow-100 to-amber-50 text-yellow-700 border-yellow-400 shadow-[0_0_22px_rgba(234,179,8,0.25)] font-black scale-105 animate-pulse";
      default: return "bg-slate-900 text-white border-slate-950";
    }
  };

  const gridSize = getGridSize();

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
                    <Cpu className="w-8 h-8 text-[#00E5FF] animate-pulse" />
                  </div>
                  <h2 className="text-3xl font-black text-slate-800 tracking-tight">Gabung 2048</h2>
                  <span className="text-[10px] font-black bg-blue-50 text-blue-500 border border-blue-100 rounded-full px-3 py-1 uppercase tracking-widest">
                    Logic • Interface Module
                  </span>
                </div>

                <div className="bg-slate-50 border border-slate-100 rounded-xl p-6 text-left space-y-4 max-w-md mx-auto relative overflow-hidden">
                  <p className="text-sm text-slate-500 leading-relaxed">
                    Geser ubin numerik menggunakan tombol panah atau geser layar. Ketika dua ubin bernilai sama bersentuhan, mereka akan <strong>bergabung menjadi satu!</strong> Capai target nilai setinggi mungkin untuk membuka enkripsi deck.
                  </p>
                </div>

                <Button 
                  onClick={() => {
                    playClick();
                    setPlaying(true);
                  }} 
                  className="w-full max-w-sm h-14 bg-slate-900 text-white rounded-xl font-bold tracking-wide hover:bg-slate-800 shadow-[0_10px_25px_rgba(0,0,0,0.1)] hover:-translate-y-0.5 transition-all"
                >
                  Mulai Kalibrasi Grid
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
                gameName="Gabung 2048"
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
                      className="text-slate-400 hover:text-slate-900 transition-colors p-1"
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div>
                      <h2 className="text-lg font-black text-slate-800 tracking-tight">Gabung 2048</h2>
                      <span className="text-[9px] font-bold text-[#00E5FF] tracking-widest uppercase">Target: {getTargetValue()} ({selectedDifficulty})</span>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <div className="px-3 py-1.5 bg-slate-50 border border-slate-200/60 rounded-xl text-center shadow-inner">
                      <div className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Score</div>
                      <div className="text-sm font-black text-slate-700">{score}</div>
                    </div>
                    <Button 
                      variant="outline" 
                      size="icon" 
                      onClick={() => initGame(selectedMode, selectedDifficulty)}
                      className="w-10 h-10 rounded-xl"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                {/* Main 2048 Grid Matrix */}
                <div className="flex justify-center py-4">
                  <div className="bg-slate-900 p-4 rounded-2xl shadow-inner border border-slate-800 relative w-[320px] h-[320px]">
                    <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%)] bg-[size:100%_4px] pointer-events-none rounded-2xl" />
                    
                    {/* Empty Slots Grid Backdrop */}
                    <div 
                      className="grid gap-3 w-full h-full"
                      style={{
                        gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
                        gridTemplateRows: `repeat(${gridSize}, minmax(0, 1fr))`
                      }}
                    >
                      {Array.from({ length: gridSize * gridSize }).map((_, idx) => (
                        <div key={idx} className="bg-slate-950/40 rounded-xl border border-slate-800/40 shadow-inner" />
                      ))}
                    </div>

                    {/* Sliding Animated Tiles */}
                    {tiles.map((tile) => {
                      const cellSize = (320 - 32 - (gridSize - 1) * 12) / gridSize;
                      const offset = tile.c * (cellSize + 12);
                      const offsetTop = tile.r * (cellSize + 12);

                      return (
                        <motion.div
                          key={tile.id}
                          initial={tile.justSpawned ? { scale: 0, opacity: 0 } : false}
                          animate={{ 
                            scale: tile.justMerged ? [1, 1.18, 1] : 1, 
                            opacity: 1, 
                            x: offset, 
                            y: offsetTop 
                          }}
                          transition={{ 
                            type: "spring", 
                            stiffness: 110, 
                            damping: 14 
                          }}
                          className={`absolute top-4 left-4 rounded-xl border flex items-center justify-center font-black select-none transition-colors ${getTileStyles(tile.val)}`}
                          style={{
                            width: cellSize,
                            height: cellSize,
                            fontSize: gridSize === 4 ? (tile.val >= 1000 ? "14px" : "18px") : "22px",
                          }}
                        >
                          {tile.val}
                        </motion.div>
                      );
                    })}
                  </div>
                </div>

                {/* Keypad controls for mobile */}
                <div className="flex flex-col items-center gap-2 pt-2 md:hidden">
                  <Button variant="outline" onClick={() => move("up")} className="w-12 h-10 rounded-xl">
                    <ArrowUp className="w-4 h-4" />
                  </Button>
                  <div className="flex gap-4">
                    <Button variant="outline" onClick={() => move("left")} className="w-12 h-10 rounded-xl">
                      <ArrowLeftIcon className="w-4 h-4" />
                    </Button>
                    <Button variant="outline" onClick={() => move("down")} className="w-12 h-10 rounded-xl">
                      <ArrowDown className="w-4 h-4" />
                    </Button>
                    <Button variant="outline" onClick={() => move("right")} className="w-12 h-10 rounded-xl">
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                <div className="text-center text-[10px] text-slate-400 italic">
                  Gunakan tombol WASD atau tombol Panah di keyboard Anda untuk meluncurkan ubin!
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
        title={gameWon ? "Enkripsi Berhasil Dipecahkan!" : "Kalibrasi Gagal"}
        subtitle="Matrix Decryption Report"
      >
        <div className="text-center space-y-6 py-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-slate-50 border flex items-center justify-center shadow-inner">
            {gameWon ? (
              <ShieldCheck className="w-8 h-8 text-[#00E5FF] animate-bounce" />
            ) : (
              <Cpu className="w-8 h-8 text-red-500 animate-pulse" />
            )}
          </div>

          <div className="space-y-2">
            <h3 className="text-2xl font-black text-slate-800">
              {gameWon ? "DECK_SYS_UNLOCKED" : "SYS_OVERHEAT_LIMIT"}
            </h3>
            <p className="text-sm text-slate-500 max-w-sm mx-auto leading-relaxed">
              {gameWon 
                ? `Selamat! Anda berhasil menggabungkan ubin hingga mencapai target ${getTargetValue()} dengan total skor akhir ${score}!`
                : "Ubin terisi penuh dan tidak ada pergerakan valid yang tersisa. Coba kalibrasi sekali lagi!"}
            </p>
          </div>

          {gameWon && (
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-[#00E5FF]/10 border border-[#00E5FF]/30 text-[#00E5FF] rounded-2xl shadow-sm">
              <Trophy className="w-4 h-4 text-yellow-500 fill-current" />
              <span className="text-xs font-black tracking-wider uppercase">
                +{selectedDifficulty === "hard" ? 150 : selectedDifficulty === "medium" ? 100 : 50} XP RECORDED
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
              className="flex-1 h-12 rounded-xl"
            >
              Ulangi Kalibrasi
            </Button>
            <Button 
              onClick={() => {
                setIsModalOpen(false);
                handleExit();
              }}
              className="flex-1 h-12 bg-slate-900 text-white hover:bg-slate-800 rounded-xl"
            >
              Menu Utama
            </Button>
          </div>
        </div>
      </SpaceModal>
    </div>
  );
}
