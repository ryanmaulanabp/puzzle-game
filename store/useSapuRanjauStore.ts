import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { GameState, GameDifficulty } from './types';
import { getDailySeed, seededRandom } from '@/lib/seededRandom';

export interface Cell {
  row: number;
  col: number;
  isMine: boolean;
  isRevealed: boolean;
  isFlagged: boolean;
  neighborMines: number;
}

export interface SapuRanjauProgress {
  grid: Cell[][];
  minesLeft: number;
  isFirstClick: boolean;
  timer: number;
}

interface SapuRanjauStore extends GameState<SapuRanjauProgress> {
  activeMode: 'daily' | 'random' | null;
  activeDifficulty: GameDifficulty | null;
  setActiveMode: (mode: 'daily' | 'random', difficulty?: GameDifficulty) => void;
  revealCell: (row: number, col: number) => void;
  toggleFlag: (row: number, col: number) => void;
  initRandomGame: (difficulty: GameDifficulty) => void;
  tickTimer: () => void;
}

const getDifficultySettings = (diff: GameDifficulty) => {
  switch (diff) {
    case 'hard': return { rows: 16, cols: 30, mines: 110 };
    case 'medium': return { rows: 16, cols: 16, mines: 50 };
    case 'easy': default: return { rows: 9, cols: 9, mines: 15 };
  }
};

const createEmptyGrid = (rows: number, cols: number): Cell[][] => {
  return Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => ({
      row: r, col: c, isMine: false, isRevealed: false, isFlagged: false, neighborMines: 0
    }))
  );
};

// Places mines and calculates numbers. If rng is passed, it uses it (for Daily mode).
const placeMines = (grid: Cell[][], rows: number, cols: number, numMines: number, safeRow: number, safeCol: number, rng?: () => number) => {
  let minesPlaced = 0;
  while (minesPlaced < numMines) {
    const r = rng ? Math.floor(rng() * rows) : Math.floor(Math.random() * rows);
    const c = rng ? Math.floor(rng() * cols) : Math.floor(Math.random() * cols);
    
    // Ensure safe 3x3 area around first click
    const isSafeZone = Math.abs(r - safeRow) <= 1 && Math.abs(c - safeCol) <= 1;
    
    if (!grid[r][c].isMine && !isSafeZone) {
      grid[r][c].isMine = true;
      minesPlaced++;
    }
  }

  // Calculate neighbors
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c].isMine) continue;
      let count = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (r + dr >= 0 && r + dr < rows && c + dc >= 0 && c + dc < cols && grid[r + dr][c + dc].isMine) {
            count++;
          }
        }
      }
      grid[r][c].neighborMines = count;
    }
  }
};

const floodFill = (grid: Cell[][], r: number, c: number, rows: number, cols: number) => {
  if (r < 0 || r >= rows || c < 0 || c >= cols) return;
  const cell = grid[r][c];
  if (cell.isRevealed || cell.isFlagged || cell.isMine) return;

  cell.isRevealed = true;

  if (cell.neighborMines === 0) {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        floodFill(grid, r + dr, c + dc, rows, cols);
      }
    }
  }
};

const checkWin = (grid: Cell[][], rows: number, cols: number, totalMines: number) => {
  let revealed = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c].isRevealed) revealed++;
    }
  }
  return revealed === (rows * cols) - totalMines;
};

const initialProgress: SapuRanjauProgress = {
  grid: [],
  minesLeft: 0,
  isFirstClick: true,
  timer: 0,
};

