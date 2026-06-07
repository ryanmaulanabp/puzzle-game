"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ModeSelection } from "@/components/shared/ModeSelection";
import { Cpu, RotateCcw, ArrowLeft, ShieldCheck, Trophy, Sparkles, Volume2, HelpCircle } from "lucide-react";
import { playClick, playReveal, playSuccess, playError } from "@/lib/sound";
import { useStore } from "@/store/useStore";
import { SpaceModal } from "@/components/shared/SpaceModal";

type HexCell = {
  id: number;
  q: number; // axial coordinates
  r: number;
  rotation: number; // 0 to 5 (multiples of 60 deg)
  baseConnections: number[]; // original open directions: 0 (top), 1 (top-right), 2 (bottom-right), 3 (bottom), 4 (bottom-left), 5 (top-left)
  isSource?: boolean;
  isTarget?: boolean;
};

export default function SarangLebahPage() {
  const updateGameProgress = useStore((state) => state.updateGameProgress);

  const [playing, setPlaying] = useState(false);
  const [selectedMode, setSelectedMode] = useState<"daily" | "random" | null>(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState<"easy" | "medium" | "hard" | null>(null);

  const [cells, setCells] = useState<HexCell[]>([]);
  const [activeConnections, setActiveConnections] = useState<number[]>([]); // cell ids that are powered
  const [moves, setMoves] = useState(0);

  const [gameOver, setGameOver] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const getDifficultyXP = () => {
    if (selectedDifficulty === "hard") return 150;
    if (selectedDifficulty === "medium") return 100;
    return 50;
  };

  // Generate honeycomb axial coordinates grid
  const initGame = (mode: "daily" | "random", diff: "easy" | "medium" | "hard") => {
    playReveal();
    setGameOver(false);
    setIsModalOpen(false);
    setPlaying(true);
    setMoves(0);

    // Grid sizes:
    // Easy: radius 1 grid (7 cells total)
    // Medium/Hard: radius 2 grid (19 cells total)
    const radius = diff === "easy" ? 1 : 2;
    const tempCells: HexCell[] = [];
    let idCounter = 0;

    // Generate axial coordinates within a hexagonal bounding box
    for (let q = -radius; q <= radius; q++) {
      const r1 = Math.max(-radius, -q - radius);
      const r2 = Math.min(radius, -q + radius);
      for (let r = r1; r <= r2; r++) {
        // Pre-define connection paths
        // Let's create varying conduit curves/strait lines
        const pathType = Math.floor(Math.random() * 4);
        let baseConn: number[] = [];
        if (pathType === 0) baseConn = [0, 3]; // vertical straight line
        else if (pathType === 1) baseConn = [1, 4]; // diagonal straight line
        else if (pathType === 2) baseConn = [0, 2]; // curved path
        else baseConn = [0, 2, 4]; // T-junction like curve

        tempCells.push({
          id: idCounter++,
          q,
          r,
          rotation: Math.floor(Math.random() * 6), // random initial rotation
          baseConnections: baseConn
        });
      }
    }

    // Set source (top-leftmost cell) and target (bottom-rightmost cell)
    let minCoord = 99;
    let maxCoord = -99;
    let sourceIdx = 0;
    let targetIdx = 0;

    tempCells.forEach((c, idx) => {
      const sum = c.q + c.r;
      if (sum < minCoord) {
        minCoord = sum;
        sourceIdx = idx;
      }
      if (sum > maxCoord) {
        maxCoord = sum;
        targetIdx = idx;
      }
    });

    tempCells[sourceIdx].isSource = true;
    // Sources have a guaranteed baseline connection to keep it fair
    tempCells[sourceIdx].baseConnections = [0, 1, 3]; 

    tempCells[targetIdx].isTarget = true;
    tempCells[targetIdx].baseConnections = [0, 3, 4];

    setCells(tempCells);
    recalculateFlow(tempCells);
  };

  const getActiveConnectionsOfCell = (cell: HexCell): number[] => {
    // Each rotation step rotates open connections by +60 deg (+1 index in our [0-5] array)
    return cell.baseConnections.map(dir => (dir + cell.rotation) % 6);
  };

  // Check if two hexagonal cells share a coordinate boundary
  const areNeighbors = (c1: HexCell, c2: HexCell): boolean => {
    const dq = c1.q - c2.q;
    const dr = c1.r - c2.r;
    return (Math.abs(dq) <= 1 && Math.abs(dr) <= 1 && Math.abs(dq + dr) <= 1) && !(dq === 0 && dr === 0);
  };

  // Find index boundary of neighbor
  const getDirectionToNeighbor = (from: HexCell, to: HexCell): number => {
    const dq = to.q - from.q;
    const dr = to.r - from.r;
    
    // axial directions matching [0 to 5] indexing (0: Right, 1: Bottom-Right, 2: Bottom-Left, 3: Left, 4: Top-Left, 5: Top-Right)
    if (dq === 1 && dr === 0) return 0; // Right (0 deg)
    if (dq === 0 && dr === 1) return 1; // Bottom-Right (60 deg)
    if (dq === -1 && dr === 1) return 2; // Bottom-Left (120 deg)
    if (dq === -1 && dr === 0) return 3; // Left (180 deg)
    if (dq === 0 && dr === -1) return 4; // Top-Left (240 deg)
    if (dq === 1 && dr === -1) return 5; // Top-Right (300 deg)
    return -1;
  };

  const recalculateFlow = (currentCells: HexCell[]) => {
    const sourceCell = currentCells.find(c => c.isSource);
    if (!sourceCell) return;

    const visited: number[] = [];
    const queue: HexCell[] = [sourceCell];

    while (queue.length > 0) {
      const curr = queue.shift()!;
      if (visited.includes(curr.id)) continue;
      visited.push(curr.id);

      const currConns = getActiveConnectionsOfCell(curr);

      // Inspect all other cells to check if they connect
      currentCells.forEach(neighbor => {
        if (neighbor.id === curr.id || visited.includes(neighbor.id)) return;
        if (areNeighbors(curr, neighbor)) {
          const dirToNeighbor = getDirectionToNeighbor(curr, neighbor);
          const dirFromNeighbor = (dirToNeighbor + 3) % 6; // opposite direction

          const neighborConns = getActiveConnectionsOfCell(neighbor);

          // If BOTH cells are open towards each other, the electricity flows!
          if (currConns.includes(dirToNeighbor) && neighborConns.includes(dirFromNeighbor)) {
            queue.push(neighbor);
          }
        }
      });
    }

    setActiveConnections(visited);

    // Check if target cell was reached
    const targetCell = currentCells.find(c => c.isTarget);
    if (targetCell && visited.includes(targetCell.id)) {
      playSuccess();
      setGameOver(true);
      setTimeout(() => {
        setIsModalOpen(true);
        const xp = getDifficultyXP();
        updateGameProgress("sarang-lebah", xp, true);
      }, 500);
    }
  };

  const handleCellClick = (cellId: number) => {
    if (gameOver) return;
    playClick();
    setMoves(prev => prev + 1);

    const updated = cells.map(c => {
      if (c.id === cellId) {
        return { ...c, rotation: (c.rotation + 1) % 6 };
      }
      return c;
    });

    setCells(updated);
    recalculateFlow(updated);
  };

  const handleExit = () => {
    playClick();
    setPlaying(false);
    setSelectedMode(null);
    setSelectedDifficulty(null);
    setCells([]);
  };

  // Convert axial coordinates (q, r) to pixel x, y coordinates
  const getHexCoords = (q: number, r: number) => {
    const hexSize = selectedDifficulty === "easy" ? 44 : 32; // size of cell in px
    const x = hexSize * (Math.sqrt(3) * q + (Math.sqrt(3) / 2) * r);
    const y = hexSize * (1.5 * r);
    return { x, y };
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
                    <Sparkles className="w-8 h-8 text-[#00E5FF] animate-pulse" />
                  </div>
                  <h2 className="text-3xl font-black text-slate-800 tracking-tight">Sarang Lebah</h2>
                  <span className="text-[10px] font-black bg-blue-50 text-blue-500 border border-blue-100 rounded-full px-3 py-1 uppercase tracking-widest">
                    Logic • Honeycomb Hex Flow
                  </span>
                </div>

                <div className="bg-slate-50 border border-slate-100 rounded-xl p-6 text-left space-y-4 max-w-md mx-auto">
                  <p className="text-sm text-slate-500 leading-relaxed">
                    Putar modul sirkuit berbentuk sarang lebah (hexagon) untuk menghubungkan aliran daya laser data dari titik sumber (merah menyala) ke inti penerima mainframe (cyan bercahaya).
                  </p>
                </div>

                <Button 
                  onClick={() => {
                    playClick();
                    setPlaying(true);
                  }} 
                  className="w-full max-w-sm h-14 bg-slate-900 text-white rounded-xl font-bold tracking-wide hover:bg-slate-800 shadow-[0_10px_25px_rgba(0,0,0,0.1)] hover:-translate-y-0.5 transition-all cursor-pointer"
                >
                  Mulai Penyelarasan Hex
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
                gameName="Sarang Lebah"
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
                      <h2 className="text-lg font-black text-slate-800 tracking-tight">Sarang Lebah</h2>
                      <span className="text-[9px] font-bold text-[#00E5FF] tracking-widest uppercase">Grid: Hex Axial ({selectedDifficulty})</span>
                    </div>
                  </div>

                  <div className="px-3 py-1.5 bg-slate-50 border border-slate-200/60 rounded-xl text-center shadow-inner">
                    <div className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Rotasi</div>
                    <div className="text-sm font-black text-slate-700">{moves}</div>
                  </div>
                </div>

                {/* Honeycomb Matrix Hex Arena */}
                <div className="flex items-center justify-center py-12 bg-slate-950 rounded-3xl border border-slate-800 shadow-2xl min-h-[380px] relative overflow-hidden">
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,229,255,0.08)_0%,transparent_70%)] pointer-events-none" />
                  <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.15)_50%)] bg-[size:100%_4px] pointer-events-none" />
                  
                  <div className="relative w-full h-full flex items-center justify-center">
                    {cells.map(cell => {
                      const { x, y } = getHexCoords(cell.q, cell.r);
                      const isPowered = activeConnections.includes(cell.id);

                      return (
                        <motion.div
                          key={cell.id}
                          onClick={() => handleCellClick(cell.id)}
                          className="absolute cursor-pointer select-none"
                          style={{
                            x,
                            y,
                            width: selectedDifficulty === "easy" ? "76px" : "56px",
                            height: selectedDifficulty === "easy" ? "88px" : "64px"
                          }}
                          animate={{
                            rotate: cell.rotation * 60
                          }}
                          transition={{
                            type: "spring",
                            stiffness: 140,
                            damping: 14
                          }}
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                        >
                          {/* Outer Hexagon borders */}
                          <div 
                            className={`w-full h-full relative transition-colors duration-300 ${
                              isPowered 
                                ? "bg-cyan-500/10 border-2 border-cyan-400 shadow-[0_0_15px_rgba(0,229,255,0.2)]" 
                                : "bg-slate-900 border-2 border-slate-800 hover:border-slate-700"
                            }`}
                            style={{
                              clipPath: "polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)"
                            }}
                          >
                            {/* Glowing Laser Conduit Paths */}
                            <svg className="absolute inset-0 w-full h-full pointer-events-none">
                              {cell.baseConnections.map((dir, idx) => {
                                // Draw lines from center to boundary edges
                                const center = { x: (selectedDifficulty === "easy" ? 76 : 56) / 2, y: (selectedDifficulty === "easy" ? 88 : 64) / 2 };
                                const angle = dir * 60;
                                const rad = (angle * Math.PI) / 180;
                                const dist = (selectedDifficulty === "easy" ? 76 : 56) / 2;
                                const endX = center.x + dist * Math.cos(rad);
                                const endY = center.y + dist * Math.sin(rad);

                                return (
                                  <line
                                    key={idx}
                                    x1={center.x}
                                    y1={center.y}
                                    x2={endX}
                                    y2={endY}
                                    stroke={isPowered ? "#00E5FF" : "#334155"}
                                    strokeWidth={isPowered ? "4" : "3"}
                                    strokeLinecap="round"
                                  />
                                );
                              })}
                            </svg>

                            {/* Source Indicator */}
                            {cell.isSource && (
                              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.8)] animate-pulse" />
                            )}

                            {/* Target Receiver Indicator */}
                            {cell.isTarget && (
                              <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full shadow-[0_0_10px_rgba(0,229,255,0.8)] animate-ping ${
                                isPowered ? "bg-[#00E5FF]" : "bg-slate-700"
                              }`} />
                            )}
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>

                <div className="text-center text-[10px] text-slate-400 italic">
                  Tip: Setiap klik memutar cell 60 derajat searah jarum jam. Pastikan titik keluar (target) dialiri energi cyan!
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
        title="Sarang Lebah Kalibrasi Sukses!"
        subtitle="Honeycomb Decryption Report"
      >
        <div className="text-center space-y-6 py-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-slate-50 border flex items-center justify-center shadow-inner">
            <ShieldCheck className="w-8 h-8 text-[#00E5FF] animate-bounce" />
          </div>

          <div className="space-y-2">
            <h3 className="text-2xl font-black text-slate-800">
              HONEYCOMB_CONNECT_OK
            </h3>
            <p className="text-sm text-slate-500 max-w-sm mx-auto leading-relaxed">
              Selamat! Anda berhasil meluruskan sirkuit sarang lebah tingkat {selectedDifficulty} dalam total {moves} putaran langkah!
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
