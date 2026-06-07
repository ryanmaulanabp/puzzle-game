import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface GameProgress {
  score: number;
  completed: boolean;
  lastPlayed: string | null;
}

export interface UserProfile {
  codename: string;
  avatar: string;
  isLoggedIn: boolean;
  registrationDate: string;
}

interface AppState {
  totalScore: number;
  gamesProgress: Record<string, GameProgress>;
  user: UserProfile | null;
  achievements: string[];
  login: (codename: string, avatar: string) => void;
  logout: () => void;
  updateGameProgress: (gameId: string, score: number, completed: boolean) => void;
  unlockAchievement: (medal: string) => void;
}

export const useStore = create<AppState>()(
  persist(
    (set) => ({
      totalScore: 0,
      gamesProgress: {},
      user: null,
      achievements: [],
      
      login: (codename, avatar) =>
        set(() => ({
          user: {
            codename,
            avatar,
            isLoggedIn: true,
            registrationDate: new Date().toLocaleDateString('id-ID', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            }),
          },
        })),

      logout: () =>
        set(() => ({
          user: null,
        })),

      unlockAchievement: (medal) =>
        set((state) => {
          if (state.achievements.includes(medal)) return {};
          return {
            achievements: [...state.achievements, medal],
          };
        }),

      updateGameProgress: (gameId, score, completed) =>
        set((state) => {
          const prevScore = state.gamesProgress[gameId]?.score || 0;
          const scoreDiff = score - prevScore;
          const newTotalScore = state.totalScore + (scoreDiff > 0 ? scoreDiff : 0);
          
          const updatedProgress = {
            ...state.gamesProgress,
            [gameId]: {
              score: Math.max(prevScore, score),
              completed: completed || state.gamesProgress[gameId]?.completed || false,
              lastPlayed: new Date().toISOString(),
            },
          };

          // Achievement unlocking trigger logic
          const newAchievements = [...state.achievements];
          
          const unlock = (medalName: string) => {
            if (!newAchievements.includes(medalName)) {
              newAchievements.push(medalName);
            }
          };

          // 1. Sector-specific Medals
          if (completed) {
            if (gameId === 'sudoku') unlock('Grid Commander');
            else if (gameId === 'katakunci') unlock('Decryption Specialist');
            else if (gameId === 'sapu-ranjau') unlock('Mine Defuser');
            else unlock('Binary Breaker');
          }

          // 2. Score Milestones
          if (newTotalScore >= 300) unlock('Elite Operative');
          if (newTotalScore >= 600) unlock('Grandmaster');

          // 3. Multi-sector completion
          const completedCount = Object.values(updatedProgress).filter((g) => g.completed).length;
          if (completedCount >= 3) unlock('Tri-Sector Dominator');
          if (completedCount >= 10) unlock('System Overlord');

          return {
            totalScore: newTotalScore,
            gamesProgress: updatedProgress,
            achievements: newAchievements,
          };
        }),
    }),
    {
      name: 'daily-puzzle-portal-storage',
    }
  )
);

