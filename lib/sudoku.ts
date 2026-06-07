import { seededRandom } from './seededRandom';

export type SudokuGrid = (number | null)[][];

const BLANK: null = null;

// Shuffle array using a PRNG
function shuffleArray<T>(array: T[], rng: () => number): T[] {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

// Check if placing num at row, col is valid
function isValid(grid: SudokuGrid, row: number, col: number, num: number): boolean {
  for (let i = 0; i < 9; i++) {
    if (grid[row][i] === num) return false;
    if (grid[i][col] === num) return false;
  }
  const startRow = Math.floor(row / 3) * 3;
  const startCol = Math.floor(col / 3) * 3;
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      if (grid[startRow + i][startCol + j] === num) return false;
    }
  }
  return true;
}

// Solve Sudoku with backtracking. Also used for generation
function solveSudoku(grid: SudokuGrid, rng: () => number): boolean {
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (grid[row][col] === BLANK) {
        const nums = shuffleArray([1, 2, 3, 4, 5, 6, 7, 8, 9], rng);
        for (const num of nums) {
          if (isValid(grid, row, col, num)) {
            grid[row][col] = num;
            if (solveSudoku(grid, rng)) {
              return true;
            }
            grid[row][col] = BLANK;
          }
        }
        return false;
      }
    }
  }
  return true;
}

// Check if a board has exactly one unique solution
function hasUniqueSolution(grid: SudokuGrid): boolean {
  let count = 0;
  function solve(g: SudokuGrid): void {
    if (count > 1) return;
    for (let row = 0; row < 9; row++) {
      for (let col = 0; col < 9; col++) {
        if (g[row][col] === BLANK) {
          for (let num = 1; num <= 9; num++) {
            if (isValid(g, row, col, num)) {
              g[row][col] = num;
              solve(g);
              g[row][col] = BLANK;
            }
          }
          return;
        }
      }
    }
    count++;
  }
  
  // Clone to avoid mutation
  const clone = grid.map(row => [...row]);
  solve(clone);
  return count === 1;
}

export function generateSudoku(difficulty: 'easy' | 'medium' | 'hard', rng: () => number) {
  // 1. Create fully solved valid grid
  const grid: SudokuGrid = Array.from({ length: 9 }, () => Array(9).fill(BLANK));
  solveSudoku(grid, rng);
  const solution = grid.map(row => [...row]);

  // 2. Remove numbers based on difficulty
  let cellsToRemove = 0;
  switch (difficulty) {
    case 'hard': cellsToRemove = 58; break;
    case 'medium': cellsToRemove = 50; break;
    case 'easy': default: cellsToRemove = 40; break;
  }

  const positions = [];
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      positions.push({ r, c });
    }
  }
  shuffleArray(positions, rng);

  for (const pos of positions) {
    if (cellsToRemove <= 0) break;
    const backup = grid[pos.r][pos.c];
    grid[pos.r][pos.c] = BLANK;
    
    // Check if unique
    if (!hasUniqueSolution(grid)) {
      grid[pos.r][pos.c] = backup; // Restore if not unique
    } else {
      cellsToRemove--;
    }
  }

  return { puzzle: grid, solution };
}
