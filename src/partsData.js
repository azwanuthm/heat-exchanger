// Metadata & Penerangan Pedagogi (Dari Sifar) bagi setiap komponen 3D Penukar Haba

export const MODEL_INFO = {
  shell_tube: {
    title: 'Anatomi 3D: 1-Shell, 2-Tube Pass Heat Exchanger',
    defaultPart: 'baffles',
    parts: {
      shell: {
        num: 1,
        short: 'Kerang Luar',
        name: 'Kerang Luar (Outer Shell)',
        tag: 'Sisi Panas',
        desc: 'Silinder tekanan keluli luar berketebalan dinding penuh yang menampung bendalir panas dan melindungi berkas tiub di dalamnya.',
        why: 'Memaksa bendalir panas mengalir merentasi luar tiub-U sambil menampung tekanan operasi loji dengan selamat.'
      },
      baffles: {
        num: 2,
        short: 'Sesekat (Baffles)',
        name: 'Sesekat (Baffles — 4 Keping)',
        tag: 'Pencetus Gelora',
        desc: 'Plat separa bulatan yang dipasang berselang-seli di dalam kerang bagi memaksa bendalir panas bergerak secara zig-zag.',
        why: 'Tanpa sesekat, bendalir akan lalu terus (bypass). Aliran zig-zag meningkatkan gelora (pekali h_o naik) dan menyokong berat tiub.'
      },
      tubes: {
        num: 3,
        short: 'Berkas Tiub-U',
        name: 'Berkas Tiub-U Tembaga (2-Pass)',
        tag: 'Sisi Sejuk',
        desc: 'Sekumpulan tiub logam berbentuk U yang membawa bendalir sejuk masuk di bahagian bawah (Pass 1), berpusing 180°, dan keluar di atas (Pass 2).',
        why: 'Bentuk U membenarkan tiub mengembang bebas apabila panas tanpa retak, dan menggandakan jarak laluan haba dalam ruang padat.'
      },
      tubesheet: {
        num: 4,
        short: 'Tube Sheet',
        name: 'Plat Pemegang Tiub (Tube Sheet)',
        tag: 'Pengasing Mutlak',
        desc: 'Plat logam tebal berlubang di mana semua hujung tiub dikimpal atau dikepit rapat di sempadan antara bonet dan kerang.',
        why: 'Ini ialah "dinding sempadan" paling kritikal yang memastikan bendalir kerang (panas) dan bendalir tiub (sejuk) tidak sesekali bercampur!'
      },
      bonnet: {
        num: 5,
        short: 'Kepala Bonet',
        name: 'Kepala Bonet & Pembahagi Laluan',
        tag: 'Pengagih Aliran',
        desc: 'Ruang penutup di hujung kiri yang dibahagi dua oleh plat pembahagi (pass partition) di tengahnya.',
        why: 'Mengasingkan aliran masuk sejuk ke tiub bahagian bawah (Pass 1) dan mengumpulkan aliran keluar yang sudah panas daripada bahagian atas (Pass 2).'
      }
    }
  },
  double_pipe: {
    title: 'Anatomi 3D: Tiub Berganda Konsentrik (Double-Pipe)',
    defaultPart: 'inner_pipe',
    parts: {
      inner_pipe: {
        num: 1,
        short: 'Paip Dalaman',
        name: 'Paip Dalaman Tembaga (Panas)',
        tag: 'Teras Haba',
        desc: 'Paip logam tengah berbebibir yang membawa bendalir panas mengalir terus dari kiri ke kanan.',
        why: 'Dinding luar paip inilah permukaan pemindahan haba (A = π · OD · L) tempat haba mengalir keluar ke bendalir sejuk.'
      },
      annulus: {
        num: 2,
        short: 'Jaket Anulus',
        name: 'Jaket Luar / Ruang Anulus (Sejuk)',
        tag: 'Saluran Luar',
        desc: 'Paip luar berketebalan dinding sebenar yang menyelubungi paip dalaman, membentuk ruang cincin (anulus) di sekelilingnya.',
        why: 'Boleh disusun secara Berlawanan (Counter-Flow, paling cekap — seperti salur darah kaki penguin) atau Selari (Parallel-Flow).'
      },
      nozzles: {
        num: 3,
        short: 'Nozel & Bebibir',
        name: 'Nozel Berbebibir Masuk & Keluar',
        tag: 'Sambungan Paip',
        desc: 'Sambungan paip berbol (bolted flanges) bagi kemasukan dan keluaran bendalir sejuk pada kedua-dua hujung jaket anulus.',
        why: 'Menentukan arah aliran anulus. Menukar nozel masuk dari kanan ke kiri mengubah operasi daripada Berlawanan kepada Selari.'
      }
    }
  },
  crossflow: {
    title: 'Anatomi 3D: Aliran Silang Bersirip (Radiator Kereta)',
    defaultPart: 'fins',
    parts: {
      tubes: {
        num: 1,
        short: 'Tiub Coolant',
        name: 'Tiub Penyejuk Mendatar (Panas)',
        tag: 'Cecair Coolant',
        desc: 'Susunan tiub selari tembaga/aluminium yang membawa cecair penyejuk panas dari enjin merentasi teras radiator.',
        why: 'Membahagikan aliran kepada banyak tiub kecil memaksimumkan nisbah luas permukaan sentuhan kepada isi padu bendalir.'
      },
      fins: {
        num: 2,
        short: 'Sirip Aluminium',
        name: 'Sirip Penyejuk Menegak (Cooling Fins)',
        tag: 'Pengganda Luas',
        desc: 'Kepingan aluminium nipis yang dipasang rapat merentasi tiub untuk memisahkan laluan udara.',
        why: 'Udara mempunyai pekali olakan (h_o) yang sangat rendah. Sirip menggandakan luas sentuhan udara dan menjadikan aliran udara "unmixed".'
      },
      headers: {
        num: 3,
        short: 'Tangki Header',
        name: 'Tangki Pengumpul & Nozel (Headers)',
        tag: 'Pengagih Tiub',
        desc: 'Tangki pengagih di kiri dan kanan lengkap dengan nozel hos radiator bagi mengagihkan cecair panas ke semua tiub.',
        why: 'Memastikan setiap tiub mendapat kadar aliran coolant yang sekata tanpa zon genangan.'
      }
    }
  }
};
