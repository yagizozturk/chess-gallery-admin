import type { Metadata } from "next";
import { Fredoka, Lilita_One } from "next/font/google";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";

import { APP_NAME, CONTACT_EMAIL, DEVELOPER } from "@/components/public-shell";
import { cn } from "@/lib/utils";
import figAlarm from "@/assets/landing/fig-alarm.webp";
import figBarcelona from "@/assets/landing/fig-barcelona.webp";
import figBeretPainter from "@/assets/landing/fig-beret-painter.webp";
import figEaselKnight from "@/assets/landing/fig-easel-knight.webp";
import figGift from "@/assets/landing/fig-gift.webp";
import figIndigoKnight from "@/assets/landing/fig-indigo-knight.webp";
import figIstanbul from "@/assets/landing/fig-istanbul.webp";
import figPalette from "@/assets/landing/fig-palette.webp";
import figReadingBeret from "@/assets/landing/fig-reading-beret.webp";
import figThief from "@/assets/landing/fig-thief.webp";
import figWalk from "@/assets/landing/fig-walk.webp";
import hero from "@/assets/landing/hero.webp";
import iconBrush from "@/assets/landing/icon-brush.webp";
import iconCrown from "@/assets/landing/icon-crown.webp";
import iconGallery from "@/assets/landing/icon-gallery.webp";
import iconMap from "@/assets/landing/icon-map.webp";
import iconMedal from "@/assets/landing/icon-medal.webp";
import iconStreak from "@/assets/landing/icon-streak.webp";
import logo from "@/assets/landing/logo.webp";
import screenMap from "@/assets/landing/screen-map.webp";
import screenPuzzle from "@/assets/landing/screen-puzzle.webp";
import screenResult from "@/assets/landing/screen-result.webp";
import stepCurtain from "@/assets/landing/step-curtain.webp";
import stepKnight from "@/assets/landing/step-knight.webp";
import stepReveal from "@/assets/landing/step-reveal.webp";
import streakKnight from "@/assets/landing/streak-knight.webp";

/**
 * Marketing home page of the Chess Gallery app. Visitors see it at "/" (src/lib/supabase/proxy.ts rewrites
 * "/" here for anyone who is not a signed-in admin); it is also public at /home. Static: no session, no Supabase.
 * Colours and type follow the app (chess-gallery/src/theme.ts: the map's dark wall, violet, the yellow button).
 */
const display = Lilita_One({ weight: "400", subsets: ["latin", "latin-ext"], variable: "--font-display" });
const body = Fredoka({ subsets: ["latin", "latin-ext"], variable: "--font-body" });

export const metadata: Metadata = {
  title: { absolute: `${APP_NAME} · Solve chess puzzles, unveil masterpieces` },
  description:
    "Chess Gallery is a chess puzzle game for iPhone. Every puzzle you solve lifts a tile off a famous painting. Guess the artwork, walk the gallery and climb the weekly leaderboard.",
  robots: { index: true, follow: true },
  openGraph: {
    title: `${APP_NAME} · Solve chess puzzles, unveil masterpieces`,
    description: "Every puzzle you solve lifts a tile off a famous painting. Guess the artwork and climb the leaderboard.",
    type: "website",
  },
};

export const dynamic = "force-static";

const STEPS = [
  {
    img: stepKnight,
    title: "Solve a puzzle",
    text: "Find the winning move. Puzzles match your level and your rating grows with every solve.",
  },
  {
    img: stepCurtain,
    title: "Lift the curtain",
    text: "Each solved puzzle opens one tile of a hidden masterpiece. The curtain falls, piece by piece.",
  },
  {
    img: stepReveal,
    title: "Guess the painting",
    text: "Recognise it already? Type its name in any language and guess as often as you like.",
  },
];

const FEATURES: { img: StaticImageData; title: string; text: string }[] = [
  { img: iconMap, title: "A journey through the museum", text: "Walk a winding map from room to room, each with its own painting to uncover." },
  { img: iconGallery, title: "Your own gallery", text: "Every painting you reveal hangs in My Gallery, with the story behind it." },
  { img: iconBrush, title: "Earn brushes", text: "Fast, clean solves earn more brushes. Puzzles above your level pay best." },
  { img: iconCrown, title: "Weekly leaderboard", text: "Race other players every week, or chase the all-time top spot." },
  { img: iconStreak, title: "Day streaks", text: "Solve a puzzle a day and keep your knight's mane burning." },
  { img: iconMedal, title: "Achievements", text: "Sharp eyes and full collections are rewarded with medals and bonus brushes." },
];

