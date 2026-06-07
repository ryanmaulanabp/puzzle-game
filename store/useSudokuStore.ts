import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { GameState, GameDifficulty } from './types';
import { getDailySeed, seededRandom } from '@/lib/seededRandom';
import { generateSudoku, SudokuGrid } from '@/lib/sudoku';

export interface SudokuCell {
  row: number;
  col: number;
  value: number | null;
  solution: number;
  isFixed: boolean;
  notes: number[];
  isError: boolean;
}

export interface SudokuProgress {
  grid: SudokuCell[][];
  selectedCell: { r: number; c: number } | null;
  notesMode: boolean;
  timer: number;
  mistakes: number;
  hintsLeft: number;
}

interface SudokuStore extends GameState<SudokuProgress> {
  activeMode: 'daily' | 'random' | null;
  activeDifficulty: GameDifficulty | null;
  setActiveMode: (mode: 'daily' | 'random', difficulty?: GameDifficulty) => void;
  initRandomGame: (difficulty: GameDifficulty) => void;
  selectCell: (r: number, c: number) => void;
  toggleNotesMode: () => void;
  inputNumber: (num: number) => void;
  eraseCell: () => void;
  tickTimer: () => void;
  useQuantumHint: () => void;
}

const createSudokuBoard = (puzzle: SudokuGrid, solution: SudokuGrid): SudokuCell[][] => {
  return puzzle.map((row, r) => 
    row.map((val, c) => ({
      row: r,
      col: c,
      value: val,
      solution: solution[r][c]!,
      isFixed: val !== null,
      notes: [],
      isError: false,
    }))
  );
};

const checkErrors = (grid: SudokuCell[][]) => {
  // Reset all errors first
  grid.forEach(row => row.forEach(cell => cell.isError = false));
  
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const val = grid[r][c].value;
      if (val === null) continue;

      let isErr = false;
      // Check row
      for (let i = 0; i < 9; i++) if (i !== c && grid[r][i].value === val) isErr = true;
      // Check col
      for (let i = 0; i < 9; i++) if (i !== r && grid[i][c].value === val) isErr = true;
      // Check block
      const startRow = Math.floor(r / 3) * 3;
      const startCol = Math.floor(c / 3) * 3;
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
          if ((startRow + i !== r || startCol + j !== c) && grid[startRow + i][startCol + j].value === val) {
            isErr = true;
          }
        }
      }
      if (isErr) grid[r][c].isError = true;
    }
  }
};

const checkWin = (grid: SudokuCell[][]) => {
  return grid.every(row => row.every(c => c.value === c.solution));
};

const initialProgress: SudokuProgress = {
  grid: [],
  selectedCell: null,
  notesMode: false,
  timer: 0,
  mistakes: 0,
  hintsLeft: 3,
};

