"use client";

import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ModeSelection } from "@/components/shared/ModeSelection";
import { Cpu, RotateCcw, ArrowLeft, ShieldCheck, Trophy, BadgeDollarSign, HelpCircle, Compass, HelpCircle as HelpIcon, Flame } from "lucide-react";
import { playClick, playReveal, playSuccess, playError, playScanTick } from "@/lib/sound";
import { useStore } from "@/store/useStore";
import { SpaceModal } from "@/components/shared/SpaceModal";

type SciFiItem = {
  id: number;
  name: string;
  symbol: string;
  description: string;
  minPrice: number;
  maxPrice: number;
  // Actual exact price is randomly set within minPrice and maxPrice when item is loaded
};

const SCI_FI_CATALOG: SciFiItem[] = [
  { id: 1, name: "Inti Processor Kuantum V.8", symbol: "🔬", description: "Unit processing sub-atomik berbasis superposisi silikon cair untuk pemrosesan paralel instan.", minPrice: 12000, maxPrice: 18000 },
  { id: 2, name: "Modul Hover Anti-Gravitasi", symbol: "🛸", description: "Propulsor magnetik penolak gravitasi bumi lokal, mampu mengangkat beban hingga 2 metrik ton.", minPrice: 8000, maxPrice: 12000 },
  { id: 3, name: "Baterai Reaktor Fusi Portabel", symbol: "🔋", description: "Penyimpan daya nuklir mikro ramah lingkungan dengan siklus hidup teoritis 50 tahun penuh.", minPrice: 25000, maxPrice: 35000 },
  { id: 4, name: "Probe Neuro-Link Sibernetik", symbol: "🧠", description: "Antarmuka saraf langsung ke jaringan komputasi eksternal berkecepatan 800 Terabit/detik.", minPrice: 4000, maxPrice: 6500 },
  { id: 5, name: "Kabin Hidroponik Luminescent", symbol: "🌱", description: "Ruang tumbuh agrikultur portabel berbasis nutrisi foton terpolarisasi untuk mempercepat panen 8x.", minPrice: 3000, maxPrice: 5000 },
  { id: 6, name: "Transceiver Komunikasi Tachyon", symbol: "📡", description: "Pemancar sinyal super-luminal yang mampu menembus hambatan relativitas ruang-waktu luar angkasa.", minPrice: 15000, maxPrice: 22000 },
  { id: 7, name: "Stasis Pod Cryogenik Ruang Angkasa", symbol: "❄️", description: "Kapsul tidur panjang yang mempertahankan vitalitas molekuler organik melalui pembekuan sel instan.", minPrice: 32000, maxPrice: 48000 },
  { id: 8, name: "Proyektor HUD Holografik Taktis", symbol: "💻", description: "Perangkat pembuat display visual 3D terapung di udara tanpa partikel medium fisik pendukung.", minPrice: 1200, maxPrice: 2000 },
  { id: 9, name: "Matriks Perbaikan Nanotech", symbol: "🛡️", description: "Koloni robot mikroskopis cerdas yang mampu merekonstruksi retakan metalik mikroskopis secara real-time.", minPrice: 9000, maxPrice: 13500 },
  { id: 10, name: "Kantung Stasis Materi Gelap", symbol: "🌌", description: "Kantung gravitasi singularitas mini untuk menyimpan material radioaktif langka agar stabil 100%.", minPrice: 45000, maxPrice: 65000 }
];

