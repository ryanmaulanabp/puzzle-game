"use client";

import { useState, useEffect, useRef } from "react";
import { SpaceModal } from "../shared/SpaceModal";
import { Button } from "@/components/ui/button";
import { useStore } from "@/store/useStore";
import { playClick, playSuccess, playError, playScanTick } from "@/lib/sound";
import { motion, AnimatePresence } from "framer-motion";
import { Fingerprint, Terminal, User, Sparkles } from "lucide-react";

interface BiometricLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const AVATAR_OPTIONS = [
  { name: "Astro-Navigator", icon: "🚀", desc: "Pakar navigasi orbit & logika spasial" },
  { name: "AI-Overseer", icon: "🧠", desc: "Sistem kecerdasan sentral pengawas deck" },
  { name: "Quantum Engineer", icon: "⚡", desc: "Spesialis kriptografi kuantum & fusi" },
  { name: "Bios-Scientist", icon: "🔬", desc: "Peneliti bioinformatika & analisis modular" },
];

export function BiometricLoginModal({ isOpen, onClose }: BiometricLoginModalProps) {
  const login = useStore((state) => state.login);
  
  const [codename, setCodename] = useState("");
  const [selectedAvatar, setSelectedAvatar] = useState(AVATAR_OPTIONS[0]);
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanStatus, setScanStatus] = useState("AWAITING BIO-SIGNATURE...");
  const [errorText, setErrorText] = useState("");

  const codenameRef = useRef(codename);
  const avatarRef = useRef(selectedAvatar);
  const loginRef = useRef(login);
  const onCloseRef = useRef(onClose);

  codenameRef.current = codename;
  avatarRef.current = selectedAvatar;
  loginRef.current = login;
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) {
      // Reset state when closed
      setIsScanning(false);
      setScanProgress(0);
      setErrorText("");
      setScanStatus("AWAITING BIO-SIGNATURE...");
    }
  }, [isOpen]);

  const handleStartScan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!codename.trim()) {
      setErrorText("Harap masukkan sandi operatur (Codename)!");
      playError();
      return;
    }
    setErrorText("");
    setIsScanning(true);
    playClick();

    // Start simulation progress
    setScanProgress(0);
  };

  // Scanning loop effect - stable dependent only on isScanning
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isScanning) {
      interval = setInterval(() => {
        setScanProgress((prev) => {
          if (prev >= 100) {
            clearInterval(interval);
            return 100;
          }
          const next = prev + 5;
          
          // Generate synthesizer click sound safely
          playScanTick(next);

          // Update scan status text
          if (next < 25) {
            setScanStatus("MENYINKRONKAN MATRIX PORTAL...");
          } else if (next < 60) {
            setScanStatus("MENSKAN DATA SENSOR BIOMETRIK...");
          } else if (next < 85) {
            setScanStatus("MEMVERIFIKASI TANDA TANGAN KRIPTOGRAFI...");
          } else if (next < 100) {
            setScanStatus("MENGOTORISASI KONSOL UTAMA...");
          } else {
            setScanStatus("AKSES DISETUJUI! SELAMAT DATANG.");
            
            // Trigger login when reaching 100%
            playSuccess();
            setTimeout(() => {
              loginRef.current(codenameRef.current, avatarRef.current.icon);
              onCloseRef.current();
            }, 800);
          }

          return next;
        });
      }, 100);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isScanning]);

  const handleAvatarSelect = (avatar: typeof AVATAR_OPTIONS[0]) => {
    playClick();
    setSelectedAvatar(avatar);
  };

  return (
    <SpaceModal
      isOpen={isOpen}
      onClose={onClose}
      title="Otorisasi Biometrik"
      subtitle="Mainframe Deck Access Portal"
      size="md"
    >
      <AnimatePresence mode="wait">
        {!isScanning ? (
          <motion.form
            key="login-form"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            onSubmit={handleStartScan}
            className="space-y-6"
          >
            <div className="space-y-2">
              <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-[#00E5FF]" /> Operative Codename
              </label>
              <div className="relative">
                <input
                  type="text"
                  maxLength={15}
                  value={codename}
                  onChange={(e) => setCodename(e.target.value)}
                  placeholder="Contoh: ARCHON-07"
                  className="w-full h-12 pl-10 pr-4 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#00E5FF] focus:ring-1 focus:ring-[#00E5FF] outline-none text-slate-800 font-bold tracking-wide transition-all shadow-inner placeholder:text-slate-300"
                />
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-4" />
              </div>
              {errorText && (
                <p className="text-[10px] font-black text-red-500 uppercase tracking-wider">{errorText}</p>
              )}
            </div>

            <div className="space-y-3">
              <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#00E5FF]" /> Cybernetic Avatar Role
              </label>
              
              <div className="grid grid-cols-2 gap-3">
                {AVATAR_OPTIONS.map((opt) => {
                  const isSelected = selectedAvatar.name === opt.name;
                  return (
                    <button
                      key={opt.name}
                      type="button"
                      onClick={() => handleAvatarSelect(opt)}
                      className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between h-24 relative overflow-hidden group cursor-pointer
                        ${isSelected 
                          ? "border-[#00E5FF] bg-[#00E5FF]/5 shadow-[0_4px_12px_rgba(0,229,255,0.05)]" 
                          : "border-slate-100 bg-slate-50 hover:bg-slate-100/50 hover:border-slate-200"
                        }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="text-2xl">{opt.icon}</span>
                        {isSelected && (
                          <span className="w-1.5 h-1.5 rounded-full bg-[#00E5FF] animate-ping" />
                        )}
                      </div>
                      <div>
                        <div className="text-xs font-black text-slate-800 tracking-tight leading-none mb-1">
                          {opt.name}
                        </div>
                        <p className="text-[8px] text-slate-400 font-medium leading-tight">
                          {opt.desc}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <Button
              type="submit"
              className="w-full h-12 bg-slate-900 text-white rounded-xl font-bold tracking-wide hover:bg-slate-800 shadow-md group mt-2"
            >
              Luncurkan Pemindai Biometrik
            </Button>
          </motion.form>
        ) : (
          <motion.div
            key="scan-animation"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="flex flex-col items-center justify-center py-6 space-y-6 relative"
          >
            {/* Holographic scanner layout */}
            <div className="w-36 h-36 rounded-3xl border border-[#00E5FF]/30 bg-slate-50 relative flex items-center justify-center overflow-hidden shadow-inner">
              <Fingerprint className="w-20 h-20 text-slate-300 animate-pulse" />
              
              {/* Glowing laser bar */}
              <motion.div
                initial={{ top: "0%" }}
                animate={{ top: ["0%", "100%", "0%"] }}
                transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                className="w-full h-0.5 bg-[#00E5FF] shadow-[0_0_15px_#00E5FF] absolute z-10"
              />
              
              {/* Scan glass green overlay */}
              <div className="absolute inset-0 bg-[#00E5FF]/5 pointer-events-none" />
            </div>

            <div className="w-full text-center space-y-3">
              <h4 className="text-xs font-mono font-black text-slate-600 tracking-wider">
                {scanStatus}
              </h4>
              
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden border border-slate-200/50 relative">
                <div 
                  className="h-full bg-gradient-to-r from-blue-400 to-[#00E5FF] rounded-full transition-all duration-100" 
                  style={{ width: `${scanProgress}%` }}
                />
              </div>

              <span className="text-[10px] font-black font-mono text-slate-400">
                LATTICE SYNAPSE CORRELATION: {scanProgress}%
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </SpaceModal>
  );
}
