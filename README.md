# Pengenalan & Penjelajah Anatomi 3D Penukar Haba (HEX 3D Intro Studio v2)

Modul pembuka (*ice-breaker*) dan penjelajah anatomi 3D interaktif (**Three.js PBR**, tema *Bright Studio*) untuk kursus **Pemindahan Haba (Heat Exchangers)** peringkat sarjana muda — direka khusus untuk hos di **Vercel** dan sematan (*Embed URL*) di **Google Sites**.

## Penambahbaikan Utama v2
1. **Geometri Kejuruteraan Realistik:** Dinding berketebalan sebenar (*true wall thickness*) dengan muka keratan rentas, bebibir berbol (*bolted flanges*), kaki penyokong (*saddle supports*), kubah hujung, berkas tiub tembaga, dan pencahayaan studio PBR (`RoomEnvironment`).
2. **Anak Panah Aliran 3D (*3D Flow Arrows*):** Menggantikan bebola bulat kepada anak panah 3D sejajar arah halaju (zig-zag merentasi sesekat, laluan tiub-U 2-pass, dan angin melintang 90°).
3. **Label Terapung 3D Boleh Klik & Tag Nozel Dinamik:** Pil label terapung mengekori komponen dalam ruang 3D (boleh diklik untuk menyalakan komponen), berserta tag nozel `Masuk`/`Keluar` yang bertukar automatik bagi mod *Berlawanan* vs. *Selari*.
4. **Kawalan Bedah Siasat Ringkas:** 3 butang pantas (**Pepejal | X-Ray | Keratan 180°**) dan 1 togol **Cerai Komponen (Exploded View)** dengan animasi transisi lembut.

## Cara Deploy ke Vercel & Semat di Google Sites
1. Muat naik (*push*) folder ini ke repositori GitHub.
2. Import repositori di [Vercel](https://vercel.com) (Vite akan dikesan secara automatik).
3. Di Google Sites: **Insert -> Embed -> By URL**, tampal pautan Vercel, dan pilih **Whole page**.
