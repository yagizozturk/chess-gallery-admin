# Chess Gallery Admin

Chess Gallery oyununun admin paneli. Next.js 16 (App Router) + TypeScript + Tailwind 4 + shadcn/ui + Supabase.

```bash
cp .env.example .env.local        # URL + anon key + service role key (cd ../chess-gallery && npx supabase status)
npm install
npm run admin:bootstrap -- --email admin@ornek.com --password '…'
npm run dev                        # http://localhost:3000
```

- Ayrıntılar, eksikler ve nasıl çalıştırılacağı: [docs/REPORT.md](docs/REPORT.md)
- Verilen kararlar ve açık sorular: [docs/OPEN_QUESTIONS.md](docs/OPEN_QUESTIONS.md)
- Şema değişikliği önerileri: [supabase-proposals/](supabase-proposals/)
- Çalışma kuralları (şema, tipler, güvenlik): [CLAUDE.md](CLAUDE.md)