export default function TebakHargaPage() {
  const updateGameProgress = useStore((state) => state.updateGameProgress);

  const [playing, setPlaying] = useState(false);
  const [selectedMode, setSelectedMode] = useState<"daily" | "random" | null>(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState<"easy" | "medium" | "hard" | null>(null);

  const [level, setLevel] = useState(1);
  const [targetLevel, setTargetLevel] = useState(3);
  const [score, setScore] = useState(0);
  const [strikes, setStrikes] = useState(0);

  const [currentItem, setCurrentItem] = useState<SciFiItem | null>(null);
  const [actualPrice, setActualPrice] = useState(0);
  const [userEstimate, setUserEstimate] = useState(0);

  // Animation & Scan feedback
  const [scanning, setScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanResult, setScanResult] = useState<{
    margin: number;
    success: boolean;
    estimated: number;
    actual: number;
  } | null>(null);

  const [gameOver, setGameOver] = useState(false);
  const [gameWon, setGameWon] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const getMarginLimit = () => {
    if (selectedDifficulty === "easy") return 20; // 20%
    if (selectedDifficulty === "hard") return 4; // 4%
    return 10; // medium 10%
  };

  const getDifficultyXP = () => {
    if (selectedDifficulty === "hard") return 150;
    if (selectedDifficulty === "medium") return 100;
    return 50;
  };

  const loadItem = (lvl: number) => {
    // Pick random item from catalog
    const index = Math.floor(Math.random() * SCI_FI_CATALOG.length);
    const item = SCI_FI_CATALOG[index];
    
    // Set actual random exact price in range
    const diff = item.maxPrice - item.minPrice;
    const exact = Math.floor(item.minPrice + Math.random() * diff);
    
    setCurrentItem(item);
    setActualPrice(exact);
    setUserEstimate(Math.floor((item.minPrice + item.maxPrice) / 2));
    setScanResult(null);
    setScanning(false);
    setScanProgress(0);
  };

  const initGame = (mode: "daily" | "random", diff: "easy" | "medium" | "hard") => {
    playReveal();
    setScore(0);
    setLevel(1);
    setStrikes(0);
    setGameOver(false);
    setGameWon(false);
    setIsModalOpen(false);
    setPlaying(true);
    
    const target = diff === "hard" ? 4 : 3;
    setTargetLevel(target);
    
    // Load first item
    loadItem(1);
  };

  const handleEstimateChange = (val: number) => {
    setUserEstimate(val);
  };

  const handleConfirmBid = () => {
    if (!currentItem || scanning || scanResult) return;

    playClick();
    setScanning(true);
    
    // Simulate biometric futuristic scanning ticks
    let progress = 0;
    const scanInterval = setInterval(() => {
      progress += 5;
      setScanProgress(progress);
      playScanTick(progress);

      if (progress >= 100) {
        clearInterval(scanInterval);
        
        // Final evaluation
        const diffAbs = Math.abs(userEstimate - actualPrice);
        const marginPct = (diffAbs / actualPrice) * 100;
        
        const success = marginPct <= getMarginLimit();
        
        setScanResult({
          margin: parseFloat(marginPct.toFixed(2)),
          success,
          estimated: userEstimate,
          actual: actualPrice
        });

        setScanning(false);

        if (success) {
          playSuccess();
          // Points based on closeness
          const bonus = Math.max(0, Math.floor(100 - marginPct * 3));
          setScore(prev => prev + 100 + bonus);
        } else {
          playError();
          setStrikes(prev => prev + 1);
        }
      }
    }, 80);
  };

  const handleNextAction = () => {
    if (!scanResult) return;

    if (scanResult.success) {
      const nextLvl = level + 1;
      if (nextLvl > targetLevel) {
        // WIN GAME
        setGameWon(true);
        setGameOver(true);
        setIsModalOpen(true);
        const xp = getDifficultyXP();
        updateGameProgress("tebak-harga", xp, true);
      } else {
        setLevel(nextLvl);
        loadItem(nextLvl);
      }
    } else {
      // Striking checks
      const nextStrikes = strikes;
      if (nextStrikes >= 3) {
        // LOSE
        setGameWon(false);
        setGameOver(true);
        setIsModalOpen(true);
      } else {
        // Retry or reload new item at same level
        loadItem(level);
      }
    }
  };

  const handleExit = () => {
    playClick();
    setPlaying(false);
    setSelectedMode(null);
    setSelectedDifficulty(null);
    setCurrentItem(null);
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
                  <div className="w-16 h-16 mx-auto rounded-2xl bg-slate-50 flex items-center justify-center border border-slate-200/50 shadow-inner">
                    <BadgeDollarSign className="w-8 h-8 text-[#00E5FF] animate-pulse" />
                  </div>
                  <h2 className="text-3xl font-black text-slate-800 tracking-tight">Tebak Harga</h2>
                  <span className="text-[10px] font-black bg-blue-50 text-blue-500 border border-blue-100 rounded-full px-3 py-1 uppercase tracking-widest">
                    Cognitive • Speculative Bidding
                  </span>
                </div>

                <div className="bg-slate-50 border border-slate-100 rounded-xl p-6 text-left space-y-4 max-w-md mx-auto">
                  <p className="text-sm text-slate-500 leading-relaxed">
                    Evaluasi katalog perlengkapan sains futuristik kelas tinggi. Geser pengukur penawaran untuk memperkirakan nilai pasar item dengan margin error sekecil mungkin. Sensor portal akan menscan harga sesungguhnya!
                  </p>
                </div>

                <Button 
                  onClick={() => {
                    playClick();
                    setPlaying(true);
                  }} 
                  className="w-full max-w-sm h-14 bg-slate-900 text-white rounded-xl font-bold tracking-wide hover:bg-slate-800 shadow-[0_10px_25px_rgba(0,0,0,0.1)] hover:-translate-y-0.5 transition-all cursor-pointer"
                >
                  Mulai Spekulasi Bidding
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
                gameName="Tebak Harga"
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
                      <h2 className="text-lg font-black text-slate-800 tracking-tight">Tebak Harga</h2>
                      <span className="text-[9px] font-bold text-[#00E5FF] tracking-widest uppercase">Target: Evaluasi {level}/{targetLevel} ({selectedDifficulty})</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {/* Strikes Indicator */}
                    <div className="flex gap-1">
                      {Array.from({ length: 3 }).map((_, idx) => (
                        <div
                          key={idx}
                          className={`w-3.5 h-3.5 rounded-full border transition-colors duration-300 ${
                            idx < strikes 
                              ? "bg-red-500 border-red-600 shadow-[0_0_8px_rgba(239,68,68,0.4)]" 
                              : "bg-slate-100 border-slate-200"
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

                {/* Catalog Item Description */}
                {currentItem && (
                  <div className="space-y-6">
                    <div className="bg-slate-50 border border-slate-150 rounded-2xl p-6 text-center space-y-4 max-w-lg mx-auto relative overflow-hidden">
                      <div className="absolute top-2 right-2 flex items-center gap-1.5 px-3 py-1 bg-[#00E5FF]/10 border border-[#00E5FF]/20 text-[#00E5FF] rounded-full">
                        <Flame className="w-3.5 h-3.5 animate-pulse" />
                        <span className="text-[9px] font-black tracking-wider uppercase">TOLERANSI ±{getMarginLimit()}%</span>
                      </div>

                      <div className="w-16 h-16 mx-auto rounded-3xl bg-slate-900 flex items-center justify-center text-4xl shadow-md">
                        {currentItem.symbol}
                      </div>

                      <div className="space-y-2">
                        <h3 className="text-xl font-black text-slate-800 tracking-tight">{currentItem.name}</h3>
                        <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">{currentItem.description}</p>
                      </div>

                      {/* Estimate Boundaries */}
                      <div className="flex justify-between items-center text-xs font-bold text-slate-400 pt-2 font-mono">
                        <span>Min: ${currentItem.minPrice.toLocaleString("id-ID")}</span>
                        <span>Max: ${currentItem.maxPrice.toLocaleString("id-ID")}</span>
                      </div>
                    </div>

                    {/* Estimation Interactive Slider / Dial */}
                    <div className="space-y-4 max-w-md mx-auto py-4">
                      <div className="flex justify-between items-center bg-slate-900 border border-slate-950 p-4 rounded-2xl shadow-inner text-white">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">PENAWARAN ANDA:</span>
                        <span className="text-2xl font-black font-mono tracking-tight text-[#00E5FF]">
                          ${userEstimate.toLocaleString("id-ID")}
                        </span>
                      </div>

                      <div className="px-2">
                        <input
                          type="range"
                          min={currentItem.minPrice}
                          max={currentItem.maxPrice}
                          value={userEstimate}
                          onChange={(e) => handleEstimateChange(parseInt(e.target.value))}
                          disabled={scanning || !!scanResult}
                          className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-slate-900 focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Scanner progress bar */}
                    {scanning && (
                      <div className="max-w-md mx-auto space-y-2">
                        <div className="flex justify-between text-[9px] font-bold text-[#00E5FF] tracking-wider uppercase">
                          <span>MENGANALISA HARGA PASAR UTAMA...</span>
                          <span>{scanProgress}%</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-gradient-to-r from-blue-400 to-[#00E5FF] transition-all duration-75"
                            style={{ width: `${scanProgress}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Scan Evaluation Report Results */}
                    {scanResult && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`max-w-md mx-auto border rounded-2xl p-5 text-center space-y-4 ${
                          scanResult.success
                            ? "bg-emerald-50/50 border-emerald-200 text-emerald-800"
                            : "bg-red-50/50 border-red-200 text-red-800"
                        }`}
                      >
                        <div className="space-y-1">
                          <h4 className="text-lg font-black tracking-tight uppercase">
                            {scanResult.success ? "SYS_BID_APPROVED" : "SYS_BID_REJECTED"}
                          </h4>
                          <p className="text-xs">
                            {scanResult.success 
                              ? `Estimasi Anda sangat presisi! Margin kesalahan hanya ${scanResult.margin}%`
                              : `Estimasi melampaui batas toleransi. Selisih margin Anda mencapai ${scanResult.margin}%`
                            }
                          </p>
                        </div>

                        <div className="grid grid-cols-2 gap-4 border-t border-dashed py-3 font-mono text-xs font-bold">
                          <div>
                            <div className="text-[9px] text-slate-400 uppercase tracking-widest">Estimasi</div>
                            <div className="text-sm font-black">${scanResult.estimated.toLocaleString("id-ID")}</div>
                          </div>
                          <div>
                            <div className="text-[9px] text-slate-400 uppercase tracking-widest">Harga Asli</div>
                            <div className="text-sm font-black">${scanResult.actual.toLocaleString("id-ID")}</div>
                          </div>
                        </div>

                        <Button 
                          onClick={handleNextAction}
                          className={`w-full h-11 text-white font-bold rounded-xl shadow-md cursor-pointer ${
                            scanResult.success 
                              ? "bg-emerald-600 hover:bg-emerald-700" 
                              : "bg-red-600 hover:bg-red-700"
                          }`}
                        >
                          {scanResult.success ? "Lanjutkan Bidding" : strikes >= 3 ? "Tampilkan Hasil Akhir" : "Coba Ulang Item"}
                        </Button>
                      </motion.div>
                    )}

                    {/* Initial bid confirmation button */}
                    {!scanning && !scanResult && (
                      <div className="flex justify-center pt-2">
                        <Button
                          onClick={handleConfirmBid}
                          className="w-full max-w-sm h-13 bg-slate-900 text-white rounded-xl font-bold tracking-wide hover:bg-slate-800 shadow-[0_10px_20px_rgba(0,0,0,0.15)] cursor-pointer"
                        >
                          Konfirmasi Penawaran Bid
                        </Button>
                      </div>
                    )}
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
        title={gameWon ? "Bidding Spekulatif Berhasil!" : "Estimasi Gagal"}
        subtitle="Speculative Valuation Report"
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
              {gameWon ? "VALUATION_APPROVED" : "SYS_OVERHEAT_LIMIT"}
            </h3>
            <p className="text-sm text-slate-500 max-w-sm mx-auto leading-relaxed">
              {gameWon 
                ? `Selamat! Anda berhasil membuktikan kompetensi speculative bidding dengan mengevaluasi ${targetLevel} item secara akurat, meraih skor akhir ${score}!`
                : "Akumulasi strike margin penawaran Anda habis. Kalibrasi estimasi Anda kembali!"}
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
