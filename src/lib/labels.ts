import type { Database } from "@/types/database";

type Enums = Database["public"]["Enums"];

export const START_LEVEL_LABELS: Record<Enums["start_level"], string> = {
  beginner: "Başlangıç (800)",
  easy: "Kolay (1100)",
  medium: "Orta (1400)",
  hard: "Zor (1700)",
  expert: "Uzman (2000)",
};

export const PUZZLE_TYPE_LABELS: Record<Enums["puzzle_type"], string> = {
  tactic: "Taktik",
  opening: "Açılış",
  famous_game: "Ünlü oyun",
};

export const ATTEMPT_STATUS_LABELS: Record<Enums["attempt_status"], string> = {
  started: "Başladı",
  completed: "Çözüldü",
  failed: "Başarısız",
  abandoned: "Bırakıldı",
  expired: "Süresi doldu",
};

export const CURRENCY_REASON_LABELS: Record<string, string> = {
  puzzle: "Puzzle",
  final_bonus: "Final bonusu",
  achievement: "Başarım",
  guess_bonus: "Tahmin bonusu",
  full_collection: "Tam koleksiyon",
  admin_adjustment: "Admin düzeltmesi",
};

export const DECORATION_KIND_LABELS: Record<Enums["decoration_kind"], string> = {
  lottie: "Lottie animasyonu",
  image: "Görsel",
};

export const PUZZLE_TYPES = Object.keys(PUZZLE_TYPE_LABELS) as [Enums["puzzle_type"], ...Enums["puzzle_type"][]];
