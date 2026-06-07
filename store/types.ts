export type GameStatus = 'playing' | 'won' | 'lost' | 'idle';
export type GameDifficulty = 'easy' | 'medium' | 'hard';
export type GameMode = 'daily' | 'random';

export interface GameState<TProgress> {
  daily: {
    date: string; // The seed date e.g., '2026-05-22'
    progress: TProgress;
    status: GameStatus;
    difficulty?: GameDifficulty;
  };
  random: {
    progress: TProgress;
    status: GameStatus;
    difficulty?: GameDifficulty;
  };
}
