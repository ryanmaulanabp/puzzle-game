"use client";

import { useKataKunciStore } from "@/store/useKataKunciStore";
import { ModeSelection } from "@/components/shared/ModeSelection";
import { KataKunciGame } from "@/components/katakunci/KataKunciGame";
import { motion, AnimatePresence } from "framer-motion";
import { GameMode, GameDifficulty } from "@/store/types";

export default function KataKunciPage() {
  const activeMode = useKataKunciStore((state) => state.activeMode);
  const setActiveMode = useKataKunciStore((state) => state.setActiveMode);
  const initRandomGame = useKataKunciStore((state) => state.initRandomGame);

  const handleSelectMode = (mode: GameMode, difficulty?: GameDifficulty) => {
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
          <ModeSelection onSelect={handleSelectMode} gameName="KataKunci" hasDifficulty />
        </motion.div>
      ) : (
        <motion.div
          key="game"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <KataKunciGame />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

