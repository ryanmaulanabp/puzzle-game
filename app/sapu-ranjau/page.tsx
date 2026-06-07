"use client";

import { useSapuRanjauStore } from "@/store/useSapuRanjauStore";
import { ModeSelection } from "@/components/shared/ModeSelection";
import { MinesweeperGame } from "@/components/sapu-ranjau/MinesweeperGame";
import { motion, AnimatePresence } from "framer-motion";
import { GameMode, GameDifficulty } from "@/store/types";

export default function SapuRanjauPage() {
  const activeMode = useSapuRanjauStore((state) => state.activeMode);
  const setActiveMode = useSapuRanjauStore((state) => state.setActiveMode);
  const initRandomGame = useSapuRanjauStore((state) => state.initRandomGame);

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
          <ModeSelection onSelect={handleSelectMode} gameName="Sapu Ranjau" hasDifficulty />
        </motion.div>
      ) : (
        <motion.div
          key="game"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <MinesweeperGame />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
