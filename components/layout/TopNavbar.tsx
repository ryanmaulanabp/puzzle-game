"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Gamepad2, ArrowLeft, Trophy, Volume2, VolumeX, ShieldAlert, UserCheck } from "lucide-react";
import { useStore } from "@/store/useStore";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { getMuteState, setMuteState, playClick } from "@/lib/sound";
import { BiometricLoginModal } from "./BiometricLoginModal";
import { OperativeDossierModal } from "./OperativeDossierModal";

export function TopNavbar() {
  const pathname = usePathname();
  const totalScore = useStore((state) => state.totalScore);
  const user = useStore((state) => state.user);
  const isHydrated = useStore((state) => state.totalScore !== undefined);
  const isHome = pathname === "/";
  
  const [muted, setMuted] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isDossierOpen, setIsDossierOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMuted(getMuteState());
    setMounted(true);
  }, []);

  const toggleMute = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    setMuteState(nextMuted);
    if (!nextMuted) {
      setTimeout(() => playClick(), 50);
    }
  };

  const handleNavClick = () => {
    playClick();
  };

  const triggerLogin = () => {
    playClick();
    setIsLoginOpen(true);
  };

  const triggerDossier = () => {
    playClick();
    setIsDossierOpen(true);
  };

  // Compute futuristic portal rank based on score
  const computedScore = isHydrated ? totalScore : 0;
  const level = Math.floor(computedScore / 150) + 1;
  const nextLevelXp = level * 150;
  const prevLevelXp = (level - 1) * 150;
  const xpPercentage = Math.min(100, Math.max(0, ((computedScore - prevLevelXp) / (nextLevelXp - prevLevelXp)) * 100));

  // Determine active profile card details
  const activeUser = mounted && isHydrated ? user : null;

  return (
    <>
      <div className="w-full h-16 fixed top-0 left-0 z-50 bg-white/70 backdrop-blur-xl border-b border-[#00E5FF]/20 flex items-center justify-between px-6 shadow-sm">
        <div className="flex items-center gap-4">
          {!isHome ? (
            <Link href="/" onClick={handleNavClick}>
              <Button variant="ghost" size="sm" className="gap-2 text-slate-500 hover:text-[#00E5FF] hover:bg-[#00E5FF]/5 transition-all">
                <ArrowLeft className="w-4 h-4" /> Menu Utama
              </Button>
            </Link>
          ) : (
            <Link href="/" onClick={handleNavClick}>
              <div className="flex items-center gap-2 cursor-pointer group">
                <div className="relative w-8 h-8 rounded-lg bg-gradient-to-tr from-[#00E5FF] to-blue-500 flex items-center justify-center shadow-md group-hover:scale-105 transition-transform duration-300">
                  <Gamepad2 className="w-5 h-5 text-white animate-pulse" />
                  <div className="absolute inset-0 rounded-lg bg-[#00E5FF]/30 blur-sm group-hover:opacity-100 opacity-50 transition-opacity" />
                </div>
                <h1 className="text-xl font-black tracking-tight text-slate-900">
                  Portal<span className="text-[#00E5FF] holo-glow">Sains</span>
                </h1>
              </div>
            </Link>
          )}
        </div>

        <div className="flex items-center gap-4">
          {/* Profile Capsule or Login Trigger */}
          {activeUser && activeUser.isLoggedIn ? (
            <button 
              onClick={triggerDossier}
              className="flex items-center gap-2.5 px-3 py-1.5 rounded-2xl bg-[#00E5FF]/5 border border-[#00E5FF]/25 hover:bg-[#00E5FF]/10 transition-all cursor-pointer shadow-sm group relative overflow-hidden"
            >
              <span className="text-base group-hover:scale-110 transition-transform">{activeUser.avatar}</span>
              <span className="text-xs font-black text-slate-800 tracking-wide font-mono hidden xs:inline-block">
                {activeUser.codename}
              </span>
              <div className="absolute top-0 right-0 w-1 h-full bg-[#00E5FF] opacity-75" />
            </button>
          ) : (
            <button
              onClick={triggerLogin}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-slate-900 text-white font-black text-[10px] uppercase tracking-wider hover:bg-slate-800 hover:-translate-y-0.5 transition-all shadow-sm cursor-pointer border border-slate-950"
            >
              <UserCheck className="w-3.5 h-3.5" /> Otorisasi
            </button>
          )}

          {/* Level and Score Indicator */}
          <div className="flex items-center gap-3">
            <div className="hidden md:flex flex-col items-end">
              <span className="text-[10px] font-bold text-[#00E5FF] uppercase tracking-widest">
                {activeUser ? "Operative Active" : "Deck Cadet"}
              </span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <div className="w-20 h-1.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200/50">
                  <div 
                    className="h-full bg-gradient-to-r from-blue-400 to-[#00E5FF] rounded-full transition-all duration-500" 
                    style={{ width: `${xpPercentage}%` }}
                  />
                </div>
                <span className="text-[10px] font-black text-slate-400">LVL {level}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 px-3 sm:px-4 py-1.5 rounded-xl bg-gradient-to-r from-slate-50 to-white border border-[#00E5FF]/20 shadow-sm relative overflow-hidden group">
              <Trophy className="w-4 h-4 text-yellow-500 group-hover:rotate-12 transition-transform duration-300" />
              <span className="text-xs sm:text-sm font-black text-slate-800 tracking-wider">
                {computedScore.toLocaleString()} <span className="text-[10px] text-slate-400 font-bold font-sans">XP</span>
              </span>
              <div className="absolute top-0 right-0 w-1 h-full bg-[#00E5FF]" />
            </div>
          </div>

          {/* Audio Mute Switch */}
          <Button
            variant="outline"
            size="icon"
            onClick={toggleMute}
            className="w-9 h-9 rounded-xl border-slate-200 text-slate-500 hover:text-[#00E5FF] hover:border-[#00E5FF]/40 hover:bg-[#00E5FF]/5 transition-all shadow-sm"
            title={muted ? "Unmute Audio" : "Mute Audio"}
          >
            {muted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-[#00E5FF]" />}
          </Button>
        </div>
      </div>

      {/* Modals Mounting */}
      <BiometricLoginModal isOpen={isLoginOpen} onClose={() => setIsLoginOpen(false)} />
      {activeUser && (
        <OperativeDossierModal isOpen={isDossierOpen} onClose={() => setIsDossierOpen(false)} />
      )}
    </>
  );
}
