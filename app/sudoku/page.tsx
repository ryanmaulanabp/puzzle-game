"use client";

import { useSudokuStore } from "@/store/useSudokuStore";
import { ModeSelection } from "@/components/shared/ModeSelection";
import { SudokuGame } from "@/components/sudoku/SudokuGame";
import { motion, AnimatePresence } from "framer-motion";
import { GameMode, GameDifficulty } from "@/store/types";

export default function SudokuPage() {
  const activeMode = useSudokuStore((state) => state.activeMode);
  const setActiveMode = useSudokuStore((state) => state.setActiveMode);
  const initRandomGame = useSudokuStore((state) => state.initRandomGame);

  const handleSelectMode = (mode: GameMode, difficulty?: GameDifficulty) => {
    if (!difficulty) return;
    setActiveMode(mode, difficulty);
    if (mode === 'random') {
      initRandomGame(difficulty);
    }
  };

  return (
    <AnimatePresence mode="wait">
      {!activeMode ? (
        <motion.div
          key="selection"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
        >
          <ModeSelection onSelect={handleSelectMode} gameName="Sudoku Harian" hasDifficulty />
        </motion.div>
      ) : (
        <motion.div
          key="game"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <SudokuGame />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
