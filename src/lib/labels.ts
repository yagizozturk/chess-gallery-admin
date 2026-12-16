import type { Database } from "@/types/database";

type Enums = Database["public"]["Enums"];

export const START_LEVEL_LABELS: Record<Enums["start_level"], string> = {
  beginner: "Beginner (800)",
  easy: "Easy (1100)",
  medium: "Medium (1400)",
  hard: "Hard (1700)",
  expert: "Expert (2000)",
};

export const PUZZLE_TYPE_LABELS: Record<Enums["puzzle_type"], string> = {
  tactic: "Tactic",
  opening: "Opening",
  famous_game: "Famous game",
};

export const ATTEMPT_STATUS_LABELS: Record<Enums["attempt_status"], string> = {
  started: "Started",
  completed: "Solved",
  failed: "Failed",
  abandoned: "Abandoned",
  expired: "Expired",
};

export const CURRENCY_REASON_LABELS: Record<string, string> = {
  puzzle: "Puzzle",
  final_bonus: "Final bonus",
  achievement: "Achievement",
  guess_bonus: "Guess bonus",
  full_collection: "Full collection",
  admin_adjustment: "Admin adjustment",
};

export const DECORATION_KIND_LABELS: Record<Enums["decoration_kind"], string> = {
  lottie: "Lottie animation",
  image: "Image",
};

export const PUZZLE_TYPES = Object.keys(PUZZLE_TYPE_LABELS) as [Enums["puzzle_type"], ...Enums["puzzle_type"][]];