const FIGURES = [figEaselKnight, figBarcelona, figThief, figPalette, figIstanbul, figBeretPainter, figGift, figWalk, figIndigoKnight, figReadingBeret, figAlarm];

/** The chunky yellow button of the app: a darker orange edge below the face. */
function StoreBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-3 rounded-2xl bg-[#FFD43B] px-6 py-3 text-[#2A2460] shadow-[0_6px_0_#F2961C]",
        className,
      )}
    >
      <svg viewBox="0 0 384 512" aria-hidden className="size-6 fill-current">
        <path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z" />
      </svg>
      <span className="flex flex-col leading-none">
        <span className="text-[11px] font-semibold tracking-wide uppercase opacity-80">Coming soon on the</span>
        <span className="font-[family-name:var(--font-display)] text-xl">App Store</span>
      </span>
    </span>
  );
}

function Phone({ src, alt, className }: { src: StaticImageData; alt: string; className?: string }) {
  return (
    <div className={cn("relative rounded-[2.6rem] bg-[#0D111A] p-2.5 shadow-2xl ring-1 ring-white/10", className)}>
      <div className="absolute top-4 left-1/2 z-10 h-5 w-20 -translate-x-1/2 rounded-full bg-[#0D111A]" />
      <Image src={src} alt={alt} className="h-auto w-full rounded-[2.1rem]" placeholder="blur" sizes="(min-width: 768px) 280px, 60vw" />
    </div>
  );
}

function Sparkle({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn("absolute fill-[#B49CFF]", className)}>
      <path d="M12 0c.6 6.3 5.7 11.4 12 12-6.3.6-11.4 5.7-12 12-.6-6.3-5.7-11.4-12-12C6.3 11.4 11.4 6.3 12 0z" />
    </svg>
  );
}

function SectionTitle({ eyebrow, title, text }: { eyebrow: string; title: string; text?: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="text-sm font-semibold tracking-widest text-[#B49CFF] uppercase">{eyebrow}</p>
      <h2 className="mt-3 font-[family-name:var(--font-display)] text-4xl leading-tight text-white sm:text-5xl">{title}</h2>
      {text && <p className="mt-4 text-lg text-[#9EA3C0]">{text}</p>}
    </div>
  );
}

