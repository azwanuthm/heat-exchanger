// Metadata & Penerangan Pedagogi (Dari Sifar) bagi setiap komponen 3D Penukar Haba

export const MODEL_INFO = {
  shell_tube: {
    title: 'Anatomi 3D: 1-Shell, 2-Tube Pass Heat Exchanger',
    defaultPart: 'baffles',
    parts: {
      shell: {
        name: 'Kerang Luar (Outer Shell)',
        tag: 'Sisi Panas',
        desc: 'Silinder tekanan luar yang menampung aliran bendalir panas dan melindungi keseluruhan berkas tiub di dalamnya.',
        why: 'Memaksa bendalir panas mengalir di sekeliling luar tiub-U sambil menampung tekanan operasi loji.'
      },
      baffles: {
        name: 'Sesekat (Baffles — 4 Keping)',
        tag: 'Pencetus Gelora',
        desc: 'Plat separa bulatan yang dipasang berselang-seli di dalam kerang bagi memaksa bendalir panas bergerak secara zig-zag.',
        why: 'Tanpa sesekat, bendalir akan lalu terus (bypass). Aliran zig-zag meningkatkan gelora (pekali h_o naik) dan menyokong berat tiub supaya tidak melentur.'
      },
      tubes: {
        name: 'Berkas Tiub-U (2 Laluan / 2-Pass)',
        tag: 'Sisi Sejuk',
        desc: 'Sekumpulan tiub logam berbentuk U yang membawa bendalir sejuk masuk di bahagian bawah (Pass 1), berpusing 180°, dan keluar di bahagian atas (Pass 2).',
        why: 'Bentuk U membenarkan tiub mengembang secara bebas apabila panas tanpa retak, dan menggandakan jarak laluan haba dalam ruang yang padat.'
      },
      tubesheet: {
        name: 'Plat Pemegang Tiub (Tube Sheet)',
        tag: 'Pengasing Mutlak',
        desc: 'Plat logam tebal berlubang di mana semua hujung tiub dikimpal atau dikepit rapat.',
        why: 'Ini ialah "dinding sempadan" paling kritikal yang memastikan bendalir kerang (panas) dan bendalir tiub (sejuk) tidak sesekali bercampur!'
      },
      bonnet: {
        name: 'Kepala Bonet & Pembahagi Laluan',
        tag: 'Pengagih Aliran',
        desc: 'Ruang penutup di hujung kiri yang dibahagi dua oleh plat pembahagi (pass partition) di tengahnya.',
        why: 'Mengasingkan aliran masuk sejuk ke tiub bahagian bawah (Pass 1) dan mengumpulkan aliran keluar yang sudah panas daripada tiub bahagian atas (Pass 2).'
      }
    }
  },
  double_pipe: {
    title: 'Anatomi 3D: Tiub Berganda Konsentrik (Double-Pipe)',
    defaultPart: 'inner_pipe',
    parts: {
      inner_pipe: {
        name: 'Paip Dalaman (Inner Pipe — Panas)',
        tag: 'Teras Haba',
        desc: 'Paip logam tengah yang membawa bendalir panas dari kiri ke kanan.',
        why: 'Dinding luar paip inilah permukaan pemindahan haba (A = π · OD · L) tempat haba mengalir keluar ke bendalir sejuk.'
      },
      annulus: {
        name: 'Jaket Luar / Ruang Anulus (Sejuk)',
        tag: 'Saluran Luar',
        desc: 'Paip berdiameter lebih besar yang menyelubungi paip dalaman, membentuk ruang cincin (anulus) di sekelilingnya.',
        why: 'Boleh disusun secara Berlawanan (Counter-Flow, paling cekap — seperti salur darah kaki penguin) atau Selari (Parallel-Flow).'
      },
      nozzles: {
        name: 'Nozel Masuk & Keluar Anulus',
        tag: 'Sambungan Paip',
        desc: 'Saluran masuk dan keluar bendalir sejuk pada kedua-dua hujung jaket luar.',
        why: 'Menentukan arah aliran anulus. Menukar nozel masuk dari kanan ke kiri mengubah operasi daripada Berlawanan kepada Selari.'
      }
    }
  },
  crossflow: {
    title: 'Anatomi 3D: Aliran Silang Bersirip (Radiator Kereta)',
    defaultPart: 'fins',
    parts: {
      tubes: {
        name: 'Tiub Penyejuk Mendatar (Panas)',
        tag: 'Cecair Coolant',
        desc: 'Susunan tiub selari yang membawa air/coolant panas dari enjin merentasi teras radiator.',
        why: 'Membahagikan aliran kepada banyak tiub kecil memaksimumkan nisbah luas permukaan kepada isi padu bendalir.'
      },
      fins: {
        name: 'Sirip Penyejuk Menegak (Cooling Fins)',
        tag: 'Pengganda Luas',
        desc: 'Kepingan aluminium nipis yang dipasang rapat merentasi tiub untuk memisahkan laluan udara.',
        why: 'Udara mempunyai pekali olakan (h_o) yang sangat rendah. Sirip menggandakan luas sentuhan udara dan menjadikan aliran udara "unmixed" (tidak bercampur ke sisi).'
      },
      headers: {
        name: 'Tangki Pengumpul (Inlet & Outlet Headers)',
        tag: 'Pengagih Tiub',
        desc: 'Ruang pengagih di kiri dan kanan yang membahagikan cecair panas secara sekata ke semua tiub.',
        why: 'Memastikan setiap tiub mendapat kadar aliran coolant yang seimbang tanpa zon genangan.'
      }
    }
  }
};
