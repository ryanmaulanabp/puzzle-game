import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { GameState, GameStatus, GameDifficulty } from './types';
import { getDailySeed, seededRandom } from '@/lib/seededRandom';
import { TARGET_WORDS } from '@/data/katakunci-words';

export interface KataKunciProgress {
  guesses: string[];
  currentGuess: string;
  targetWord: string;
}

interface KataKunciStore extends GameState<KataKunciProgress> {
  activeMode: 'daily' | 'random' | null;
  activeDifficulty: GameDifficulty | null;
  setActiveMode: (mode: 'daily' | 'random', difficulty?: GameDifficulty) => void;
  addLetter: (letter: string) => void;
  removeLetter: () => void;
  submitGuess: () => void;
  initRandomGame: (difficulty?: GameDifficulty) => void;
}

const getDailyWord = (difficulty: GameDifficulty = 'medium') => {
  const rng = seededRandom(getDailySeed() + difficulty);
  const index = Math.floor(rng() * TARGET_WORDS.length);
  return TARGET_WORDS[index];
};

const getRandomWord = () => {
  const index = Math.floor(Math.random() * TARGET_WORDS.length);
  return TARGET_WORDS[index];
};

const initialProgress: KataKunciProgress = {
  guesses: [],
  currentGuess: "",
  targetWord: "",
};

export const useKataKunciStore = create<KataKunciStore>()(
  persist(
    (set, get) => ({
      activeMode: null,
      activeDifficulty: null,
      daily: {
        date: getDailySeed(),
        progress: { ...initialProgress, targetWord: getDailyWord('medium') },
        status: 'idle',
      },
      random: {
        progress: { ...initialProgress },
        status: 'idle',
      },
      
      setActiveMode: (mode, difficulty = 'easy') => set((state) => {
        const today = getDailySeed();
        
        if (mode === 'daily' && (state.daily.date !== today || state.daily.difficulty !== difficulty)) {
          return {
            activeMode: mode,
            activeDifficulty: difficulty,
            daily: {
              date: today,
              difficulty,
              progress: { ...initialProgress, targetWord: getDailyWord(difficulty) },
              status: 'playing'
            }
          };
        }
        
        if (mode === 'daily') {
          return {
            activeMode: mode,
            activeDifficulty: state.daily.difficulty || difficulty,
            daily: {
              ...state.daily,
              difficulty: state.daily.difficulty || difficulty
            }
          };
        }

        return { 
          activeMode: mode,
          activeDifficulty: difficulty
        };
      }),

      initRandomGame: (difficulty = 'easy') => set((state) => ({
        activeDifficulty: difficulty,
        random: {
          difficulty,
          progress: { ...initialProgress, targetWord: getRandomWord() },
          status: 'playing'
        }
      })),

      addLetter: (letter) => set((state) => {
        const mode = state.activeMode;
        if (!mode) return state;
        const current = state[mode];
        if (current.status !== 'playing' || current.progress.currentGuess.length >= 5) return state;

        return {
          [mode]: {
            ...current,
            progress: {
              ...current.progress,
              currentGuess: current.progress.currentGuess + letter
            }
          }
        };
      }),

      removeLetter: () => set((state) => {
        const mode = state.activeMode;
        if (!mode) return state;
        const current = state[mode];
        if (current.status !== 'playing' || current.progress.currentGuess.length === 0) return state;

        return {
          [mode]: {
            ...current,
            progress: {
              ...current.progress,
              currentGuess: current.progress.currentGuess.slice(0, -1)
            }
          }
        };
      }),

      submitGuess: () => set((state) => {
        const mode = state.activeMode;
        if (!mode) return state;
        const current = state[mode];
        const guess = current.progress.currentGuess;
        
        if (current.status !== 'playing' || guess.length !== 5) return state;
        
        const newGuesses = [...current.progress.guesses, guess];
        let newStatus: GameStatus = current.status;

        const diff = current.difficulty || 'easy';
        const maxGuesses = diff === 'hard' ? 4 : diff === 'medium' ? 5 : 6;

        if (guess === current.progress.targetWord) {
          newStatus = 'won';
        } else if (newGuesses.length >= maxGuesses) {
          newStatus = 'lost';
        }

        return {
          [mode]: {
            ...current,
            status: newStatus,
            progress: {
              ...current.progress,
              guesses: newGuesses,
              currentGuess: ""
            }
          }
        };
      })
    }),
    {
      name: 'katakunci-storage',
      partialize: (state) => ({ daily: state.daily, random: state.random }),
    }
  )
);
