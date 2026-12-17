# Rapor

Chess Gallery admin paneli: istenen 10 ekran ve migration durum sayfası bitti. Hepsi lokal Supabase stack'inde (chess-gallery, port 55321) denendi.
Her ekrandan sonra `lint`, `typecheck` ve `build` geçti, sonra commit atıldı. Commit'ler `origin/main`'de.

## Ne yapıldı

| Ekran | Yol | Neler var |
|---|---|---|
| Dashboard | `/` | Oyuncu, aktif oyuncu, çözülen puzzle ve coin kutuları. Günlük aktif oyuncu ve çözülen puzzle grafikleri (tablo görünümüyle). Aktif section'larda girme/bilme sayıları, son oyuncular. Adminler sayılmaz. |
| Section'lar | `/sections`, `/sections/new`, `/sections/[id]` | Sürükle-bırak sıralama, aktif/pasif, oluşturma/düzenleme (tablo bilgisi, grid, bonuslar, palet). Section adı (`section_names`), dile göre başlıklar ve açıklamalar (`painting_descriptions`; oyundaki JSON'a yapıştırmak için "Copy JSON entry"), kabul edilen cevaplar ve tahmin test aracı. Görsel yükleyince sunucuda kare kesimi (`slice.ts` ile aynı) ve kare önizlemesi. Dönemeç süsleri ve kapı görseli. Silme. |
| Chapter'lar | `/chapters` | Section seçimi, adım tipi, oyuncu verisi yoksa adım sırası. Adım başına oynanma istatistiği, oynanan puzzle'ların rating dağılımı. Adıma puzzle atanmıyor (karar 10c). |
| Puzzle'lar | `/puzzles`, `/puzzles/[id]`, `/puzzles/new`, `/puzzles/import` | Filtreler: rating aralığı, tema, tip, durum, kaynak. Lichess id/UUID araması, toplu aktif/pasif. Detayda adım adım tahta (start_fen → kurulum hamlesi → çözüm; oyuncu rengine göre döner) ve oynanma istatistiği. Düzenleme hamleleri chess.js ile doğrular ve canlı önizleme gösterir. Pasifleştirme; silme sadece hiç oynanmamışsa. Lichess CSV içe aktarma: önizleme, filtreler, aynı UUIDv5 id'ler, var olanları atlama. |
| Harita figürleri | `/figures` | `map_figures`: önizleme, çoklu yükleme (`figure:sync` ile aynı yol ve kurallar), silme. Kartta `assets/map`'e kaydedilecek dosya adı. |
| Temalar ve tipler | `/themes` | Tema listesi (kullanım sayısıyla), ekleme/düzenleme (slug sabit), silme, başka temaya birleştirme. Puzzle tipleri salt okunur, puzzle ve adım sayılarıyla. |
| Başarımlar | `/achievements`, `/achievements/[id]` | Başlık, açıklama ve coin ödülü düzenleme. Yeni başarım ("kural yok" uyarısıyla). Kazananlar listesi, elle verme (coin ledger'a) ve geri alma. |
| Kullanıcılar | `/users`, `/users/[id]` | Arama ve durum filtreleri (engelli, anonim, bağlı, onboarding yok); adminler varsayılan olarak gizli. Detayda rating, bakiye ve seri. Section başına ilerleme (açılan kare, tile_order, tahmin). Deneme, coin ve tahmin geçmişi, başarımlar. İşlemler: coin düzeltmesi, ilerleme sıfırlama (tüm harita ya da tek section), ad değiştirme, admin yapma/kaldırma, engelleme/engel kaldırma. |
| Sıralama | `/leaderboard` | Bu hafta, geçmiş haftalar ve tüm zamanlar için ilk 100. Oyunla aynı hesap (ledger toplamı, İstanbul haftası). Coin dağılımı (puzzle / bonus / admin düzeltmesi). |
| Oyun ayarları | `/settings` | İpucu sınırı, boşta kalma süresi, coin tabanı, seçim penceresi, başlangıç rating'leri. `game_settings` migration'ı yoksa salt okunur. Section başına bonusların özeti. |
| Audit log | `/audit` | Filtreler: işlem, hedef tipi, hedef id, admin. Satıra tıklayınca önceki/sonraki JSON açılır. Storage'daki eski kayıtları tabloya aktarma. |
| Önerilen migration'lar | `/migrations` | `supabase-proposals/` dosyaları, uygulanıp uygulanmadıkları ve ne işe yaradıkları. |

Ortak altyapı:
- **Menü ve tema:** sidebar-07 menüsü, açık/koyu tema, İngilizce arayüz.
- **Tablolar ve formlar:** shadcn DataTable (sıralama, sayfalama, filtre), react-hook-form + zod formları.
- **Kullanıcıya geri bildirim:** silmeden önce onay penceresi, toast'lar, boş/yükleniyor/hata durumları.

## Güvenlik

- **Giriş:** Supabase Auth ile e-posta + şifre. Admin = `app_metadata.role === "admin"`.
- **İki katmanlı kontrol:** `src/proxy.ts` (Next 16'da middleware'in adı) admin olmayanı `/login`'e yollar. Ayrıca her sayfa ve her server action sunucuda `requireAdmin()` / `adminAction()` ile kontrol eder.
- **Service role anahtarı** sadece `src/lib/supabase/admin.ts` içinde kullanılır ve `server-only` ile korunur; tarayıcıya gitmez.
- **Audit log:** her yazma işlemi kaydedilir. Bunlara silme, coin düzeltmesi, admin yapma, engelleme, ilerleme sıfırlama, içe aktarma ve ayar değişikliği dahil.

## Nasıl çalıştırılır

```bash
cd ../chess-gallery && npm run db:start        # lokal stack (55321 / 55322)
cd ../chess-gallery-admin
cp .env.example .env.local                     # anahtarlar: (chess-gallery'de) npx supabase status
npm install
npm run admin:bootstrap -- --email admin@ornek.com --password '…'
npm run dev                                    # http://localhost:3000
```

Diğer komutlar:
- `npm run check`: lint + typecheck + build.
- `npm run db:types`: tipleri lokal veritabanından üretir. Önce aşağıdaki "Dikkat" notunu oku.
- `npm run seed:players -- --count 5 --puzzles 6`: **sadece lokal.** Oyunun kendi RPC'leriyle oynayan anonim test oyuncuları üretir.

Lokal test hesabı: `admin@chessgallery.local` / `admin-local-123`.

Uzak projeye bağlamak için `.env.local`'a uzak URL ve anahtarları yaz, sonra bootstrap komutunu orada çalıştır. Deploy yapılmadı.

## Migration'lar (`supabase-proposals/`)

Dosyaları chess-gallery'ye sen taşıyacaksın. Panel, migration olmadan da derlenip çalışıyor: her özellik çalışma anında algılanıyor (`src/lib/features.ts`). Migration'ı olmayan özellik kapalı kalıyor ve hangi dosyayı beklediğini söylüyor.

| Dosya | Açtığı özellik | Migration yokken geçici çözüm |
|---|---|---|
| `…100000_admin_audit_log.sql` | Audit tablosu | Kayıtlar Storage `admin-audit` bucket'ına JSON olarak yazılır |
| `…100100_admin_coin_adjustment.sql` | Coin düzeltmesi (`admin_adjustment`, `note`, `created_by`) | Coin düzeltmesi kapalı |
| `…100200_section_palette.sql` | Section'a sabit renk (içindeki `get_journey` oyunun `20261216140000_map_figures` sürümüne göre güncel) | Renk sıraya göre (salt okunur) |
| `…100300_player_ban.sql` | `banned_at`: RPC'ler reddeder, sıralamada görünmez | Sadece Auth ban'ı; açık oturum token süresi dolana kadar (~1 saat) oynayabilir |
| `…100400_admin_test_guess.sql` | Tahmin test aracı | Kapalı |
| `…100500_admin_stats.sql` | Dashboard istatistikleri tek sorguda | Aynı sayılar PostgREST'ten hesaplanır (daha yavaş) |
| `…110000_game_settings_SEPARATE_REVIEW.sql` | Oyun ayarlarını düzenleme | Salt okunur. **Mobil mantığı değiştirir, ayrı incele.** |

**Lokal durum:** ilk 6 migration lokal veritabanına uygulandı (karar 4) ve özellik yolları denendi. `game_settings` uygulanmadı. Uzak veritabanına hiçbir şey uygulanmadı.

**Dikkat:** lokal DB'de öneriler artık uygulu olduğu için `npm run db:types` önerilen tabloları da tiplere katar. CLAUDE.md kuralına göre tipler önerisiz şemadan üretilmeli. Şu anki `src/types/database.ts` önerisiz şemadan üretildi.

## Nasıl test edildi

- **Derleme kontrolleri:** her ekrandan sonra lint, typecheck ve production build geçti.
- **Sayfa testleri:** her sayfa `next start` üzerinde admin oturumuyla istendi; hepsi 200 döndü ve hata ekranı göstermedi. Yanlış id'ler not-found'a gidiyor. Oturumsuz istek `/login`'e yönleniyor.
- **İşlem testleri:** server action'lar HTTP üzerinden, tarayıcının gönderdiği biçimde çağrıldı. Hem başarılı yollar hem reddedilmesi gereken durumlar denendi. Örnekler: kuralsız hamle, aynı slug, eksiye düşen bakiye, anonim hesabı admin yapma, aktif section'da grid değiştirme. Bunlar sırasında iki hata bulunup düzeltildi:
  - admin yetkisi kaldırılamıyordu (GoTrue `app_metadata`'yı birleştiriyor);
  - puzzle tipi açıklaması yanlıştı (oyun puzzle seçerken tipe bakmıyor).
- **Sayıların doğruluğu:** liste sayıları ve sıralama doğrudan SQL ile karşılaştırıldı.
- **Test verisi:** testler sadece kendi oluşturduğum atılabilir kayıtlarla yapıldı (test section'ları, puzzle'lar, temalar, başarımlar, bir e-posta hesabı); bunlar sonra silindi. Seed verisi değişmedi: 2 section, 300 puzzle, 123 tema, 3 başarım.
- **Kalan test oyuncuları:** lokalde ~15 "Test Oyuncu" anonim hesabı ve oyun verileri kaldı. "Test Oyuncu Yeni" üzerinde coin düzeltmesi ve bir test başarımının coin'i var.

## Eksikler ve bilinen sınırlar

1. **Tarayıcıda görsel kontrol yapılmadı.** Sayfalar sadece HTTP ve HTML içeriğiyle doğrulandı. Görünüm, mobil düzen ve koyu tema gözle kontrol edilmedi.
2. **Otomatik test yok** (unit veya e2e). Yukarıdaki testler elle yazılmış betiklerle yapıldı ve repoda değil.
3. **Oyun ayarlarının düzenleme yolu denenmedi**, çünkü `game_settings` migration'ı lokal DB'ye uygulanmadı.
4. **Ölçek sınırları:**
   - Sıralama ve bazı istatistikler ledger satırlarını sunucuda topluyor. Birkaç yüz bin satıra kadar sorun olmaz; daha büyük veride bir RPC'ye taşınmalı.
   - Kullanıcı listesi her istekte tüm auth kullanıcılarını okuyor. On binlerce kullanıcıya kadar uygun.
   - Kullanıcı listesi sadece kayıt tarihine ve ada göre sıralanabiliyor; rating ve coin'e göre sıralama yok.
5. **Lichess içe aktarma** en fazla 50 MB'lık açılmış `.csv` alıyor. Tam veritabanı (~1 GB) için chess-gallery'deki `npm run import:lichess` hâlâ doğru araç.
6. **Uygulamayla elle senkron tutulması gerekenler:**
   - İpucu sınırı uygulamada da sabit (`MAX_HINTS_PER_PUZZLE`).
   - Uygulama tema ve başarım adlarını slug'a göre kendi çevirilerinden gösteriyor. Bu yüzden panelde değişen başlıklar uygulamada görünmez; yeni bir slug için uygulamaya çeviri eklenmeli.
7. **Uzak ortam denenmedi.** Panel uzak projede denenmedi. İmzalı URL ve Storage ayarları uzak ortamda farklı olabilir; bkz. `slice.ts` `configure_storage_signing`.
8. **İstenmeyen için yazılmayanlar:** kullanıcı silme, puzzle'ı adıma atama (karar 10c; öneri OPEN_QUESTIONS 10'da).

## Açık sorular

Ayrıntılar [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md) içinde (28 madde). Öne çıkanlar:
- **#10** adıma puzzle atama önerisi;
- **#19** `pick_puzzle` puzzle tipine bakmıyor, adım tipi sadece ikonu etkiliyor;
- **#23** ilerleme sıfırlamada nelerin kaldığı;
- **#24** migration'sız engellemenin sınırı;
- **#27** lokal DB'de uygulanan öneriler ve tip üretimi.
