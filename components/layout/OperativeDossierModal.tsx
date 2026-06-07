"use client";

import { SpaceModal } from "../shared/SpaceModal";
import { Button } from "@/components/ui/button";
import { useStore } from "@/store/useStore";
import { playClick } from "@/lib/sound";
import { ShieldAlert, Award, Calendar, LogOut, Trophy, CheckCircle2 } from "lucide-react";

interface OperativeDossierModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const MEDAL_GLOSSARY = [
  { id: "Grid Commander", name: "Grid Commander", icon: "🎯", desc: "Berhasil meluruskan matrix Sudoku Harian", rarity: "Common" },
  { id: "Decryption Specialist", name: "Decryption Specialist", icon: "🔐", desc: "Berhasil memecahkan sandi KataKunci", rarity: "Common" },
  { id: "Mine Defuser", name: "Mine Defuser", icon: "💣", desc: "Menjinakkan semua ranjau di Sapu Ranjau", rarity: "Common" },
  { id: "Binary Breaker", name: "Binary Breaker", icon: "💻", desc: "Meng-override sistem enkripsi modul minigame", rarity: "Common" },
  { id: "Elite Operative", name: "Elite Operative", icon: "🛡️", desc: "Membuktikan keunggulan dengan mencapai 300+ XP", rarity: "Rare" },
  { id: "Grandmaster", name: "Grandmaster", icon: "👑", desc: "Mencapai level pemahaman kognitif tertinggi (600+ XP)", rarity: "Ultra" },
  { id: "Tri-Sector Dominator", name: "Tri-Sector Dominator", icon: "🌌", desc: "Menyelesaikan sekurangnya 3 modul sektor berbeda", rarity: "Rare" },
  { id: "System Overlord", name: "System Overlord", icon: "🚀", desc: "Meretas dan meng-override 10+ modul sistem", rarity: "Legendary" },
];

export function OperativeDossierModal({ isOpen, onClose }: OperativeDossierModalProps) {
  const { user, achievements, logout, totalScore, gamesProgress } = useStore();

  if (!user) return null;

  const handleLogout = () => {
    playClick();
    logout();
    onClose();
  };

  // Level calculations
  const level = Math.floor(totalScore / 150) + 1;
  const nextLevelXp = level * 150;
  const prevLevelXp = (level - 1) * 150;
  const xpPercentage = Math.min(100, Math.max(0, ((totalScore - prevLevelXp) / (nextLevelXp - prevLevelXp)) * 100));
  const completedCount = Object.values(gamesProgress).filter(g => g.completed).length;

  return (
    <SpaceModal
      isOpen={isOpen}
      onClose={onClose}
      title="Dossier Operatur"
      subtitle="Cybernetic Intelligence File"
      size="xl"
    >
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        
        {/* Left Column: Bio telemetry & Level summary */}
        <div className="md:col-span-5 bg-slate-50 border border-slate-100 rounded-2xl p-5 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            {/* Avatar & Title */}
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#00E5FF] to-blue-500 flex items-center justify-center text-3xl shadow-md border border-[#00E5FF]/20 relative">
                <span>{user.avatar}</span>
                <span className="w-3.5 h-3.5 bg-emerald-500 border-2 border-white rounded-full absolute -top-1 -right-1 animate-pulse" />
              </div>
              <div className="space-y-0.5">
                <div className="text-base font-black text-slate-800 tracking-tight">{user.codename}</div>
                <div className="text-[10px] font-black text-[#00E5FF] uppercase tracking-widest">RANK: DECK CADET</div>
              </div>
            </div>

            {/* Registration date */}
            <div className="flex items-center gap-2 border-t border-slate-200/50 pt-3 text-[10px] font-bold text-slate-400">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>TEREGISTRASI: {user.registrationDate}</span>
            </div>

            {/* Level progression meter */}
            <div className="space-y-1.5 pt-2">
              <div className="flex justify-between items-center text-[10px] font-black text-slate-500 uppercase tracking-wider">
                <span>Evaluasi Kognisi</span>
                <span>LVL {level}</span>
              </div>
              <div className="w-full h-2.5 bg-slate-200/50 rounded-full overflow-hidden border border-slate-200">
                <div 
                  className="h-full bg-gradient-to-r from-blue-400 to-[#00E5FF] rounded-full transition-all duration-500" 
                  style={{ width: `${xpPercentage}%` }}
                />
              </div>
              <div className="flex justify-between items-center text-[9px] font-black text-slate-400">
                <span>XP {totalScore - prevLevelXp} / 150</span>
                <span>TOTAL SCORE: {totalScore} XP</span>
              </div>
            </div>
          </div>

          {/* Quick stats & Sign Out */}
          <div className="space-y-4 pt-4 border-t border-slate-200/50">
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="bg-white border border-slate-100 rounded-xl p-3 shadow-sm">
                <div className="text-lg font-black text-slate-800">{completedCount}</div>
                <div className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Modul Selesai</div>
              </div>
              <div className="bg-white border border-slate-100 rounded-xl p-3 shadow-sm">
                <div className="text-lg font-black text-slate-800">{achievements.length}</div>
                <div className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Medali Diraih</div>
              </div>
            </div>

            <Button
              onClick={handleLogout}
              variant="outline"
              className="w-full h-11 border-red-100 hover:border-red-200 text-red-500 hover:bg-red-50/50 rounded-xl font-bold tracking-wide transition-all gap-2"
            >
              <LogOut className="w-4 h-4" /> De-otorisasi Koneksi
            </Button>
          </div>
        </div>

        {/* Right Column: Achievements & Medals collection */}
        <div className="md:col-span-7 space-y-4">
          <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
            <Award className="w-4 h-4 text-[#00E5FF]" /> Operative Medal Cabinet
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[360px] overflow-y-auto pr-1">
            {MEDAL_GLOSSARY.map((medal) => {
              const isUnlocked = achievements.includes(medal.id);
              
              let rarityBg = "bg-slate-100 text-slate-500";
              if (isUnlocked) {
                if (medal.rarity === "Rare") rarityBg = "bg-blue-50 text-blue-500 border border-blue-200/60";
                else if (medal.rarity === "Ultra") rarityBg = "bg-purple-50 text-purple-500 border border-purple-200/60";
                else if (medal.rarity === "Legendary") rarityBg = "bg-yellow-50 text-yellow-500 border border-yellow-200/60";
                else rarityBg = "bg-cyan-50 text-cyan-600 border border-cyan-200/60";
              }

              return (
                <div
                  key={medal.id}
                  className={`p-3 rounded-2xl border transition-all flex gap-3 items-center relative overflow-hidden
                    ${isUnlocked 
                      ? "border-slate-200/80 bg-white hover:border-[#00E5FF]/30 shadow-sm" 
                      : "border-slate-100 bg-slate-50/40 opacity-40 select-none"
                    }`}
                >
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl shrink-0 ${isUnlocked ? "bg-slate-50 shadow-inner" : "bg-slate-100 grayscale"}`}>
                    {medal.icon}
                  </div>
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-black text-slate-800 tracking-tight truncate">
                        {medal.name}
                      </span>
                      {isUnlocked && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      )}
                    </div>
                    <p className="text-[9px] text-slate-400 leading-tight font-medium">
                      {medal.desc}
                    </p>
                    {isUnlocked && (
                      <span className={`inline-block text-[7px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-full mt-1 ${rarityBg}`}>
                        {medal.rarity}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </SpaceModal>
  );
}
