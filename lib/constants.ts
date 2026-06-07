import { 
  Puzzle, Hash, Hexagon, Grid, Shuffle, Timer, 
  Calculator, LayoutGrid, CheckSquare, Gamepad2, 
  Layers, Bomb, ArrowRightLeft, Volume2, 
  GitCommitHorizontal, ScanFace, TrendingUp, Map, User 
} from "lucide-react";

export const GAMES_LIST = [
  { id: "katakunci", name: "KataKunci", icon: Puzzle, href: "/katakunci", category: "Linguistic" },
  { id: "sirkuit-kata", name: "Sirkuit Kata", icon: GitCommitHorizontal, href: "/sirkuit-kata", category: "Linguistic" },
  { id: "sarang-lebah", name: "Sarang Lebah", icon: Hexagon, href: "/sarang-lebah", category: "Linguistic" },
  { id: "tts-mini", name: "TTS Mini", icon: Grid, href: "/tts-mini", category: "Linguistic" },
  { id: "tangga-kata", name: "Tangga Kata", icon: ArrowRightLeft, href: "/tangga-kata", category: "Linguistic" },
  { id: "anagram-cepat", name: "Anagram Cepat", icon: Timer, href: "/anagram-cepat", category: "Linguistic" },
  { id: "kalkulasio", name: "Kalkulasio", icon: Calculator, href: "/kalkulasio", category: "Logic" },
  { id: "sudoku", name: "Sudoku Harian", icon: LayoutGrid, href: "/sudoku", category: "Logic" },
  { id: "kakuro", name: "Kakuro", icon: Hash, href: "/kakuro", category: "Logic" },
  { id: "nonogram", name: "Nonogram", icon: CheckSquare, href: "/nonogram", category: "Logic" },
  { id: "gabung-2048", name: "Gabung 2048", icon: Layers, href: "/gabung-2048", category: "Logic" },
  { id: "sapu-ranjau", name: "Sapu Ranjau", icon: Bomb, href: "/sapu-ranjau", category: "Logic" },
  { id: "ubin-geser", name: "Ubin Geser", icon: Shuffle, href: "/ubin-geser", category: "Spatial" },
  { id: "pola-suara", name: "Pola Suara", icon: Volume2, href: "/pola-suara", category: "Spatial" },
  { id: "pipa-air", name: "Pipa Air", icon: GitCommitHorizontal, href: "/pipa-air", category: "Spatial" },
  { id: "pasangan-identik", name: "Pasangan Identik", icon: ScanFace, href: "/pasangan-identik", category: "Spatial" },
  { id: "tebak-harga", name: "Tebak Harga", icon: TrendingUp, href: "/tebak-harga", category: "Trivia" },
  { id: "peta-buta", name: "Peta Buta", icon: Map, href: "/peta-buta", category: "Trivia" },
  { id: "siluet-misteri", name: "Siluet Misteri", icon: User, href: "/siluet-misteri", category: "Trivia" },
];