export default function HomePage() {
  return (
    <div
      className={cn(
        display.variable,
        body.variable,
        "min-h-svh overflow-x-clip bg-[#14162E] font-[family-name:var(--font-body)] text-white antialiased selection:bg-[#7B5CE6]",
      )}
    >
      {/* The map's wall: faint bricks and stars. */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 opacity-[0.35] [background-image:radial-gradient(circle_at_20%_10%,rgba(123,92,230,0.35),transparent_40%),radial-gradient(circle_at_85%_30%,rgba(255,212,59,0.12),transparent_35%),radial-gradient(circle_at_50%_90%,rgba(123,92,230,0.25),transparent_45%)]"
      />

      <header className="relative z-10">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
          <Link href="/" aria-label={APP_NAME}>
            <Image src={logo} alt={APP_NAME} priority className="h-11 w-auto" sizes="120px" />
          </Link>
          <div className="flex items-center gap-6 text-sm font-medium text-[#9EA3C0]">
            <a href="#how" className="hidden hover:text-white sm:inline">
              How it works
            </a>
            <a href="#features" className="hidden hover:text-white sm:inline">
              Features
            </a>
            <Link href="/contact" className="hover:text-white">
              Contact
            </Link>
          </div>
        </nav>
      </header>

      <main className="relative z-10">
        {/* Hero */}
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pt-8 pb-20 md:grid-cols-2 md:pt-16 md:pb-28">
          <div className="text-center md:text-left">
            <p className="inline-flex items-center gap-2 rounded-full bg-[#212543] px-4 py-1.5 text-sm font-medium text-[#B49CFF] ring-1 ring-[#34365E]">
              ♞ A chess puzzle game for iPhone
            </p>
            <h1 className="mt-6 font-[family-name:var(--font-display)] text-5xl leading-[1.05] text-balance sm:text-6xl lg:text-7xl">
              Solve chess puzzles.{" "}
              <span className="text-[#FFD43B] [text-shadow:0_4px_0_#F2961C]">Unveil masterpieces.</span>
            </h1>
            <p className="mx-auto mt-6 max-w-lg text-lg text-[#9EA3C0] md:mx-0">
              Every puzzle you solve lifts a tile off a famous painting. Guess the artwork, fill your gallery and climb the weekly leaderboard.
            </p>
            <div className="mt-9 flex flex-col items-center gap-5 sm:flex-row md:items-start">
              <StoreBadge />
              <a
                href="#how"
                className="rounded-2xl bg-[#7B5CE6] px-6 py-4 font-semibold shadow-[0_6px_0_#5238B8] transition-transform hover:-translate-y-0.5"
              >
                See how it works
              </a>
            </div>
            <p className="mt-6 text-sm text-[#9EA3C0]">No ads · No tracking · English and Turkish</p>
          </div>

          <div className="relative mx-auto w-full max-w-md">
            <div className="absolute inset-8 rounded-full bg-[#7B5CE6]/40 blur-3xl" />
            <Sparkle className="top-2 left-4 size-6 animate-pulse" />
            <Sparkle className="top-1/3 -right-2 size-4 animate-pulse [animation-delay:600ms]" />
            <Sparkle className="bottom-10 -left-3 size-5 animate-pulse [animation-delay:1200ms]" />
            <Image src={hero} alt="Mona Lisa leaning out of her frame to move a knight on a chessboard" priority className="relative h-auto w-full" sizes="(min-width: 768px) 450px, 90vw" />
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="scroll-mt-10 px-5 py-20">
          <SectionTitle eyebrow="How it works" title="Every move brings the art closer" />
          <ol className="mx-auto mt-14 grid max-w-6xl gap-6 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative rounded-3xl bg-[#212543] p-7 shadow-[0_6px_0_#0D111A] ring-1 ring-[#34365E]">
                <span className="absolute -top-4 left-7 flex size-9 items-center justify-center rounded-full bg-[#FFD43B] font-[family-name:var(--font-display)] text-lg text-[#2A2460] shadow-[0_3px_0_#F2961C]">
                  {i + 1}
                </span>
                <div className="flex h-36 items-center justify-center">
                  <Image src={s.img} alt="" className="h-32 w-auto object-contain" sizes="200px" />
                </div>
                <h3 className="mt-5 font-[family-name:var(--font-display)] text-2xl">{s.title}</h3>
                <p className="mt-2 text-[#9EA3C0]">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Screens */}
        <section className="px-5 py-20">
          <div className="mx-auto grid max-w-6xl items-center gap-14 md:grid-cols-2">
            <div className="relative mx-auto flex w-full max-w-md justify-center">
              <Phone src={screenPuzzle} alt="A chess puzzle with the hint button" className="w-[58%] -rotate-3" />
              <Phone src={screenResult} alt="The result screen after a solved puzzle" className="-ml-10 mt-16 w-[52%] rotate-3" />
            </div>
            <div>
              <p className="text-sm font-semibold tracking-widest text-[#B49CFF] uppercase">Puzzles that fit you</p>
              <h2 className="mt-3 font-[family-name:var(--font-display)] text-4xl leading-tight sm:text-5xl">From your first fork to grandmaster tactics</h2>
              <ul className="mt-8 space-y-5 text-lg">
                {[
                  ["Starts at your level", "Pick Beginner, Easy, Medium, Hard or Expert. The game adjusts as you play."],
                  ["Hints when you need them", "Stuck? Two hints per puzzle point you in the right direction."],
                  ["Beat the odds", "Solve a puzzle above your rating and the game lets you know it."],
                ].map(([t, d]) => (
                  <li key={t} className="flex gap-4">
                    <span className="mt-1 flex size-7 shrink-0 items-center justify-center rounded-full bg-[#6EE7A0] text-sm font-bold text-[#14162E]">✓</span>
                    <span>
                      <span className="font-semibold">{t}.</span> <span className="text-[#9EA3C0]">{d}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-10 px-5 py-20">
          <SectionTitle eyebrow="Features" title="A museum in your pocket" text="Short sessions, real progress, and a collection that keeps growing." />
          <div className="mx-auto mt-14 grid max-w-6xl gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title} className="flex gap-5 rounded-3xl bg-[#212543] p-6 ring-1 ring-[#34365E] transition-colors hover:bg-[#2B2F55]">
                <Image src={f.img} alt="" className="size-16 shrink-0 object-contain" sizes="64px" />
                <div>
                  <h3 className="font-[family-name:var(--font-display)] text-xl">{f.title}</h3>
                  <p className="mt-1 text-[#9EA3C0]">{f.text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Map + figures */}
        <section className="px-5 py-20">
          <div className="mx-auto grid max-w-6xl items-center gap-14 md:grid-cols-2">
            <div className="order-2 md:order-1">
              <p className="text-sm font-semibold tracking-widest text-[#B49CFF] uppercase">The map</p>
              <h2 className="mt-3 font-[family-name:var(--font-display)] text-4xl leading-tight sm:text-5xl">Wander from room to room</h2>
              <p className="mt-5 text-lg text-[#9EA3C0]">
                Follow the golden path through the gallery. Every room hides a new painting behind its gate, and curious characters wait along the
                way.
              </p>
              <div className="mt-8 flex items-center gap-5 rounded-3xl bg-[#212543] p-5 ring-1 ring-[#34365E]">
                <Image src={streakKnight} alt="" className="h-24 w-auto" sizes="100px" />
                <p className="text-[#9EA3C0]">
                  <span className="font-[family-name:var(--font-display)] text-xl text-white">One puzzle a day</span>
                  <br />
                  keeps your streak alive and your knight on fire.
                </p>
              </div>
            </div>
            <div className="order-1 flex justify-center md:order-2">
              <Phone src={screenMap} alt="The journey map with solved steps and a painting" className="w-[62%] max-w-xs rotate-2" />
            </div>
          </div>

          <p className="mx-auto mt-20 max-w-6xl text-center text-sm font-semibold tracking-widest text-[#B49CFF] uppercase">Who you might meet on the map</p>
          <div className="relative mx-auto mt-6 max-w-6xl overflow-hidden pb-2 [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
            <div className="flex w-max animate-[landing-marquee_40s_linear_infinite] gap-6 motion-reduce:animate-none">
              {[...FIGURES, ...FIGURES].map((f, i) => (
                <div key={i} className="flex size-32 shrink-0 items-center justify-center rounded-3xl bg-[#EFE3C8] shadow-[0_5px_0_#C9A24B]">
                  <Image src={f} alt="" className="size-24 object-contain" sizes="96px" />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Final call */}
        <section className="px-5 pt-10 pb-24">
          <div className="relative mx-auto max-w-4xl overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-[#7B5CE6] to-[#5238B8] px-8 py-14 text-center shadow-[0_10px_0_#2A2460]">
            <Sparkle className="top-8 left-10 size-6 fill-white/60" />
            <Sparkle className="right-12 bottom-10 size-8 fill-[#FFD43B]" />
            <h2 className="font-[family-name:var(--font-display)] text-4xl sm:text-5xl">Your gallery is waiting</h2>
            <p className="mx-auto mt-4 max-w-lg text-lg text-white/80">
              Chess Gallery is coming to iPhone. Sharpen your tactics and see the masterpieces come to light.
            </p>
            <div className="mt-8 flex justify-center">
              <StoreBadge />
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-[#34365E]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 py-8 text-sm text-[#9EA3C0] sm:flex-row">
          <span>
            © {new Date().getFullYear()} {DEVELOPER}
          </span>
          <div className="flex gap-6">
            <Link href="/privacy" className="hover:text-white">
              Privacy
            </Link>
            <Link href="/contact" className="hover:text-white">
              Contact
            </Link>
            <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-white">
              {CONTACT_EMAIL}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
