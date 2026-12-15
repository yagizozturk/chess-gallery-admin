# Açık sorular ve verilen varsayılanlar

Çalışırken çıkan belirsizlikler. Her birinde makul bir varsayılan seçildi ve uygulandı; değiştirmek istersen not düş.

## Altyapı
1. **GitHub remote erişilemiyor.** `https://github.com/yagizozturk/chess-gallery-admin.git` için `git push` "Repository not found" dönüyor
   (aynı makinede chess-gallery reposuna erişim çalışıyor, yani kimlik bilgisi var; repo yok ya da adı/izinleri farklı).
   Varsayılan: commit'ler yerelde `main` dalında birikiyor, her ekranda push yeniden denendi. Repo açılınca `git push -u origin main` yeterli.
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
