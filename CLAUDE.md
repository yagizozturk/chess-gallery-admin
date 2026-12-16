# Chess Gallery Admin

Chess Gallery oyununun admin paneli: Next.js 16 (App Router) + TypeScript + Tailwind 4 + shadcn/ui (base-nova, Base UI) + Supabase.
Oyunla ilgili her işlem buradan yapılır. Arayüz İngilizce, açık/koyu tema.

@AGENTS.md

## Şema kuralı
- Şema `../chess-gallery/supabase/` altında (migrations, seed). Gerçek tablo/kolon adlarını kullan, tahmin etme.
- `../chess-gallery/` klasörünü ASLA değiştirme (dosya yazma, commit, `db reset`, `db push` yok). Sadece oku.
- Şema değişikliği gerekiyorsa bu repoda `supabase-proposals/` altına SQL migration olarak yaz. Kullanıcı onları chess-gallery'ye taşır.
- Önerilen migration'lar uygulanmadan da panel derlenip çalışmalı: özelliği çalışma anında algıla (`src/lib/features.ts`), yoksa devre dışı bırak ve sebebini göster.
- Önerilen migration'ların tipleri `src/types/proposals.ts` içinde elle tutulur; `src/types/database.ts` sadece üretilir.

## Tipler
```
npm run db:types
# = supabase gen types typescript --remote=postgresql://postgres:postgres@127.0.0.1:55322/postgres --schema public > src/types/database.ts
```
`--local` bu klasörde çalışmaz (supabase/config yok, lokal stack chess-gallery'nin özel portlarında: API 55321, DB 55322).
Lokal stack: `cd ../chess-gallery && npm run db:start`. Tipleri önerilen migration'lar uygulanMAMIŞ şemadan üret.

## Yetki ve güvenlik
- Giriş: Supabase Auth e-posta + şifre. Admin = `auth.users.app_metadata.role === "admin"`.
- `src/proxy.ts` (Next 16'da middleware'in adı) oturumu yeniler ve admin olmayanı `/login`'e yollar.
  Her server component / server action ayrıca `requireAdmin()` (src/lib/auth.ts) ile sunucuda doğrular.
- Service role anahtarı (`SUPABASE_SERVICE_ROLE_KEY`) sadece `src/lib/supabase/admin.ts` içinde, `server-only` ile korunur. Tarayıcıya asla gitmez.
- Önemli işlemler (silme, coin düzeltme, admin yapma, engelleme, ilerleme sıfırlama, …) `audit()` (src/lib/audit.ts) ile audit log'a yazılır.
- İlk admin: `npm run admin:bootstrap -- --email <e-posta> --password <şifre>`.

## Kod düzeni
- Veri server component'lerde çekilir, yazmalar server action (`actions.ts`) ile yapılır, sonra `revalidatePath`.
- Ekranlar `src/app/(panel)/<ekran>/`; ortak parçalar `src/components/`; veri/iş mantığı `src/lib/`.
- shadcn bileşenleri Base UI tabanlıdır: `asChild` yok, `render={<... />}` prop'u kullanılır.

## İş bitince
Her ekran/dilim bitince: `npm run lint && npm run typecheck && npm run build`. Geçince commit + `git push origin main`.
.env* dosyaları asla commit'lenmez.
