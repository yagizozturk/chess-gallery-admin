# Plan

Kaynak: `../chess-gallery/supabase/migrations` (22 migration), `seed.sql`, `scripts/` (slice, gate, decoration, lichess import), mobil `src/api`.
Kararlar: soru listesine verilen cevaplar (10 → (c), 12 → ayrı dosya, diğerleri varsayılan).

## Mimari
- Next.js 16 App Router, `src/app/(panel)/*` ekranları, `src/app/login`. `src/proxy.ts` oturum + admin kontrolü.
- Okuma: server component'ler, service role istemcisi (`src/lib/supabase/admin.ts`, `server-only`). RLS oyuncu verisini admin'den de gizlediği için panel verisi service role ile okunur; her istekte önce `requireAdmin()`.
- Yazma: ekran başına `actions.ts` (server actions) → zod doğrulama → service role → `audit()` → `revalidatePath`. Dönüş `{ ok, error }`, istemci sonner toast gösterir.
- UI: shadcn sidebar-07 düzeni, DataTable (TanStack Table v8; küçük listelerde istemci, büyük listelerde URL parametreli sunucu sayfalama), react-hook-form + zod + shadcn Field, AlertDialog ile silme onayı, loading.tsx / error.tsx / Empty durumları, next-themes ile açık/koyu.
- Özellik algılama (`src/lib/features.ts`): önerilen migration'lar uygulanmış mı? Değilse ilgili özellik devre dışı ve ekranda sebebi yazılı.

## Önerilen migration'lar (`supabase-proposals/`)
1. `admin_audit_log` tablosu (geçici: özel `admin-audit` bucket'ına JSON).
2. Coin düzeltme: `currency_reason` += `admin_adjustment`, `currency_ledger.note`, `created_by`.
3. `sections.palette` (null = sıraya göre).
4. Oyuncu engelleme: `profiles.banned_at/ban_reason`, oyun yazmalarını reddeden trigger'lar, leaderboard'dan gizleme.
5. `admin_test_guess(painting_id, text)` (sadece service role).
6. `admin_stats(days)` dashboard RPC'si (sadece service role).
7. AYRI DOSYA — `game_settings` ve onu okuyan oyun fonksiyonları (ipucu limiti, boşta kalma, coin tabanı, seçim penceresi, başlangıç rating'leri). Mobil mantığı değiştirir, kullanıcı ayrıca inceleyecek.

## Ekranlar (sırayla; her biri sonunda lint + typecheck + build + commit + push)
0. Temel: auth, proxy, düzen, tema, DataTable, audit, özellik algılama, admin bootstrap script'i.
1. Dashboard
2. Section'lar: liste (sürükle-bırak sıra, aktif/pasif), yeni/düzenle (painting bilgileri, grid, bonuslar, renk), dil bazlı başlıklar, kabul edilen tahminler (+ test kutusu), görsel yükleme → tile kesme (slice.ts mantığı) → tile önizleme, süsler ve kapı, silme.
3. Chapter'lar: section seçimi, adım tipleri, sıralama (oyuncu verisi yoksa), oynanan puzzle'ların rating dağılımı.
4. Puzzle'lar: liste + filtreler + arama, detay + tahta önizleme, ekle/düzenle/sil/pasifleştir, Lichess CSV içe aktarma.
5. Temalar ve puzzle tipleri.
6. Başarımlar: düzenleme, kazananlar, elle ver/geri al.
7. Kullanıcılar: liste/arama, profil detayı, ilerleme, denemeler, coin/tahmin geçmişi, coin düzeltme, ilerleme sıfırlama, admin yap/kaldır, engelleme, isim değiştirme.
8. Sıralama: haftalık / genel / geçmiş haftalar.
9. Oyun ayarları.
10. Audit log.
11. docs/REPORT.md, docs/OPEN_QUESTIONS.md.

**Durum (2026-12-16):** 0–11 tamamlandı. Ayrıntı ve eksikler: [REPORT.md](REPORT.md).
