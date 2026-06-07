"use client";

import { useSudokuStore } from "@/store/useSudokuStore";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { playClick } from "@/lib/sound";

export function SudokuBoard() {
  const store = useSudokuStore();
  const mode = store.activeMode;
  if (!mode) return null;

  const { grid, selectedCell } = store[mode].progress;

  const isSelected = (r: number, c: number) => selectedCell?.r === r && selectedCell?.c === c;
  
  const isRelated = (r: number, c: number) => {
    if (!selectedCell) return false;
    if (isSelected(r, c)) return false;
    // same row or col
    if (selectedCell.r === r || selectedCell.c === c) return true;
    // same block
    const br = Math.floor(r / 3);
    const bc = Math.floor(c / 3);
    const sbr = Math.floor(selectedCell.r / 3);
    const sbc = Math.floor(selectedCell.c / 3);
    return br === sbr && bc === sbc;
  };

  const isSameValue = (val: number | null) => {
    if (val === null || !selectedCell) return false;
    const selectedVal = grid[selectedCell.r][selectedCell.c].value;
    return selectedVal === val;
  };

  const handleSelect = (r: number, c: number) => {
    playClick();
    store.selectCell(r, c);
  };

  return (
    <div className="glass-panel border-[#00E5FF]/20 p-2 rounded-2xl shadow-[0_24px_50px_rgba(0,229,255,0.05)] select-none max-w-full overflow-hidden">
      <div className="grid grid-cols-9 gap-[1px] bg-slate-200/80 rounded-lg overflow-hidden border border-slate-200/80">
        {grid.map((row, rIdx) => 
          row.map((cell, cIdx) => {
            // Apply thicker borders for 3x3 blocks
            const rightBorder = cIdx === 2 || cIdx === 5 ? 'border-r-2 border-r-slate-400/80' : '';
            const bottomBorder = rIdx === 2 || rIdx === 5 ? 'border-b-2 border-b-slate-400/80' : '';
            
            const selected = isSelected(rIdx, cIdx);
            const related = isRelated(rIdx, cIdx);
            const sameVal = !selected && isSameValue(cell.value);

            let bgClass = 'bg-white hover:bg-slate-50/50';
            if (selected) {
              bgClass = 'bg-[#00E5FF]/20 shadow-[inset_0_0_8px_rgba(0,229,255,0.2)]';
            } else if (sameVal) {
              bgClass = 'bg-[#00E5FF]/10 font-bold';
            } else if (related) {
              bgClass = 'bg-sky-50/40';
            }

            let textClass = 'text-slate-800';
            if (!cell.isFixed) textClass = 'text-blue-500 font-semibold';
            if (cell.isError) {
              bgClass = 'bg-rose-50 border border-rose-200';
              textClass = 'text-rose-600 font-black';
            }

            return (
              <div
                key={`${rIdx}-${cIdx}`}
                onClick={() => handleSelect(rIdx, cIdx)}
                className={cn(
                  "w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 flex items-center justify-center text-lg sm:text-2xl font-bold cursor-pointer transition-all duration-150 relative border-slate-200",
                  bgClass, textClass, rightBorder, bottomBorder,
                  selected && "border-2 border-[#00E5FF]/80 z-10"
                )}
              >
                {cell.value !== null ? (
                  <motion.span
                    initial={{ scale: 0.82, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 260, damping: 18 }}
                  >
                    {cell.value}
                  </motion.span>
                ) : (
                  <div className="grid grid-cols-3 grid-rows-3 w-full h-full p-1 opacity-80">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => (
                      <div key={n} className="flex items-center justify-center">
                        {cell.notes.includes(n) && (
                          <span className="text-[9px] sm:text-[10px] text-slate-400 font-bold leading-none">{n}</span>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Laser Corner Brackets on selected cell */}
                {selected && (
                  <>
                    <div className="absolute top-0 left-0 w-1.5 h-1.5 border-t-2 border-l-2 border-[#00E5FF]" />
                    <div className="absolute top-0 right-0 w-1.5 h-1.5 border-t-2 border-r-2 border-[#00E5FF]" />
                    <div className="absolute bottom-0 left-0 w-1.5 h-1.5 border-b-2 border-l-2 border-[#00E5FF]" />
                    <div className="absolute bottom-0 right-0 w-1.5 h-1.5 border-b-2 border-r-2 border-[#00E5FF]" />
                  </>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
