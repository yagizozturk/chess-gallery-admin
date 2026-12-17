import type { Metadata } from "next";
import Link from "next/link";

import { APP_NAME, CONTACT_EMAIL, DEVELOPER as OWNER, PublicShell } from "@/components/public-shell";

/**
 * Public privacy policy of the Chess Gallery app (the URL given to the App Store).
 * Outside the proxy's matcher (src/proxy.ts): no login, no session, no Supabase call.
 * Keep it in step with what the app in ../chess-gallery actually collects.
 */
const APP = APP_NAME;
const DEVELOPER = OWNER;
const CONTACT = CONTACT_EMAIL;
const EFFECTIVE = "17 December 2026";

export const metadata: Metadata = {
  title: { absolute: `Privacy Policy · ${APP}` },
  description: `How the ${APP} app collects, uses and protects your information.`,
  robots: { index: true, follow: true },
};

export const dynamic = "force-static";

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-6 space-y-3">
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

function Mail() {
  return (
    <a href={`mailto:${CONTACT}`} className="font-medium underline underline-offset-4">
      {CONTACT}
    </a>
  );
}

export default function PrivacyPage() {
  return (
    <PublicShell>
      <div className="leading-relaxed">
      <header className="space-y-2 border-b pb-8">
        <p className="text-sm font-medium text-muted-foreground">{APP}</p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Privacy Policy</h1>
        <p className="text-sm text-muted-foreground">Effective date: {EFFECTIVE}</p>
      </header>

      <div className="mt-8 space-y-10 text-[15px] [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1.5">
        <p>
          This policy explains what information the {APP} mobile app (&ldquo;the app&rdquo;) collects, how it is used and the choices you have.
          The app is developed and operated by {DEVELOPER} (&ldquo;we&rdquo;, &ldquo;us&rdquo;), who is responsible for your information. If
          you have any question, write to <Mail />.
        </p>

        <Section id="summary" title="In short">
          <ul>
            <li>You can play without an account: the app signs you in as an anonymous guest.</li>
            <li>We store your game progress so the app works and so you can keep it across devices.</li>
            <li>Your display name, coins and rank appear on the in-game leaderboard.</li>
            <li>There are no ads, no analytics or tracking SDKs, and we never sell your information.</li>
            <li>You can ask us to delete your account and all of its data at any time.</li>
          </ul>
        </Section>

        <Section id="collect" title="Information we collect">
          <h3 className="font-semibold">Account information</h3>
          <ul>
            <li>
              <strong>Guest account.</strong> On first launch the app creates an anonymous account identified by a random user ID. No name, email
              or phone number is needed.
            </li>
            <li>
              <strong>Sign in with Apple or Google (optional).</strong> If you choose to link your account, we receive from Apple or Google the
              identifiers and the email address they share with us, and your name if they provide it. With Apple you may choose to hide your
              email, in which case we receive a private relay address.
            </li>
          </ul>

          <h3 className="pt-2 font-semibold">Profile</h3>
          <ul>
            <li>
              Your display name. The app gives you an automatically generated name, which you can change in Settings. Display names are unique.
            </li>
            <li>The starting level you pick when you first open the app.</li>
          </ul>

          <h3 className="pt-2 font-semibold">Game activity</h3>
          <ul>
            <li>
              Puzzle attempts: which puzzle you played, the result, start and finish times, how long it took, the number of correct and wrong
              moves, hints used and your best streak of correct moves. We do not store the individual moves you play.
            </li>
            <li>Your puzzle rating, progress on the map, unlocked painting tiles, coins earned, achievements and streaks.</li>
            <li>
              The text you type when you guess a painting&apos;s name, and whether the guess was correct. Please do not type personal information
              into guesses.
            </li>
          </ul>

          <h3 className="pt-2 font-semibold">Technical information</h3>
          <ul>
            <li>
              Our hosting provider keeps standard server logs, such as IP addresses and request times, to operate the service securely and to
              limit abuse (for example, how many guest accounts can be created from one network).
            </li>
            <li>
              The app reads your device&apos;s preferred language to show content in English or Turkish. It does not collect your location,
              contacts, photos, advertising identifier or other device identifiers.
            </li>
          </ul>

          <h3 className="pt-2 font-semibold">Stored only on your device</h3>
          <ul>
            <li>Your sign-in session, kept encrypted with a key held in the iOS Keychain or Android Keystore.</li>
            <li>Your settings: board theme, sound, board coordinates and board effects. These never leave your device.</li>
          </ul>
        </Section>

        <Section id="use" title="How we use your information">
          <ul>
            <li>To run the game: give you puzzles that match your level, save your progress, award coins and achievements, and reveal paintings.</li>
            <li>To let you continue on another device when you sign in with Apple or Google.</li>
            <li>To show the leaderboard.</li>
            <li>To keep the service secure, prevent cheating and abuse, and fix problems.</li>
            <li>To improve the game, for example by adjusting puzzle difficulty based on how puzzles are played.</li>
          </ul>
          <p>
            Where the law requires a legal basis (such as the EU and UK GDPR or Türkiye&apos;s KVKK), we rely on performing our agreement with you
            to provide the game, and on our legitimate interest in keeping it secure and improving it.
          </p>
        </Section>

        <Section id="public" title="What other players can see">
          <p>
            The leaderboard shows other players your display name, your coin total and rank (weekly and all-time), and an avatar based on your
            starting level. Nothing else about you is shown to other players. Choose a display name that does not reveal who you are if you
            prefer to stay anonymous.
          </p>
        </Section>

        <Section id="share" title="Sharing your information">
          <p>We do not sell or rent your information and do not share it for advertising. We share it only with:</p>
          <ul>
            <li>
              <strong>Supabase</strong>, which hosts our database, sign-in and file storage and processes data on our behalf under its own
              security and privacy commitments.
            </li>
            <li>
              <strong>Apple and Google</strong>, only when you choose to sign in with them; their own privacy policies apply to that sign-in.
            </li>
            <li>Authorities, if the law requires it, or to protect the rights and safety of our users or ourselves.</li>
          </ul>
          <p>
            The app does not track you across other companies&apos; apps or websites and does not contain third-party analytics, advertising
            or crash-reporting SDKs.
          </p>
        </Section>

        <Section id="retention" title="How long we keep it">
          <p>
            We keep your account and game data for as long as your account exists, so your progress is not lost. When your account is deleted,
            its profile, progress, attempts, guesses, coins, achievements and leaderboard entries are deleted with it. Copies may remain in our
            hosting provider&apos;s backups for a limited period before they are overwritten. Server logs are kept only for a short time.
          </p>
          <p>
            A guest account is tied to your device. If you sign out or delete the app without linking Apple or Google, you will no longer be able
            to reach that progress.
          </p>
        </Section>

        <Section id="rights" title="Your choices and rights">
          <ul>
            <li>
              <strong>Change your display name</strong> at any time in the app&apos;s Settings.
            </li>
            <li>
              <strong>Delete your account.</strong> Email <Mail /> from the address linked to your account, or include the display name shown in
              the app&apos;s Settings, and ask for deletion. We will delete your account and all of its data and confirm when it is done.
            </li>
            <li>
              Depending on where you live, you may also have the right to access a copy of your data, correct it, restrict or object to its use,
              and receive it in a portable format. To use any of these rights, write to <Mail />. We answer within 30 days. You can also complain
              to your local data protection authority.
            </li>
          </ul>
        </Section>

        <Section id="security" title="Security">
          <p>
            Data travels between the app and our servers over encrypted connections (HTTPS). Each player can read only their own records, and
            game data can be changed only through checks that run on our servers. Your sign-in session is stored encrypted on your device. No
            method of storage or transmission is completely secure, but we work to protect your information.
          </p>
        </Section>

        <Section id="international" title="International transfers">
          <p>
            Our hosting provider may store and process data in a country other than yours. Where this happens, we rely on the safeguards our
            provider offers for such transfers.
          </p>
        </Section>

        <Section id="children" title="Children">
          <p>
            The app is not directed at children under 13 (or the minimum age required in your country), and we do not knowingly collect their
            personal information. If you believe a child has given us personal information, contact us at <Mail /> and we will delete it.
          </p>
        </Section>

        <Section id="changes" title="Changes to this policy">
          <p>
            We may update this policy when the app changes. We will change the effective date above and, if the changes are significant, tell
            you in the app.
          </p>
        </Section>

        <Section id="contact" title="Contact">
          <p>
            {DEVELOPER}
            <br />
            Email: <Mail />
          </p>
          <p>
            You can also reach us through the{" "}
            <Link href="/contact" className="font-medium underline underline-offset-4">
              contact page
            </Link>
            .
          </p>
        </Section>
      </div>
      </div>
    </PublicShell>
  );
}
