import {
  AwardIcon,
  BookOpenIcon,
  FrameIcon,
  LayoutDashboardIcon,
  ListOrderedIcon,
  PuzzleIcon,
  ScrollTextIcon,
  SlidersHorizontalIcon,
  TagsIcon,
  TrophyIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";

export type NavItem = { title: string; url: string; icon: LucideIcon; items?: { title: string; url: string }[] };

export const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  { label: "Genel", items: [{ title: "Dashboard", url: "/", icon: LayoutDashboardIcon }] },
  {
    label: "İçerik",
    items: [
      { title: "Section'lar", url: "/sections", icon: FrameIcon },
      { title: "Chapter'lar", url: "/chapters", icon: ListOrderedIcon },
      {
        title: "Puzzle'lar",
        url: "/puzzles",
        icon: PuzzleIcon,
        items: [
          { title: "Liste", url: "/puzzles" },
          { title: "Yeni puzzle", url: "/puzzles/new" },
          { title: "Lichess içe aktar", url: "/puzzles/import" },
        ],
      },
      { title: "Temalar ve tipler", url: "/themes", icon: TagsIcon },
      { title: "Başarımlar", url: "/achievements", icon: AwardIcon },
    ],
  },
  {
    label: "Oyuncular",
    items: [
      { title: "Kullanıcılar", url: "/users", icon: UsersIcon },
      { title: "Sıralama", url: "/leaderboard", icon: TrophyIcon },
    ],
  },
  {
    label: "Sistem",
    items: [
      { title: "Oyun ayarları", url: "/settings", icon: SlidersHorizontalIcon },
      { title: "Audit log", url: "/audit", icon: ScrollTextIcon },
      { title: "Önerilen migration'lar", url: "/migrations", icon: BookOpenIcon },
    ],
  },
];

export function isActivePath(pathname: string, url: string): boolean {
  return url === "/" ? pathname === "/" : pathname === url || pathname.startsWith(`${url}/`);
}
