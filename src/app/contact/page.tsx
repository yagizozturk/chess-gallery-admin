import { ChevronDownIcon, LifeBuoyIcon, MailIcon, MessageSquareHeartIcon, ShieldCheckIcon, UserXIcon, type LucideIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { CopyEmail } from "@/app/contact/copy-email";
import { Button } from "@/components/ui/button";
import { APP_NAME, CONTACT_EMAIL, PublicShell } from "@/components/public-shell";

/** Public contact / support page of the Chess Gallery app (the App Store support URL). No login: see src/proxy.ts. */
export const metadata: Metadata = {
  title: { absolute: `Contact · ${APP_NAME}` },
  description: `Get help with ${APP_NAME}, send feedback or make a privacy request.`,
  robots: { index: true, follow: true },
};

export const dynamic = "force-static";

function mailto(subject: string, body: string): string {
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

type Topic = { icon: LucideIcon; title: string; text: string; cta: string; href: string };

const TOPICS: Topic[] = [
  {
    icon: LifeBuoyIcon,
    title: "Help with the game",
    text: "Something not working, a puzzle that looks wrong, or lost progress? Tell us what happened and on which device.",
    cta: "Ask for help",
    href: mailto(
      `${APP_NAME} – Help`,
      "What happened:\n\n\nDisplay name (Settings):\nDevice and iOS / Android version:\n",
    ),
  },
  {
    icon: MessageSquareHeartIcon,
    title: "Feedback and ideas",
    text: "A painting you would love to see, a feature idea or anything you enjoyed. We read every message.",
    cta: "Send feedback",
    href: mailto(`${APP_NAME} – Feedback`, ""),
  },
  {
    icon: UserXIcon,
    title: "Delete my account",
    text: "We delete your account and all of its data: progress, coins, achievements and leaderboard entries. We confirm by email when it is done.",
    cta: "Request deletion",
    href: mailto(
      `${APP_NAME} – Delete my account`,
      "Please delete my Chess Gallery account and all of its data.\n\nDisplay name (Settings):\nSigned in with (Guest / Apple / Google):\n",
    ),
  },
  {
    icon: ShieldCheckIcon,
    title: "Privacy request",
    text: "Ask for a copy of your data, a correction, or any question about how we handle your information.",
    cta: "Make a request",
    href: mailto(`${APP_NAME} – Privacy request`, "My request:\n\n\nDisplay name (Settings):\n"),
  },
];

const FAQ = [
  {
    q: "Where do I find my display name?",
    a: "Open Settings in the app. Including it in your message helps us find your account, especially if you play as a guest.",
  },
  {
    q: "Will I keep my progress on a new phone?",
    a: "Only if your account is linked. Guest progress is tied to the device; link Sign in with Apple or Google in Settings, then sign in with the same account on the new phone.",
  },
  {
    q: "Can I change the name other players see?",
    a: "Yes. Your display name is shown on the leaderboard and you can change it in Settings at any time. Names are unique.",
  },
];

export default function ContactPage() {
  return (
    <PublicShell>
      <section className="space-y-5">
        <p className="text-sm font-medium text-muted-foreground">Contact &amp; support</p>
        <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">How can we help?</h1>
        <p className="max-w-xl text-muted-foreground">
          {APP_NAME} is made by an independent developer. Write to us about anything: questions, problems, ideas or your data. Pick a topic
          below to open a ready-made email, or write to us directly.
        </p>
        <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-muted/40 p-4">
          <span className="flex size-10 items-center justify-center rounded-lg bg-background ring-1 ring-border">
            <MailIcon className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-xs text-muted-foreground">Email</div>
            <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium break-all hover:underline">
              {CONTACT_EMAIL}
            </a>
          </div>
          <div className="flex gap-2">
            <CopyEmail email={CONTACT_EMAIL} />
            <Button size="lg" nativeButton={false} render={<a href={`mailto:${CONTACT_EMAIL}`} />}>
              Write an email
            </Button>
          </div>
        </div>
      </section>

      <section className="mt-12 grid gap-4 sm:grid-cols-2">
        {TOPICS.map(({ icon: Icon, title, text, cta, href }) => (
          <a
            key={title}
            href={href}
            className="group flex flex-col gap-3 rounded-xl border p-5 transition-colors hover:border-foreground/30 hover:bg-muted/40"
          >
            <span className="flex size-9 items-center justify-center rounded-lg bg-muted">
              <Icon className="size-4.5" />
            </span>
            <div className="space-y-1">
              <h2 className="font-semibold">{title}</h2>
              <p className="text-sm text-muted-foreground">{text}</p>
            </div>
            <span className="mt-auto text-sm font-medium underline-offset-4 group-hover:underline">{cta} →</span>
          </a>
        ))}
      </section>

      <section className="mt-14 space-y-4">
        <h2 className="text-xl font-semibold tracking-tight">Before you write</h2>
        <div className="divide-y rounded-xl border">
          {FAQ.map(({ q, a }) => (
            <details key={q} className="group px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                {q}
                <ChevronDownIcon className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-2 text-sm text-muted-foreground">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <p className="mt-12 text-sm text-muted-foreground">
        To learn what we collect and how we use it, read the{" "}
        <Link href="/privacy" className="font-medium text-foreground underline underline-offset-4">
          privacy policy
        </Link>
        .
      </p>
    </PublicShell>
  );
}