export const useSudokuStore = create<SudokuStore>()(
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
        
        if (mode === 'daily' && state.daily.date !== today) {
          const rng = seededRandom(today + difficulty); // Seed includes difficulty
          const { puzzle, solution } = generateSudoku(difficulty, rng);
          return {
            activeMode: mode,
            activeDifficulty: difficulty,
            daily: {
              date: today,
              difficulty,
              status: 'playing',
              progress: { ...initialProgress, grid: createSudokuBoard(puzzle, solution), hintsLeft: 3 }
            }
          };
        }
        
        if (mode === 'daily' && state.daily.date === today && state.daily.status !== 'idle') {
          return { activeMode: mode, activeDifficulty: state.daily.difficulty };
        }

        const rng = () => Math.random();
        const { puzzle, solution } = generateSudoku(difficulty, rng);
        return {
          activeMode: mode,
          activeDifficulty: difficulty,
          [mode]: {
            ...state[mode],
            difficulty,
            status: 'playing',
            progress: { ...initialProgress, grid: createSudokuBoard(puzzle, solution), hintsLeft: 3 }
          }
        };
      }),

      initRandomGame: (difficulty) => set((state) => {
        const rng = () => Math.random();
        const { puzzle, solution } = generateSudoku(difficulty, rng);
        return {
          activeDifficulty: difficulty,
          random: {
            difficulty,
            status: 'playing',
            progress: { ...initialProgress, grid: createSudokuBoard(puzzle, solution), hintsLeft: 3 }
          }
        };
      }),

      selectCell: (r, c) => set((state) => {
        const mode = state.activeMode;
        if (!mode) return state;
        const current = state[mode];
        if (current.status !== 'playing') return state;

        return {
          [mode]: {
            ...current,
            progress: { ...current.progress, selectedCell: { r, c } }
          }
        };
      }),

      toggleNotesMode: () => set((state) => {
        const mode = state.activeMode;
        if (!mode) return state;
        const current = state[mode];
        
        return {
          [mode]: {
            ...current,
            progress: { ...current.progress, notesMode: !current.progress.notesMode }
          }
        };
      }),

      inputNumber: (num) => set((state) => {
        const mode = state.activeMode;
        if (!mode) return state;
        const current = state[mode];
        const { grid, selectedCell, notesMode, mistakes } = current.progress;
        
        if (current.status !== 'playing' || !selectedCell) return state;
        
        const cell = grid[selectedCell.r][selectedCell.c];
        if (cell.isFixed) return state;

        const newGrid = [...grid.map(row => [...row.map(c => ({...c, notes: [...c.notes]}))])];
        const target = newGrid[selectedCell.r][selectedCell.c];

        let newMistakes = mistakes;

        if (notesMode) {
          target.value = null;
          if (target.notes.includes(num)) {
            target.notes = target.notes.filter(n => n !== num);
          } else {
            target.notes.push(num);
            target.notes.sort();
          }
        } else {
          target.value = num;
          if (num !== target.solution) newMistakes++;
          // Clear notes in same row/col/block for this number
          for(let i=0; i<9; i++) {
             newGrid[selectedCell.r][i].notes = newGrid[selectedCell.r][i].notes.filter(n => n !== num);
             newGrid[i][selectedCell.c].notes = newGrid[i][selectedCell.c].notes.filter(n => n !== num);
          }
          const startRow = Math.floor(selectedCell.r / 3) * 3;
          const startCol = Math.floor(selectedCell.c / 3) * 3;
          for (let i = 0; i < 3; i++) {
            for (let j = 0; j < 3; j++) {
              newGrid[startRow + i][startCol + j].notes = newGrid[startRow + i][startCol + j].notes.filter(n => n !== num);
            }
          }
        }

        checkErrors(newGrid);
        const won = checkWin(newGrid);
        const lost = newMistakes >= 3;

        return {
          [mode]: {
            ...current,
            status: won ? 'won' : (lost ? 'lost' : 'playing'),
            progress: { ...current.progress, grid: newGrid, mistakes: newMistakes }
          }
        };
      }),

      eraseCell: () => set((state) => {
        const mode = state.activeMode;
        if (!mode) return state;
        const current = state[mode];
        const { grid, selectedCell } = current.progress;
        
        if (current.status !== 'playing' || !selectedCell) return state;
        
        const cell = grid[selectedCell.r][selectedCell.c];
        if (cell.isFixed) return state;

        const newGrid = [...grid.map(row => [...row.map(c => ({...c, notes: [...c.notes]}))])];
        newGrid[selectedCell.r][selectedCell.c].value = null;
        newGrid[selectedCell.r][selectedCell.c].notes = [];

        checkErrors(newGrid);

        return {
          [mode]: {
            ...current,
            progress: { ...current.progress, grid: newGrid }
          }
        };
      }),

      tickTimer: () => set((state) => {
        const mode = state.activeMode;
        if (!mode) return state;
        const current = state[mode];
        if (current.status !== 'playing') return state;
        
        return {
          [mode]: {
            ...current,
            progress: { ...current.progress, timer: current.progress.timer + 1 }
          }
        };
      }),

      useQuantumHint: () => set((state) => {
        const mode = state.activeMode;
        if (!mode) return state;
        const current = state[mode];
        const { grid, selectedCell, hintsLeft } = current.progress;
        
        if (current.status !== 'playing' || hintsLeft <= 0) return state;

        let targetCell: { r: number; c: number } | null = null;

        // 1. Try currently selected cell if it is blank/wrong and not fixed
        if (selectedCell) {
          const cell = grid[selectedCell.r][selectedCell.c];
          if (!cell.isFixed && cell.value !== cell.solution) {
            targetCell = selectedCell;
          }
        }

        // 2. If no valid selected cell, find a random blank/wrong cell
        if (!targetCell) {
          const candidates: { r: number; c: number }[] = [];
          for (let r = 0; r < 9; r++) {
            for (let c = 0; c < 9; c++) {
              const cell = grid[r][c];
              if (!cell.isFixed && cell.value !== cell.solution) {
                candidates.push({ r, c });
              }
            }
          }
          if (candidates.length === 0) return state;
          targetCell = candidates[Math.floor(Math.random() * candidates.length)];
        }

        const newGrid = [...grid.map(row => [...row.map(c => ({...c, notes: [...c.notes]}))])];
        const target = newGrid[targetCell.r][targetCell.c];
        target.value = target.solution;
        target.notes = [];

        // Clear notes for this resolved number in same row/col/block
        const num = target.solution;
        for (let i = 0; i < 9; i++) {
          newGrid[targetCell.r][i].notes = newGrid[targetCell.r][i].notes.filter(n => n !== num);
          newGrid[i][targetCell.c].notes = newGrid[i][targetCell.c].notes.filter(n => n !== num);
        }
        const startRow = Math.floor(targetCell.r / 3) * 3;
        const startCol = Math.floor(targetCell.c / 3) * 3;
        for (let i = 0; i < 3; i++) {
          for (let j = 0; j < 3; j++) {
            newGrid[startRow + i][startCol + j].notes = newGrid[startRow + i][startCol + j].notes.filter(n => n !== num);
          }
        }

        checkErrors(newGrid);
        const won = checkWin(newGrid);

        return {
          [mode]: {
            ...current,
            status: won ? 'won' : 'playing',
            progress: {
              ...current.progress,
              grid: newGrid,
              hintsLeft: hintsLeft - 1,
              selectedCell: targetCell
            }
          }
        };
      })
    }),
    {
      name: 'sudoku-storage',
      partialize: (state) => ({ daily: state.daily, random: state.random }),
    }
  )
);
