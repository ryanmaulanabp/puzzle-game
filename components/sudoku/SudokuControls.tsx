"use client";
import { useSudokuStore } from "@/store/useSudokuStore";
import { Button } from "@/components/ui/button";
import { PenTool, Eraser, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { playClick, playReveal } from "@/lib/sound";

export function SudokuControls() {
  const store = useSudokuStore();
  const mode = store.activeMode;
  if (!mode) return null;

  const { notesMode, hintsLeft } = store[mode].progress;

  const handleNotesToggle = () => {
    playClick();
    store.toggleNotesMode();
  };

  const handleErase = () => {
    playClick();
    store.eraseCell();
  };

  const handleQuantumHint = () => {
    if (hintsLeft <= 0) return;
    playReveal();
    store.useQuantumHint();
  };

  const handleNumberInput = (n: number) => {
    playClick();
    store.inputNumber(n);
  };

  return (
    <div className="w-full max-w-md mx-auto mt-8 space-y-4 px-2">
      {/* Top command buttons */}
      <div className="flex justify-center gap-2 mb-6">
        <Button 
          variant={notesMode ? "cyber" : "outline"} 
          onClick={handleNotesToggle}
          className={cn(
            "flex-1 h-14 rounded-xl font-black text-[10px] uppercase tracking-wider transition-all duration-300 gap-1.5 border border-slate-200 bg-white/50 text-slate-600",
            notesMode && "bg-[#00E5FF]/10 text-[#00E5FF] border-[#00E5FF]/30 shadow-[0_0_15px_rgba(0,229,255,0.25)] hover:bg-[#00E5FF]/20"
          )}
        >
          <PenTool className="w-3.5 h-3.5" /> 
          Notes: {notesMode ? 'Active' : 'Standby'}
        </Button>
        <Button 
          variant="outline" 
          onClick={handleErase}
          className="flex-1 h-14 rounded-xl font-black text-[10px] uppercase tracking-wider border-slate-200 text-rose-500 hover:text-rose-600 hover:bg-rose-50/50 hover:border-rose-300 bg-white/50 transition-all duration-300 gap-1.5"
        >
          <Eraser className="w-3.5 h-3.5" /> Erase
        </Button>
        <Button 
          variant="outline" 
          onClick={handleQuantumHint}
          disabled={hintsLeft <= 0}
          className="flex-1 h-14 rounded-xl font-black text-[10px] uppercase tracking-wider border-slate-200 text-cyan-500 hover:text-cyan-600 hover:bg-cyan-50/50 hover:border-cyan-300 bg-white/50 transition-all duration-300 gap-1.5 disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <Zap className="w-3.5 h-3.5 fill-current" /> Hint: {hintsLeft}
        </Button>
      </div>

      {/* Numerical Keyboard */}
      <div className="grid grid-cols-3 gap-3">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => (
          <Button
            key={n}
            variant="outline"
            className="h-16 rounded-2xl text-2xl font-black text-slate-700 bg-white/60 hover:text-[#00E5FF] hover:border-[#00E5FF]/40 hover:bg-[#00E5FF]/5 transition-all shadow-sm border border-slate-200/80 active:scale-95 cursor-pointer"
            onClick={() => handleNumberInput(n)}
          >
            {n}
          </Button>
        ))}
      </div>
    </div>
  );
}