export const useSapuRanjauStore = create<SapuRanjauStore>()(
  persist(
    (set, get) => ({
      activeMode: null,
      activeDifficulty: null,
      
      daily: {
        date: getDailySeed(),
        progress: { ...initialProgress },
        status: 'idle',
      },
      random: {
        progress: { ...initialProgress },
        status: 'idle',
      },

      setActiveMode: (mode, difficulty = 'easy') => set((state) => {
        const today = getDailySeed();
        
        // If daily and new day, reset
        if (mode === 'daily' && state.daily.date !== today) {
          const { rows, cols, mines } = getDifficultySettings(difficulty);
          return {
            activeMode: mode,
            activeDifficulty: difficulty,
            daily: {
              date: today,
              difficulty,
              status: 'playing',
              progress: {
                grid: createEmptyGrid(rows, cols),
                minesLeft: mines,
                isFirstClick: true,
                timer: 0
              }
            }
          };
        }
        
        // If daily and already played today, just load it
        if (mode === 'daily' && state.daily.date === today && state.daily.status !== 'idle') {
          return { activeMode: mode, activeDifficulty: state.daily.difficulty };
        }

        // Initialize new
        const { rows, cols, mines } = getDifficultySettings(difficulty);
        return {
          activeMode: mode,
          activeDifficulty: difficulty,
          [mode]: {
            ...state[mode],
            difficulty,
            status: 'playing',
            progress: {
              grid: createEmptyGrid(rows, cols),
              minesLeft: mines,
              isFirstClick: true,
              timer: 0
            }
          }
        };
      }),

      initRandomGame: (difficulty) => set((state) => {
        const { rows, cols, mines } = getDifficultySettings(difficulty);
        return {
          activeDifficulty: difficulty,
          random: {
            difficulty,
            status: 'playing',
            progress: {
              grid: createEmptyGrid(rows, cols),
              minesLeft: mines,
              isFirstClick: true,
              timer: 0
            }
          }
        };
      }),

      tickTimer: () => set((state) => {
        const mode = state.activeMode;
        if (!mode) return state;
        const current = state[mode];
        if (current.status !== 'playing' || current.progress.isFirstClick) return state;
        
        return {
          [mode]: {
            ...current,
            progress: {
              ...current.progress,
              timer: current.progress.timer + 1
            }
          }
        };
      }),

      toggleFlag: (row, col) => set((state) => {
        const mode = state.activeMode;
        if (!mode) return state;
        const current = state[mode];
        if (current.status !== 'playing') return state;

        const grid = [...current.progress.grid.map(r => [...r.map(c => ({...c}))])];
        const cell = grid[row][col];
        
        if (cell.isRevealed) return state;

        cell.isFlagged = !cell.isFlagged;
        const diff = cell.isFlagged ? -1 : 1;

        return {
          [mode]: {
            ...current,
            progress: {
              ...current.progress,
              grid,
              minesLeft: current.progress.minesLeft + diff
            }
          }
        };
      }),

      revealCell: (row, col) => set((state) => {
        const mode = state.activeMode;
        if (!mode) return state;
        const current = state[mode];
        if (current.status !== 'playing') return state;

        const grid = [...current.progress.grid.map(r => [...r.map(c => ({...c}))])];
        const cell = grid[row][col];

        if (cell.isRevealed || cell.isFlagged) return state;

        const diffSettings = getDifficultySettings(current.difficulty || 'easy');

        // First click logic
        if (current.progress.isFirstClick) {
          const rng = mode === 'daily' ? seededRandom(getDailySeed()) : undefined;
          placeMines(grid, diffSettings.rows, diffSettings.cols, diffSettings.mines, row, col, rng);
        }

        // Check if mine
        if (grid[row][col].isMine) {
          grid[row][col].isRevealed = true;
          // Reveal all mines
          grid.forEach(r => r.forEach(c => {
             if (c.isMine) c.isRevealed = true;
          }));
          return {
            [mode]: {
              ...current,
              status: 'lost',
              progress: { ...current.progress, grid, isFirstClick: false }
            }
          };
        }

        // Flood fill empty
        floodFill(grid, row, col, diffSettings.rows, diffSettings.cols);

        const isWon = checkWin(grid, diffSettings.rows, diffSettings.cols, diffSettings.mines);

        return {
          [mode]: {
            ...current,
            status: isWon ? 'won' : 'playing',
            progress: { ...current.progress, grid, isFirstClick: false }
          }
        };
      }),
    }),
    {
      name: 'sapu-ranjau-storage',
      partialize: (state) => ({ daily: state.daily, random: state.random }),
    }
  )
);
