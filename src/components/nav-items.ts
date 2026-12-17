import {
  AwardIcon,
  BookOpenIcon,
  FrameIcon,
  LayoutDashboardIcon,
  ListOrderedIcon,
  PuzzleIcon,
  ShapesIcon,
  ScrollTextIcon,
  SlidersHorizontalIcon,
  TagsIcon,
  TrophyIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";

export type NavItem = { title: string; url: string; icon: LucideIcon; items?: { title: string; url: string }[] };

export const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  { label: "General", items: [{ title: "Dashboard", url: "/", icon: LayoutDashboardIcon }] },
  {
    label: "Content",
    items: [
      { title: "Sections", url: "/sections", icon: FrameIcon },
      { title: "Chapters", url: "/chapters", icon: ListOrderedIcon },
      {
        title: "Puzzles",
        url: "/puzzles",
        icon: PuzzleIcon,
        items: [
          { title: "List", url: "/puzzles" },
          { title: "New puzzle", url: "/puzzles/new" },
          { title: "Lichess import", url: "/puzzles/import" },
        ],
      },
      { title: "Map figures", url: "/figures", icon: ShapesIcon },
      { title: "Themes & types", url: "/themes", icon: TagsIcon },
      { title: "Achievements", url: "/achievements", icon: AwardIcon },
    ],
  },
  {
    label: "Players",
    items: [
      { title: "Users", url: "/users", icon: UsersIcon },
      { title: "Leaderboard", url: "/leaderboard", icon: TrophyIcon },
    ],
  },
  {
    label: "System",
    items: [
      { title: "Game settings", url: "/settings", icon: SlidersHorizontalIcon },
      { title: "Audit log", url: "/audit", icon: ScrollTextIcon },
      { title: "Proposed migrations", url: "/migrations", icon: BookOpenIcon },
    ],
  },
];

export function isActivePath(pathname: string, url: string): boolean {
  return url === "/" ? pathname === "/" : pathname === url || pathname.startsWith(`${url}/`);
}
