# Açık sorular ve verilen varsayılanlar

Çalışırken çıkan belirsizlikler. Her birinde makul bir varsayılan seçildi ve uygulandı; değiştirmek istersen not düş.

## Altyapı
1. **GitHub remote erişilemiyor.** `https://github.com/yagizozturk/chess-gallery-admin.git` için `git push` "Repository not found" dönüyor
   (aynı makinede chess-gallery reposuna erişim çalışıyor, yani kimlik bilgisi var; repo yok ya da adı/izinleri farklı).
   Varsayılan: commit'ler yerelde `main` dalında birikiyor, her ekranda push yeniden denendi. Repo açılınca `git push -u origin main` yeterli.
   Son kontrol: repo adresi oturumsuz isteğe 404 veriyor (özel ya da yok). Makinedeki GitHub token'ı büyük ihtimalle sadece chess-gallery'ye
   yetkili (fine-grained PAT); token'a bu repoyu ekle ya da repo adını kontrol et.
2. **Tip komutu `--local` ile çalışmıyor.** Bu klasörde `supabase/config` yok ve lokal stack chess-gallery'nin özel portlarında.
   Varsayılan: `supabase gen types typescript --remote=postgresql://postgres:postgres@127.0.0.1:55322/postgres --schema public`
   (`npm run db:types`; `--db-url` CLI'da deprecated). Aynı lokal veritabanını okur.
3. **Next.js 16**: middleware'in adı `proxy.ts`. Cache Components kapalı (panel her istekte oturum okuyor, hepsi dinamik).

## Section'lar
4. **Aktifleştirme şartları**: şemada yok ama panel, tile'ları kesilmemiş (`tile_version = 0`) ya da hiç kabul edilen cevabı olmayan bir section'ı aktifleştirmiyor (oyuncu kırık görsel görür / tablo hiç bilinemez).
5. **Yeni section'ın chapter tipleri** hep `tactic` ile oluşturuluyor; Chapter'lar ekranından değiştirilebilir.
6. **Grid değişikliği** sadece pasif ve oyuncu verisi olmayan section'da: chapter'lar silinip yeniden üretilir, görsel varsa `full.webp`'den yeniden kesilir (orijinal saklanmadığı için en fazla 1600 px'ten). Yeni grid'e sığmayan dönemeç süsleri silinir.
7. **Sıra değişikliği** aktif section'ların kilit sırasını ve (palette migration'ı yoksa) renklerini değiştirir; ekranda uyarı var.
8. **Section silme** painting'i de siler (başka section kullanmıyorsa), Storage'daki tile ve süs dosyalarıyla birlikte; kalan section'ların sırası 1..n'e sıkıştırılır.
9. **Yeni painting** `storage_path = pending/<id>`, `width = height = 1` yer tutucularıyla oluşur; görsel kesilince gerçek değerler yazılır (seed'deki yer tutucu mantığıyla aynı).

## Chapter'lar
10. **Adıma puzzle atama — öneri (karar: şimdilik yok, cevap 10 = c).** İstenirse ileride:
    `chapters.puzzle_id uuid null unique references puzzles(id)`. Doluysa her oyuncu o adımda o puzzle'ı alır; boşsa ya da oyuncu
    o puzzle'ı daha önce çözmüşse bugünkü gibi rating'e göre (`private.pick_puzzle`) seçilir. `pick_puzzle` adımlara atanmış
    puzzle'ları dinamik havuzdan çıkarır; `private.assign_puzzle` değişir. Rating adaptifliği atanmış adımlarda kaybolur.
    Bu migration yazılmadı; panelde Chapter'lar ekranı sadece fiilen oynanan puzzle'ların rating dağılımını gösteriyor.
11. **Chapter sırası** sadece oyuncu verisi olmayan section'da değiştirilebilir (tamamlanmış chapter k, oyuncunun `tile_order[k]` karesini açtığı için sıra değişirse açılmış kareler kayar). Tipler her zaman değiştirilebilir. Final her zaman son adımdır.
12. **Rating dağılımı** (oyuncu, adım, puzzle) üçlüsü başına bir kez sayılır; süresi dolup aynı puzzle'la yeniden açılan denemeler çift sayılmaz.

## Puzzle'lar
13. **Lichess içe aktarma dosyası**: panel sadece açılmış `.csv` alır (en fazla 50 MB, sunucuda bellekte okunur). Tüm Lichess dosyası ~1 GB olduğu için önce bir parça kesilmeli (`zstd -dc … | head -n 200000 > parca.csv`). Milyonlarca satırlık tam içe aktarma için chess-gallery'deki `npm run import:lichess -- --target …` hâlâ doğru araç.
14. **Rating filtresi** üst sınırın üstündeki puzzle'ları dışarıda bırakır (script'te son dilim üst sınırın üstüne açıktı). Limit, script'teki gibi 100'lük dilimlere round-robin dağıtılır. Kimlikler script'le aynı UUIDv5 kuralıyla üretilir; `(source, source_id)` ya da id'si zaten olan puzzle atlanır.
15. **Oynanmış puzzle'ı düzenleme** serbest ama hamle değişikliği uyarı gösterir ve audit'e `puzzle.update_played_moves` olarak önceki hâliyle yazılır. İçe aktarılmış puzzle'ın `source_id`'si değiştirilemez (yeniden içe aktarmada tekrar eklenmesin diye). Silme sadece hiç denemesi ve ilerleme kaydı yoksa; aksi hâlde pasifleştirme.
16. **Elle eklenen puzzle** `source='manual'`; kurulum hamlesi boş bırakılabilir (oyuncu `start_fen`'den başlar, şemada izinli).

## Temalar ve tipler
17. **Tema slug'ı** oluşturulduktan sonra değiştirilemez: uygulama temaları slug ile çeviriyor (`src/i18n` `themes`, puzzle efektleri). Çevirisi olmayan yeni bir slug uygulamada başlığıyla görünür.
18. **Tema silme** puzzle'ları silmez, sadece bağlantılarını (`puzzle_themes` cascade). **Birleştirme** bağlantıları hedef temaya taşır, iki tema da bağlıysa yüksek ağırlık kalır, sonra kaynak tema silinir.
19. **Puzzle tipleri** enum olduğu için salt okunur. Not: `private.pick_puzzle` tipe bakmıyor; adım tipi sadece harita ikonunu ve uygulamaya giden `puzzle_type`'ı etkiliyor.

## Başarımlar
20. **Yerleşik başarımlar** (`painting_guessed`, `sharp_eye`, `full_collection`) silinemez; oyun onları slug ile veriyor. Uygulama başarım adlarını slug'a göre kendi çevirisinden gösterdiği için başlık/açıklama değişikliği şu an sadece veritabanında ve panelde görünür. Coin ödülü değişikliği sadece sonraki kazanımlara uygulanır.
21. **Elle verme** oyuncuyu profil id'si ya da tam görünen adla (büyük/küçük harf duyarsız) bulur. Coin ödülü varsayılan olarak ödenir (kapatılabilir); ledger satırı `achievement` sebebiyle yazılır, coin migration'ı uygulanmışsa `note`/`created_by` da dolar. Geri alma coin'i geri almaz.

## Test verisi
22. Lokal stack'te ekranları denemek için `npm run seed:players -- --count 5 --puzzles 6`: anonim oyuncular oyunun kendi RPC'leriyle (onboarding, puzzle başlat/kaydet, tablo tahmini) oynar. Sadece 127.0.0.1/localhost URL'sinde çalışır. Lokal veritabanında bu yolla üretilmiş ~15 "Test Oyuncu" var.

## Kullanıcılar
23. **İlerleme sıfırlama** (tüm harita ya da tek section) `player_progress`, `player_section_state` ve açık (`started`) denemeleri siler. Coin, rating, seri, başarımlar, biten denemeler ve tahmin geçmişi kalır. Tam koleksiyon bonusu (section başına bir kez) yeniden ödenmez; `pick_puzzle` daha önce çözülmüş puzzle'ları yine vermez.
24. **Engelleme**: migration olmadan sadece Supabase Auth ban'ı (100 yıl) uygulanır; oturumu açık cihaz, access token süresi dolana kadar (varsayılan 1 saat) RPC çağırabilir. `20261216100300_player_ban.sql` uygulanınca `profiles.banned_at` da yazılır ve RPC'ler/sıralama engelliyi dışlar. Admin engellenemez, kimse kendini engelleyemez.
25. **Admin yapma** sadece e-postalı (anonim olmayan) hesaplara; GoTrue `app_metadata`'yı birleştirdiği için yetki kaldırma `role: null` yazar. Kendi yetkini kaldıramazsın.
26. **Coin düzeltmesi** migration olmadan kapalı (sebep ve yapan kişi ledger'da tutulamıyor). Pozitif ya da negatif; bakiye eksiye düşemez.

## Migration'lar ve lokal veritabanı
27. **Lokal veritabanına 6 öneri uygulandı** (karar 4: sadece lokal, test için): audit log, coin düzeltmesi, palet, ban, admin_test_guess, admin_stats. `game_settings` (ayrı inceleme) uygulanMADI; Ayarlar ekranının düzenleme yolu bu yüzden sadece migration'sız (salt okunur) hâliyle denendi. Uzak veritabanına hiçbir şey uygulanmadı.
    Dikkat: `npm run db:types` artık önerilen tabloları da içeren tipler üretir. CLAUDE.md'deki kural gereği tipleri öneriler uygulanmamış şemadan üret: önce chess-gallery'de `npm run db:reset` (lokal veriyi siler) ya da tip dosyasını olduğu gibi bırak.
28. **Audit kayıtlarının taşınması**: tablo gelmeden Storage'a (`admin-audit`) yazılan kayıtlar, Audit ekranındaki "Tabloya aktar" ile tabloya kopyalanır (zamanları korunur). Dosyalar silinmez; `imported.json` neyin kopyalandığını tutar, tekrar çalıştırmak çift kayıt üretmez.
