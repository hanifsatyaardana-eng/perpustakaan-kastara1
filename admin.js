(function () {
  "use strict";

  /* ---------- Helper ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function el(tag, cls, teks) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (teks !== undefined) e.textContent = teks;
    return e;
  }
  function baca(key) {
    try { return localStorage.getItem(key); } catch (err) { return null; }
  }
  function muat(key, fallback) {
    try { return JSON.parse(baca(key)) || fallback; } catch (err) { return fallback; }
  }
  function simpan(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (err) {}
  }
  function rupiah(n) { return "Rp " + Number(n || 0).toLocaleString("id-ID"); }
  function tgl(ms) {
    return new Date(ms).toLocaleString("id-ID", {
      day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
    });
  }
  function jam(ms) {
    return new Date(ms).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  }
  function durasi(ms) {
    var s = Math.max(0, Math.round(ms / 1000));
    var j = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), d = s % 60;
    return (j ? j + " j " : "") + (j || m ? m + " m " : "") + d + " d";
  }

  /* ---------- Pastikan lonceng ada di halaman ----------
     (jika admin.html belum diperbarui, bagian ini dipasang otomatis) */
  (function pastikanMarkup() {
    if (!$("#bell")) {
      var acct = $(".me .acct");
      if (acct) {
        acct.insertAdjacentHTML("beforebegin",
          '<div class="notif">' +
            '<button class="icon-btn" id="bell" type="button" aria-label="Notifikasi" aria-expanded="false" aria-controls="notifPanel">' +
              '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>' +
              '<b class="badge" hidden>0</b>' +
            '</button>' +
            '<div class="notif-panel" id="notifPanel" hidden>' +
              '<div class="np-head"><span>Notifikasi</span></div>' +
              '<div class="np-empty" id="npEmpty">Belum ada notifikasi.</div>' +
              '<div class="np-list" id="npList"></div>' +
              '<div class="np-foot"><button type="button" class="np-clear" id="npClear" hidden>Hapus semua</button></div>' +
            '</div>' +
          '</div>');
      }
    }
  })();

  /* ---------- Kunci penyimpanan (sama dengan script.js) ---------- */
  var KEY = {
    akun: "perpus-akun",
    tema: "perpus-theme",
    pinjam: "perpus-pinjaman",
    denda: "perpus-denda",
    notif: "perpus-notif",
    log: "perpus-log",
    harga: "perpus-harga",
    diskon: "perpus-diskon-buku", // { idBuku: persen } diskon per buku, dibaca halaman mahasiswa
    stok: "perpus-stok",               // stok untuk BELANJA (Kelola Koleksi)
    stokPinjam: "perpus-stok-pinjam",  // stok untuk PEMINJAMAN (Kelola Pinjaman)
    umum: "perpus-pengumuman",
    minta: "perpus-permintaan",
    riwayat: "perpus-riwayat",
    notifAdmin: "perpus-notif-admin",
    terlihat: "perpus-admin-terlihat",
    ulasan: "perpus-ulasan"
  };
  var LAMA_PINJAM_DETIK = 30; // harus sama dengan script.js
  var STOK_AWAL = 5;          // stok awal tiap buku (harus sama dengan script.js)
  var NOMINAL_DENDA = 50000;
  var BATAS_BAYAR_DETIK = 30; // harus sama dengan script.js
  var BUNGA_PERSEN = 5;       // bunga berulang tiap BATAS_BAYAR_DETIK pada denda yang belum dibayar

  /* ---------- Data koleksi (urut sama dengan Katalog) ---------- */
  var BUKU = [
    ["Don’t Make Me Think", "Steve Krug", "think.jpg", 150000],
    ["The Road to React", "Robin Wieruch", "react.jpg", 185000],
    ["Sprint", "Jake Knapp", "sprint.jpg", 140000],
    ["Harry Potter and the Philosopher’s Stone", "J.K. Rowling", "potter.jpg", 120000],
    ["Rich Dad Poor Dad", "Robert T. Kiyosaki", "richdad.jpg", 110000],
    ["Scope & Closures", "Kyle Simpson", "scope.jpg", 95000],
    ["Langkah Mudah Belajar Analisi Data", "Randi Adrika Putra", "analisis.jpg", 85000],
    ["Teknik Hacking Untuk Pemula", "Randi Adrika Putra", "hacking.jpg", 90000],
    ["Langsung Mahir Python", "Aris Defiana, S.Kom", "mahir.jpg", 99000],
    ["Langkah Mudah Belajar Machine Learning", "Randi Adrika Putra", "ml.jpg", 105000],
    ["Pemrograman Python", "Adam Saputra, S.Si", "sakti.jpg", 79000],
    ["Langkah Mudah Belajar Membuat Aplikasi Data", "Randi Adrika Putra", "streamlit.jpg", 95000],
    ["Belajar Pemrograman Web untuk Pemula", "Kristianto Haryodi", "html.jpg", 89000],
    ["Langkah Mudah Pemrograman Web dengan PHP untuk Pemula", "Adam Saputra, S.Si", "shopping.jpg", 85000],
    ["Cantik Itu Luka", "Eka Kurniawan", "novel.jpg", 110000],
    null, // b16 (Wujud Tanpa Suara) dihapus; dibiarkan kosong agar id buku lain tidak bergeser
    ["Rinjani", "Nabila N. Harris", "rinjani.jpg", 98000],
    ["7ujuh", "Abdul Rasyid B Damanik", "tujuh.jpg", 89000],
    ["Dilan: Dia adalah Dilanku Tahun 1991", "Pidi Baiq", "dilan.jpg", 100000],
    ["Sumur", "Eka Kurniawan", "sumur.jpg", 92000],
    ["Studi Pemikiran Islam", "Juyanti & Yudo Zulkarnain", "pemikiran.jpg", 87000],
    ["Studi Islam Kaaffah", "Wawan Hermawan, dkk.", "studi.jpg", 94000],
    ["Buku Iqro’", "KH. As’ad Humam", "iqro.jpg", 25000],
    ["Juz ’Amma Terjemah", "Tim Penyusun", "data:image/jpeg;base64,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", 35000]
  ].map(function (b, i) {
    if (!b) return null;
    return { id: "b" + (i + 1), judul: b[0], penulis: b[1], cover: b[2], hargaAwal: b[3] };
  }).filter(Boolean);

  function hargaBuku(b) {
    var h = muat(KEY.harga, {});
    return h[b.id] || b.hargaAwal;
  }

  // Diskon per buku (persen, 0 = tidak ada) dan harga setelah diskon
  function diskonBuku(b) {
    var p = Math.round(Number(muat(KEY.diskon, {})[b.id]) || 0);
    return p >= 1 && p <= 100 ? p : 0;
  }
  function hargaDiskon(normal, persen) {
    return persen ? Math.round(normal * (100 - persen) / 100) : normal;
  }

  function sampul(src, judul) {
    var t = el("div", "t");
    var img = el("img", "cover");
    img.src = src;
    img.alt = "Sampul " + judul;
    t.appendChild(img);
    return t;
  }
  function infoBuku(src, judul, sub) {
    var t = sampul(src, judul);
    var s = el("span");
    s.appendChild(el("b", "", judul));
    if (sub) s.appendChild(el("small", "", sub));
    t.appendChild(s);
    return t;
  }

  /* ---------- Toast ----------
     Pop-up dinonaktifkan di halaman admin; pemanggilnya dibiarkan agar kode lain tidak berubah. */
  function toast() {}

  // Kirim notifikasi ke lonceng mahasiswa
  // Pastikan kalimat notifikasi selalu diakhiri titik
  function akhiriTitik(teks) {
    teks = String(teks || "").trim();
    if (!teks || /\.$/.test(teks)) return teks;
    return teks.replace(/[\s,;:!?]+$/, "") + ".";
  }

  function kirimNotif(teks, judul, tujuan, jenis, dariAdmin, ikon) {
    teks = akhiriTitik(teks);
    var notif = muat(KEY.notif, []);
    notif.unshift({ teks: teks, judul: judul, tujuan: tujuan, jenis: jenis, waktu: Date.now(), baru: true, dariAdmin: !!dariAdmin, ikon: ikon || "" });
    simpan(KEY.notif, notif.slice(0, 20));
  }

  /* =====================================================
      1. DASHBOARD
     ===================================================== */
  var AKSI = {
    pinjam: { teks: "Dipinjam", kelas: "p-info" },
    kembali: { teks: "Dikembalikan", kelas: "p-ok" },
    beli: { teks: "Dibeli", kelas: "p-ok" },
    denda: { teks: "Bayar denda", kelas: "p-warn" },
    minta: { teks: "Minta pinjam", kelas: "p-warn" },
    tarik: { teks: "Permintaan dibatalkan", kelas: "p-muted" },
    tolak: { teks: "Ditolak", kelas: "p-bad" }
  };

  function tombolIzin(id) {
    var act = el("div", "a-act");
    var ok = el("button", "btn btn-ok", "Izinkan");
    ok.type = "button";
    ok.setAttribute("data-setuju", id);
    var no = el("button", "btn out btn-bad", "Tolak");
    no.type = "button";
    no.setAttribute("data-tolak", id);
    act.appendChild(ok);
    act.appendChild(no);
    return act;
  }

  function itemLog(h) {
    var a = AKSI[h.aksi] || { teks: h.aksi, kelas: "p-muted" };
    var row = el("div", "li");
    var sub = h.penulis;
    if (h.aksi === "beli") sub = h.jumlah + " × · " + (h.metode || "-");
    if (h.oleh === "admin") sub = h.aksi === "pinjam" ? "Disetujui admin" : "Dicatat admin";
    if (h.aksi === "tolak" && h.alasan) sub = "Alasan: " + h.alasan;
    row.appendChild(infoBuku(h.cover, h.judul, sub));

    // Permintaan yang masih menunggu: tampilkan tombol Izinkan / Tolak langsung di baris ini
    var idMinta = null;
    if (h.aksi === "minta") {
      var req = muat(KEY.minta, {});
      Object.keys(req).forEach(function (id) {
        if (req[id].judul === h.judul && req[id].waktu === h.waktu) idMinta = id;
      });
    }
    if (idMinta) {
      row.appendChild(el("span", "pill p-warn", "Menunggu izin"));
      row.appendChild(tombolIzin(idMinta));
    } else {
      row.appendChild(el("span", "pill " + a.kelas, a.teks));
    }
    var r = el("span", "li-r");
    if (h.total) r.appendChild(el("b", "", rupiah(h.total)));
    r.appendChild(document.createTextNode(tgl(h.waktu)));
    row.appendChild(r);
    return row;
  }

  function renderDashboard() {
    var pinjaman = muat(KEY.pinjam, {});
    var denda = muat(KEY.denda, []);
    var log = muat(KEY.log, []);
    var now = Date.now();

    $("#stKoleksi").textContent = BUKU.length;
    var ids = Object.keys(pinjaman);
    $("#stKoleksiSub").textContent = (BUKU.length - ids.length) + " tersedia di rak";
    $("#stPinjam").textContent = ids.length;
    var telat = ids.filter(function (id) { return now > pinjaman[id].pinjam + LAMA_PINJAM_DETIK * 1000; }).length;
    $("#stTelat").textContent = telat + " terlambat";

    var tagihan = denda.filter(function (f) { return !f.lunas; });
    $("#stDenda").textContent = rupiah(tagihan.reduce(function (s, f) { return s + f.jumlah; }, 0));
    $("#stDendaSub").textContent = tagihan.length + " tagihan";

    var beli = log.filter(function (h) { return h.aksi === "beli"; });
    $("#stJual").textContent = rupiah(beli.reduce(function (s, h) { return s + (h.total || 0); }, 0));
    $("#stJualSub").textContent = beli.reduce(function (s, h) { return s + (h.jumlah || 1); }, 0) + " buku terjual";

    var ulasan = muat(KEY.ulasan, []);
    var jmlUlasan = ulasan.length;
    var rata = jmlUlasan ? ulasan.reduce(function (s, u) { return s + (u.rating || 0); }, 0) / jmlUlasan : 0;
    $("#stRating").textContent = jmlUlasan ? "\u2605 " + rata.toFixed(1).replace(".", ",") + " / 5" : "\u2013";
    $("#stRatingSub").textContent = jmlUlasan + " ulasan";

    var act = $("#dashAct");
    act.innerHTML = "";
    $("#dashActEmpty").hidden = log.length > 0;
    log.forEach(function (h) { act.appendChild(itemLog(h)); }); // tampilkan semua aktivitas, halaman bisa di-scroll

    var top = $("#dashTop");
    top.innerHTML = "";
    var rekap = terjualPerJudul(log);
    var urut = Object.keys(rekap).sort(function (a, b) { return rekap[b].jumlah - rekap[a].jumlah; }).slice(0, 5);
    $("#dashTopEmpty").hidden = urut.length > 0;
    urut.forEach(function (judul, i) {
      var r = rekap[judul];
      var row = el("div", "li");
      row.appendChild(el("span", "rank", String(i + 1)));
      row.appendChild(infoBuku(r.cover, judul, r.jumlah + " terjual"));
      var kanan = el("span", "li-r");
      kanan.appendChild(el("b", "", rupiah(r.total)));
      row.appendChild(kanan);
      top.appendChild(row);
    });

    var nMinta = Object.keys(muat(KEY.minta, {})).length;
    var nM = $("#navMinta");
    nM.hidden = !nMinta; nM.textContent = nMinta;
    $("#dashAlert").hidden = !nMinta;
    $("#dashAlertN").textContent = nMinta;

    var nP = $("#navPinjam"), nD = $("#navDenda");
    nP.hidden = !ids.length; nP.textContent = ids.length;
    nD.hidden = !tagihan.length; nD.textContent = tagihan.length;
  }

  function terjualPerJudul(log) {
    var r = {};
    log.forEach(function (h) {
      if (h.aksi !== "beli") return;
      if (!r[h.judul]) r[h.judul] = { jumlah: 0, total: 0, cover: h.cover };
      r[h.judul].jumlah += h.jumlah || 1;
      r[h.judul].total += h.total || 0;
    });
    return r;
  }

  /* =====================================================
      2. KELOLA KOLEKSI
     ===================================================== */
  var cariKoleksi = $("#cariKoleksi");
  var halKoleksi = 1;
  var PER_HAL_KOLEKSI = 6; // jumlah buku per halaman
  function norm(s) { return s.toLowerCase().replace(/[’‘]/g, "'"); }

  // Stok buku (diatur admin). Stok 0 = "Habis" di sisi mahasiswa
  function stokBuku(b) {
    var s = muat(KEY.stok, {});
    return typeof s[b.id] === "number" ? s[b.id] : STOK_AWAL;
  }
  function stokId(id) {
    var s = muat(KEY.stok, {});
    return typeof s[id] === "number" ? s[id] : STOK_AWAL;
  }
  // Stok belanja: diubah di Kelola Koleksi
  function aturStok(id, nilai) {
    nilai = Math.round(Number(nilai));
    if (isNaN(nilai)) return;
    nilai = Math.max(0, Math.min(999, nilai));
    var s = muat(KEY.stok, {});
    s[id] = nilai;
    simpan(KEY.stok, s);
    renderKoleksi();
  }

  // Stok pinjam: terpisah dari stok belanja, diubah di Kelola Pinjaman
  function stokPinjamBuku(b) { return stokPinjamId(b.id); }
  function stokPinjamId(id) {
    var s = muat(KEY.stokPinjam, {});
    return typeof s[id] === "number" ? s[id] : STOK_AWAL;
  }
  function aturStokPinjam(id, nilai) {
    nilai = Math.round(Number(nilai));
    if (isNaN(nilai)) return;
    nilai = Math.max(0, Math.min(999, nilai));
    var s = muat(KEY.stokPinjam, {});
    s[id] = nilai;
    simpan(KEY.stokPinjam, s);
    renderKelolaPinjaman(true);
    renderDashboard();
  }

  // Kotak stok  \u2212 [angka] +  (atribut data berbeda untuk stok belanja dan stok pinjam)
  function editorStok(b, stok, atribut) {
    var ed = el("div", "stok-ed");
    var kurang = el("button", "", "\u2212");
    kurang.type = "button";
    kurang.setAttribute("data-" + atribut, "kurang");
    kurang.setAttribute("data-id", b.id);
    kurang.setAttribute("aria-label", "Kurangi stok " + b.judul);
    kurang.disabled = stok <= 0;
    var inp = el("input", "stok-in");
    inp.type = "number";
    inp.min = "0";
    inp.max = "999";
    inp.value = stok;
    inp.setAttribute("data-" + atribut + "-in", b.id);
    inp.setAttribute("aria-label", "Stok " + b.judul);
    var tambah = el("button", "", "+");
    tambah.type = "button";
    tambah.setAttribute("data-" + atribut, "tambah");
    tambah.setAttribute("data-id", b.id);
    tambah.setAttribute("aria-label", "Tambah stok " + b.judul);
    ed.appendChild(kurang);
    ed.appendChild(inp);
    ed.appendChild(tambah);
    return ed;
  }

  function renderKoleksi() {
    var list = $("#koleksiList");
    var q = norm(cariKoleksi.value.trim());
    var pinjaman = muat(KEY.pinjam, {});
    var rekap = terjualPerJudul(muat(KEY.log, []));
    var hargaUbah = muat(KEY.harga, {});
    list.innerHTML = "";
    var cocok = BUKU.filter(function (b) {
      return !q || norm(b.judul + " " + b.penulis).indexOf(q) !== -1;
    });
    var n = cocok.length;
    var hal = Math.max(1, Math.ceil(n / PER_HAL_KOLEKSI));
    if (halKoleksi > hal) halKoleksi = hal;
    var awal = (halKoleksi - 1) * PER_HAL_KOLEKSI;

    cocok.slice(awal, awal + PER_HAL_KOLEKSI).forEach(function (b) {
      var row = el("div", "arow arow-jual");
      row.appendChild(infoBuku(b.cover, b.judul, b.penulis));

      // Stok untuk belanja (terpisah dari stok pinjam di menu Kelola Pinjaman)
      var stokJual = stokBuku(b);
      var st = el("div");
      st.setAttribute("data-l", "Stok belanja");
      st.appendChild(editorStok(b, stokJual, "stok"));
      row.appendChild(st);

      var h = el("div", "num", rupiah(hargaBuku(b)));
      h.setAttribute("data-l", "Harga jual");
      if (hargaUbah[b.id]) h.appendChild(el("small", "", "awal " + rupiah(b.hargaAwal)));
      row.appendChild(h);

      var tj = el("div", "num", String(rekap[b.judul] ? rekap[b.judul].jumlah : 0));
      tj.setAttribute("data-l", "Terjual");
      row.appendChild(tj);

      var act = el("div", "a-act");
      var btn = el("button", "btn", "Ubah harga");
      btn.type = "button";
      btn.setAttribute("data-harga", b.id);
      act.appendChild(btn);
      row.appendChild(act);
      list.appendChild(row);
    });

    $("#koleksiEmpty").hidden = n > 0;
    var akhir = Math.min(awal + PER_HAL_KOLEKSI, n);
    $("#koleksiFoot").textContent = n ? "Menampilkan " + (awal + 1) + "\u2013" + akhir + " dari " + n + " koleksi (halaman " + halKoleksi + " dari " + hal + ")" : "Menampilkan 0 dari " + BUKU.length + " koleksi";

    isiPager($("#koleksiPager"), halKoleksi, hal);
  }

  // Kotak paginasi sama seperti Katalog mahasiswa: ‹ 1 2 ... 5 ›
  function isiPager(box, page, pages) {
    box.innerHTML = "";
    box.hidden = pages <= 1;
    if (pages <= 1) return;

    function add(label, target, opts) {
      var b = el("button", "", label);
      b.type = "button";
      b.setAttribute("data-page", target);
      if (opts.disabled) b.disabled = true;
      if (opts.current) {
        b.classList.add("cur");
        b.setAttribute("aria-current", "page");
      }
      b.setAttribute("aria-label", opts.label);
      box.appendChild(b);
    }

    add("\u2039", page - 1, { disabled: page === 1, label: "Halaman sebelumnya" });

    // Paling banyak 3 nomor halaman, jendela nomor ikut bergeser
    var list;
    if (pages <= 3) {
      list = [];
      for (var i = 1; i <= pages; i++) list.push(i);
    } else if (page >= pages - 1) {
      list = [pages - 2, pages - 1, pages];
    } else {
      list = [page, page + 1, pages];
    }

    var prev = 0;
    list.forEach(function (n) {
      if (n - prev > 1 && prev !== 0) box.appendChild(el("span", "gap", "..."));
      add(String(n), n, { current: n === page, label: "Halaman " + n });
      prev = n;
    });

    add("\u203a", page + 1, { disabled: page === pages, label: "Halaman berikutnya" });
  }

  cariKoleksi.addEventListener("input", function () { halKoleksi = 1; renderKoleksi(); });
  $("#koleksiPager").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-page]");
    if (!b || b.disabled) return;
    halKoleksi = Number(b.getAttribute("data-page"));
    renderKoleksi();
    $("#koleksi h2").scrollIntoView({ block: "start" });
  });

  /* ---------- Kelola Pinjaman: stok buku & jumlah buku yang dipinjam ---------- */
  var halKP = 1;
  var PER_HAL_KP = 6; // jumlah buku per halaman
  var cariKP = $("#cariKP");

  function renderKelolaPinjaman(paksa) {
    var list = $("#kpList");
    if (!list) return;
    var pinjaman = muat(KEY.pinjam, {});
    var now = Date.now();

    // Kartu ringkasan
    var tersedia = 0, dipinjam = 0, telat = 0, habis = 0;
    BUKU.forEach(function (b) {
      var s = stokPinjamBuku(b);
      tersedia += s;
      if (s <= 0) habis++;
      var p = pinjaman[b.id];
      if (p) {
        dipinjam++;
        if (now > p.pinjam + LAMA_PINJAM_DETIK * 1000) telat++;
      }
    });
    $("#kpTersedia").textContent = tersedia;
    $("#kpHabis").textContent = habis + " judul habis";
    $("#kpPinjam").textContent = dipinjam;
    $("#kpTelat").textContent = telat + " terlambat";

    if (!paksa && list.contains(document.activeElement)) return; // sedang mengetik stok: jangan timpa isian

    var q = norm(cariKP.value.trim());
    var cocok = BUKU.filter(function (b) {
      return !q || norm(b.judul + " " + b.penulis).indexOf(q) !== -1;
    });
    var n = cocok.length;
    var hal = Math.max(1, Math.ceil(n / PER_HAL_KP));
    if (halKP > hal) halKP = hal;
    var awal = (halKP - 1) * PER_HAL_KP;

    list.innerHTML = "";
    cocok.slice(awal, awal + PER_HAL_KP).forEach(function (b) {
      var row = el("div", "arow arow-kp");
      row.appendChild(infoBuku(b.cover, b.judul, b.penulis));

      var stok = stokPinjamBuku(b);
      var st = el("div");
      st.setAttribute("data-l", "Stok pinjam");
      st.appendChild(editorStok(b, stok, "pstok"));
      row.appendChild(st);

      var p = pinjaman[b.id];
      var pj = el("div");
      pj.setAttribute("data-l", "Sedang dipinjam");
      pj.appendChild(el("b", "num", p ? "1" : "0")); // hanya angka, tanpa tulisan status
      row.appendChild(pj);

      list.appendChild(row);
    });

    $("#kpEmpty").hidden = n > 0;
    var akhir = Math.min(awal + PER_HAL_KP, n);
    $("#kpFoot").textContent = n ? "Menampilkan " + (awal + 1) + "\u2013" + akhir + " dari " + n + " buku (halaman " + halKP + " dari " + hal + ")" : "Menampilkan 0 dari " + BUKU.length + " buku";
    isiPager($("#kpPager"), halKP, hal);
  }

  cariKP.addEventListener("input", function () { halKP = 1; renderKelolaPinjaman(true); });
  $("#kpPager").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-page]");
    if (!b || b.disabled) return;
    halKP = Number(b.getAttribute("data-page"));
    renderKelolaPinjaman(true);
    $("#kelola-pinjaman h2").scrollIntoView({ block: "start" });
  });

  // Ubah stok PINJAM (tombol \u2212 / + atau ketik angka)
  $("#kpList").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-pstok]");
    if (!b) return;
    var id = b.getAttribute("data-id");
    aturStokPinjam(id, stokPinjamId(id) + (b.getAttribute("data-pstok") === "tambah" ? 1 : -1));
  });
  $("#kpList").addEventListener("change", function (e) {
    var i = e.target.closest("input[data-pstok-in]");
    if (i) aturStokPinjam(i.getAttribute("data-pstok-in"), i.value);
  });

  // Ubah stok BELANJA di Kelola Koleksi (tombol \u2212 / + atau ketik angka)
  $("#koleksiList").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-stok]");
    if (!b) return;
    var id = b.getAttribute("data-id");
    aturStok(id, stokId(id) + (b.getAttribute("data-stok") === "tambah" ? 1 : -1));
  });
  $("#koleksiList").addEventListener("change", function (e) {
    var i = e.target.closest("input[data-stok-in]");
    if (i) aturStok(i.getAttribute("data-stok-in"), i.value);
  });

  /* ---------- Atur diskon buku (tabel terpisah di bawah Kelola Koleksi) ---------- */
  var halDiskon = 1;
  var PER_HAL_DISKON = 6; // jumlah buku per halaman
  var diskonOn = {}; // { idBuku: true } saklar On yang belum disimpan (kolom diskon masih 0)
  var diskonDraft = {}; // { idBuku: persen } perubahan yang belum disimpan (0 = tanpa diskon)

  function persenDiskon(b) {
    return typeof diskonDraft[b.id] === "number" ? diskonDraft[b.id] : diskonBuku(b);
  }

  // Isi kolom "Harga akhir" dan label On/Off sebuah baris sesuai persen sekarang
  function isiBarisDiskon(row, b, persen, dariKetik) {
    var akhir = $(".dk-akhir", row);
    var normal = hargaBuku(b);
    akhir.innerHTML = "";
    if (persen >= 1 && persen <= 100) {
      akhir.appendChild(el("s", "", rupiah(normal)));
      akhir.appendChild(el("b", "", rupiah(hargaDiskon(normal, persen))));
    } else {
      akhir.appendChild(document.createTextNode(rupiah(normal)));
    }
    var cb = $(".dk-cb", row);
    // Saat mengetik, saklar dibiarkan (agar kolom tidak terkunci di tengah pengetikan)
    if (!dariKetik) cb.checked = persen > 0 || !!diskonOn[b.id];
    $(".dk-onoff", row).textContent = cb.checked ? "On" : "Off";
    // Kolom diskon hanya bisa diisi jika saklar On
    var inp = $(".dk-in", row);
    inp.disabled = !cb.checked;
    $(".dk-c", row).classList.toggle("dk-mati", !cb.checked);
  }

  function renderDiskon() {
    var list = $("#diskonList");
    if (!list) return;
    if (list.contains(document.activeElement)) return; // sedang mengetik: jangan timpa isian
    list.innerHTML = "";
    var q = norm($("#cariDiskon").value.trim());
    var cocok = BUKU.filter(function (b) {
      return !q || norm(b.judul + " " + b.penulis).indexOf(q) !== -1;
    });
    var n = cocok.length;
    var hal = Math.max(1, Math.ceil(n / PER_HAL_DISKON));
    if (halDiskon > hal) halDiskon = hal;
    var awal = (halDiskon - 1) * PER_HAL_DISKON;
    $("#diskonEmpty").hidden = n > 0;
    cocok.slice(awal, awal + PER_HAL_DISKON).forEach(function (b) {
      var persen = persenDiskon(b);
      var row = el("div", "dk-row");
      row.setAttribute("data-dk", b.id);
      var info = infoBuku(b.cover, b.judul, b.penulis); // sampul + judul + penulis, sama seperti tabel Kelola
      info.classList.add("dk-judul");
      row.appendChild(info);
      var n = el("span", "dk-normal", rupiah(hargaBuku(b)));
      n.setAttribute("data-l", "Harga normal");
      row.appendChild(n);

      var c = el("span", "dk-c");
      c.setAttribute("data-l", "Diskon (%)");
      var inp = el("input", "dk-in");
      inp.type = "number";
      inp.min = "0";
      inp.max = "100";
      inp.step = "1";
      inp.value = persen;
      inp.setAttribute("aria-label", "Diskon " + b.judul + " dalam persen");
      c.appendChild(inp);
      row.appendChild(c);

      var ak = el("span", "dk-akhir");
      ak.setAttribute("data-l", "Harga akhir");
      row.appendChild(ak);

      var lab = el("label", "dk-aktif");
      lab.setAttribute("data-l", "Aktif");
      var cb = el("input", "dk-cb");
      cb.type = "checkbox";
      cb.setAttribute("aria-label", "Aktifkan diskon " + b.judul);
      lab.appendChild(cb);
      lab.appendChild(el("span", "dk-onoff"));
      row.appendChild(lab);

      isiBarisDiskon(row, b, persen);
      list.appendChild(row);
    });
    var akhir = Math.min(awal + PER_HAL_DISKON, n);
    $("#diskonFoot").textContent = n ? "Menampilkan " + (awal + 1) + "\u2013" + akhir + " dari " + n + " buku (halaman " + halDiskon + " dari " + hal + ")" : "Menampilkan 0 dari " + BUKU.length + " buku";
    isiPager($("#diskonPager"), halDiskon, hal);
  }

  $("#cariDiskon").addEventListener("input", function () { halDiskon = 1; renderDiskon(); });
  $("#diskonPager").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-page]");
    if (!b || b.disabled) return;
    halDiskon = Number(b.getAttribute("data-page"));
    renderDiskon();
    $(".dk-sec").scrollIntoView({ block: "start" });
  });

  function bukuDiskon(row) {
    var id = row.getAttribute("data-dk");
    return BUKU.filter(function (x) { return x.id === id; })[0];
  }

  // Mengetik persen > 0 menyalakan diskon, 0 mematikannya; saklar On/Off mengisi 10% atau 0%
  $("#diskonList").addEventListener("input", function (e) {
    var inp = e.target.closest(".dk-in");
    if (!inp) return;
    var row = inp.closest(".dk-row");
    var persen = Math.round(Number(inp.value));
    if (isNaN(persen) || persen < 0) persen = 0;
    diskonDraft[row.getAttribute("data-dk")] = persen;
    isiBarisDiskon(row, bukuDiskon(row), persen, true);
  });

  $("#diskonList").addEventListener("change", function (e) {
    var cb = e.target.closest(".dk-cb");
    if (!cb) return;
    var row = cb.closest(".dk-row");
    var persen = 0; // On: kolom tetap 0 sampai admin mengisi sendiri
    var idBuku = row.getAttribute("data-dk");
    diskonOn[idBuku] = cb.checked;
    diskonDraft[idBuku] = persen;
    var inp = $(".dk-in", row);
    inp.value = persen;
    isiBarisDiskon(row, bukuDiskon(row), persen, true);
    if (cb.checked) { inp.focus(); inp.select(); }
  });

  // Pop-up (toast) dimatikan di halaman admin, jadi hasil simpan ditampilkan sebagai teks di samping tombol
  var timerStatusDiskon = null;
  function statusDiskon(teks, gagal) {
    var s = $("#diskonStatus");
    s.textContent = teks;
    s.className = "dk-status" + (gagal ? " bad" : "");
    clearTimeout(timerStatusDiskon);
    timerStatusDiskon = setTimeout(function () { s.textContent = ""; }, 4000);
  }

  $("#diskonSimpan").addEventListener("click", function () {
    var ids = Object.keys(diskonDraft);
    for (var i = 0; i < ids.length; i++) {
      var p = diskonDraft[ids[i]];
      if (p < 0 || p > 100) {
        var bad = $('.dk-row[data-dk="' + ids[i] + '"] .dk-in');
        if (!bad) { // baris tersembunyi (pencarian/halaman lain): tampilkan halaman barisnya
          $("#cariDiskon").value = "";
          var idx = BUKU.map(function (x) { return x.id; }).indexOf(ids[i]);
          halDiskon = Math.floor(idx / PER_HAL_DISKON) + 1;
          renderDiskon();
          bad = $('.dk-row[data-dk="' + ids[i] + '"] .dk-in');
        }
        var judulBad = BUKU.filter(function (x) { return x.id === ids[i]; })[0].judul;
        statusDiskon("Diskon " + judulBad + " harus 1 sampai 100%.", true);
        if (bad) bad.focus();
        return;
      }
    }
    var semua = muat(KEY.diskon, {});
    var berubah = 0;
    ids.forEach(function (id) {
      var b = BUKU.filter(function (x) { return x.id === id; })[0];
      var lama = diskonBuku(b);
      var baru = diskonDraft[id];
      if (baru === lama) return;
      if (baru) semua[id] = baru; else delete semua[id];
      berubah++;
      var normal = hargaBuku(b);
      if (baru) {
        kirimNotif("Diskon " + baru + "%! Harga jadi " + rupiah(hargaDiskon(normal, baru)) + " (dari " + rupiah(normal) + ").", b.judul, "#belanja", "ok", true, "lonceng");
      } else {
        kirimNotif("Diskon " + lama + "% telah berakhir. Harga kembali " + rupiah(normal) + ".", b.judul, "#belanja", "bad", true, "lonceng");
      }
    });
    simpan(KEY.diskon, semua);
    diskonDraft = {};
    diskonOn = {};
    statusDiskon("", false); // tanpa kalimat konfirmasi; hanya pesan galat yang ditampilkan
    renderDiskon();
  });

  // Dialog ubah harga
  var hargaModal = $("#hargaModal");
  var hargaInput = $("#hargaInput");
  var hargaId = null;

  $("#koleksiList").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-harga]");
    if (!b) return;
    hargaId = b.getAttribute("data-harga");
    var buku = BUKU.filter(function (x) { return x.id === hargaId; })[0];
    $("#hargaJudul").textContent = buku.judul;
    hargaInput.value = hargaBuku(buku);
    hargaModal.hidden = false;
    hargaInput.focus();
    hargaInput.select();
  });

  function tutupHarga() { hargaModal.hidden = true; hargaId = null; }
  $("#hargaBatal").addEventListener("click", tutupHarga);
  hargaModal.addEventListener("click", function (e) { if (e.target === hargaModal) tutupHarga(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !hargaModal.hidden) tutupHarga(); });

  $("#hargaForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var v = Math.round(Number(hargaInput.value));
    if (!hargaId || !(v >= 1000)) return;
    var buku = BUKU.filter(function (x) { return x.id === hargaId; })[0];
    var h = muat(KEY.harga, {});
    var hargaLama = hargaBuku(buku);
    if (v === buku.hargaAwal) delete h[hargaId]; else h[hargaId] = v;
    simpan(KEY.harga, h);
    if (v !== hargaLama) {
      // beri tahu mahasiswa lewat lonceng notifikasi
      kirimNotif("Harga berubah dari " + rupiah(hargaLama) + " menjadi " + rupiah(v) + ".", buku.judul, "#belanja", v > hargaLama ? "bad" : "ok", true, "lonceng");
    }
    toast("Harga diperbarui menjadi " + rupiah(v), buku.judul);
    tutupHarga();
    renderSemua();
  });

  /* =====================================================
      3a. PERMINTAAN PINJAM
     ===================================================== */
  function renderPermintaan() {
    var req = muat(KEY.minta, {});
    var pinjaman = muat(KEY.pinjam, {});
    var list = $("#reqList");
    list.innerHTML = "";
    var ids = Object.keys(req).sort(function (a, b) { return req[a].waktu - req[b].waktu; });
    $("#reqEmpty").hidden = ids.length > 0;

    ids.forEach(function (id) {
      var r = req[id];
      var row = el("div", "arow arow-req");
      row.appendChild(infoBuku(r.cover, r.judul, r.penulis));
      row.appendChild(el("div", "", tgl(r.waktu)));
      var act = el("div", "a-act");
      var ok = el("button", "btn btn-ok", "Izinkan");
      ok.type = "button";
      ok.setAttribute("data-setuju", id);
      var no = el("button", "btn out btn-bad", "Tolak");
      no.type = "button";
      no.setAttribute("data-tolak", id);
      act.appendChild(ok);
      act.appendChild(no);
      row.appendChild(act);
      list.appendChild(row);
    });
  }

  function catatKeduanya(entri) {
    // Riwayat mahasiswa + log admin
    var riw = muat(KEY.riwayat, []);
    riw.unshift(entri);
    simpan(KEY.riwayat, riw.slice(0, 100));
    var log = muat(KEY.log, []);
    var e = {};
    for (var k in entri) e[k] = entri[k];
    e.oleh = "admin";
    log.unshift(e);
    simpan(KEY.log, log.slice(0, 500));
  }

  // Berlaku di menu Permintaan, Dashboard, dan Transaksi
  document.addEventListener("click", function (e) {
    var bOk = e.target.closest("button[data-setuju]");
    var bNo = e.target.closest("button[data-tolak]");
    if (!bOk && !bNo) return;
    var id = (bOk || bNo).getAttribute(bOk ? "data-setuju" : "data-tolak");
    var req = muat(KEY.minta, {});
    var r = req[id];
    if (!r) return;
    var pinjaman = muat(KEY.pinjam, {});

    if (bOk) {
      if (pinjaman[id]) {
        toast("Buku ini masih dipinjam", r.judul, "bad");
        return;
      }
      if (stokPinjamId(id) <= 0) {
        alert("Stok pinjam buku ini 0. Tambah stok di menu Kelola Pinjaman dulu sebelum mengizinkan peminjaman.");
        return;
      }
      var sisa = muat(KEY.stokPinjam, {});
      sisa[id] = stokPinjamId(id) - 1; // buku yang dipinjam mengurangi stok pinjam
      simpan(KEY.stokPinjam, sisa);
      var now = Date.now();
      pinjaman[id] = { judul: r.judul, penulis: r.penulis, cover: r.cover, pinjam: now };
      simpan(KEY.pinjam, pinjaman);
      delete req[id];
      simpan(KEY.minta, req);
      catatKeduanya({ judul: r.judul, penulis: r.penulis, cover: r.cover, aksi: "pinjam", waktu: now });
      kirimNotif("Permintaan pinjam diizinkan admin. Kembalikan sebelum jatuh tempo.", r.judul, "#pinjaman", "ok", true, "lonceng");
      toast("Permintaan diizinkan", r.judul);
    } else {
      var alasan = prompt("Alasan penolakan (boleh dikosongkan):", "");
      if (alasan === null) return; // admin batal menolak
      alasan = alasan.trim();
      delete req[id];
      simpan(KEY.minta, req);
      var entri = { judul: r.judul, penulis: r.penulis, cover: r.cover, aksi: "tolak", waktu: Date.now() };
      if (alasan) entri.alasan = alasan;
      catatKeduanya(entri);
      kirimNotif("Permintaan pinjam ditolak admin" + (alasan ? ": " + alasan : "."), r.judul, "#riwayat", "bad", true, "lonceng");
      toast("Permintaan ditolak", r.judul, "bad");
    }
    renderSemua();
  });

  /* =====================================================
      3. PEMINJAMAN
     ===================================================== */
  function renderPeminjaman() {
    var pinjaman = muat(KEY.pinjam, {});
    var list = $("#loanList");
    list.innerHTML = "";
    var ids = Object.keys(pinjaman).sort(function (a, b) { return pinjaman[a].pinjam - pinjaman[b].pinjam; });
    $("#loanEmpty").hidden = ids.length > 0;

    ids.forEach(function (id) {
      var p = pinjaman[id];
      var tempo = p.pinjam + LAMA_PINJAM_DETIK * 1000;
      var row = el("div", "arow arow-loan");
      row.appendChild(infoBuku(p.cover, p.judul, p.penulis));
      row.appendChild(el("div", "", jam(p.pinjam)));
      row.appendChild(el("div", "", jam(tempo)));
      var st = el("div");
      var pill = el("span", "pill cd");
      pill.setAttribute("data-tempo", tempo);
      st.appendChild(pill);
      row.appendChild(st);
      list.appendChild(row);
    });
    hitungMundur();
  }

  // Perbarui sisa waktu tiap detik tanpa menggambar ulang tabel
  function hitungMundur() {
    var now = Date.now();
    $$("#loanList [data-tempo]").forEach(function (p) {
      var sisa = Number(p.getAttribute("data-tempo")) - now;
      p.className = "pill cd " + (sisa > 0 ? "p-info" : "p-bad");
      p.textContent = sisa > 0 ? "Sisa " + durasi(sisa) : "Terlambat " + durasi(-sisa);
    });
  }

  /* =====================================================
      4. DENDA
     ===================================================== */
  function renderDenda() {
    var denda = muat(KEY.denda, []);
    var list = $("#fineList");
    list.innerHTML = "";
    $("#fineEmpty").hidden = denda.length > 0;
    var total = 0;

    denda.forEach(function (f, i) {
      if (!f.lunas && !f.dibayar) total += f.jumlah;
      var row = el("div", "fine");
      var ket = "Jatuh tempo " + tgl(f.tempo) + (f.kembali ? " · buku sudah kembali" : " · buku belum kembali") + (f.bunga ? " · termasuk bunga " + BUNGA_PERSEN + "% x" + (f.bunga === true ? 1 : f.bunga) : "");
      var info = infoBuku(f.cover, f.judul, ket);
      var infoTeks = info.querySelector("span");
      infoTeks.querySelector("small").className = "fine-ket"; // keterangan panjang: hanya tampil di layar lebar
      if (f.penulis) infoTeks.appendChild(el("small", "fine-by", f.penulis)); // nama penulis: hanya tampil di HP
      row.appendChild(info);
      row.appendChild(el("span", "pill " + (f.lunas ? "p-ok" : (f.dibayar ? "p-info" : "p-bad")), f.lunas ? "Sudah dibayar" : (f.dibayar ? "Perlu dikonfirmasi" : "Belum dibayar")));

      // Denda + jatuh tempo (di layar lebar pembungkus ini melebur, hanya jumlah denda yang tampil)
      var r2 = el("div", "fine-r2");
      var amt = el("span", "fine-amt", rupiah(f.jumlah));
      amt.setAttribute("data-l", "Denda");
      r2.appendChild(amt);
      var due = el("span", "fine-due", tgl(f.tempo));
      due.setAttribute("data-l", "Jatuh tempo");
      r2.appendChild(due);
      row.appendChild(r2);

      // Ringkasan status buku dan bunga (hanya di HP)
      row.appendChild(el("div", "fine-sub", (f.kembali ? "Buku sudah kembali" : "Buku belum kembali") + (f.bunga ? " \u00b7 termasuk bunga " + BUNGA_PERSEN + "% x" + (f.bunga === true ? 1 : f.bunga) : "")));
      // Tombol hanya aktif setelah mahasiswa menandai sudah membayar
      var b = el("button", "btn btn-ok", f.lunas ? "Lunas" : (f.dibayar ? "Terima pembayaran" : "Menunggu pembayaran"));
      b.type = "button";
      b.setAttribute("data-lunas", i);
      if (f.lunas || !f.dibayar) b.disabled = true;
      row.appendChild(b);
      list.appendChild(row);
    });

    $("#fineTotal").hidden = total === 0;
    $("#fineTotalNum").textContent = rupiah(total);
  }

  // Logika sama dengan tombol Bayar di halaman mahasiswa
  $("#fineList").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-lunas]");
    if (!b) return;
    var denda = muat(KEY.denda, []);
    var f = denda[Number(b.getAttribute("data-lunas"))];
    if (!f || f.lunas || !f.dibayar) return; // belum dibayar mahasiswa: belum bisa diterima
    if (!confirm("Terima pembayaran denda " + rupiah(f.jumlah) + " untuk \"" + f.judul + "\"?")) return;

    if (f.kembali) {
      denda.splice(denda.indexOf(f), 1);
      kirimNotif("Pembayaran denda Anda sudah diterima petugas. Terima kasih.", f.judul, "#denda", "ok");
    } else {
      f.lunas = Date.now();
      kirimNotif("Denda sudah dibayar di petugas. Sekarang silakan kembalikan bukunya.", f.judul, "#pinjaman", "ok");
    }
    simpan(KEY.denda, denda);

    var log = muat(KEY.log, []);
    log.unshift({ judul: f.judul, penulis: f.penulis, cover: f.cover, aksi: "denda", total: f.jumlah, waktu: Date.now(), oleh: "admin" });
    simpan(KEY.log, log.slice(0, 500));

    toast("Pembayaran denda diterima", f.judul);
    renderSemua();
  });

  /* =====================================================
      5. TRANSAKSI
     ===================================================== */
  var filterLog = "semua";
  var halLog = 1;
  var PER_HAL = 10;

  function logTersaring() {
    var log = muat(KEY.log, []);
    return filterLog === "semua" ? log : log.filter(function (h) {
      return filterLog === "beli" ? (h.aksi === "beli" || h.aksi === "denda") : h.aksi === filterLog;
    });
  }

  function renderTransaksi() {
    var log = logTersaring();
    var list = $("#logList");
    list.innerHTML = "";
    $("#logEmpty").hidden = log.length > 0;

    var hal = Math.max(1, Math.ceil(log.length / PER_HAL));
    if (halLog > hal) halLog = hal;
    log.slice((halLog - 1) * PER_HAL, halLog * PER_HAL).forEach(function (h) { list.appendChild(itemLog(h)); });

    var pager = $("#logPager");
    pager.innerHTML = "";
    pager.hidden = hal <= 1;
    if (hal > 1) {
      for (var i = 1; i <= hal; i++) {
        var b = el("button", i === halLog ? "cur" : "", String(i));
        b.type = "button";
        b.setAttribute("data-page", i);
        pager.appendChild(b);
      }
    }
  }

  $(".seg").addEventListener("click", function (e) {
    var b = e.target.closest(".seg-b");
    if (!b) return;
    $$(".seg-b").forEach(function (x) { x.classList.toggle("cur", x === b); });
    filterLog = b.getAttribute("data-f");
    halLog = 1;
    renderTransaksi();
  });

  $("#logPager").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-page]");
    if (!b) return;
    halLog = Number(b.getAttribute("data-page"));
    renderTransaksi();
  });

  $("#btnCsv").addEventListener("click", function () {
    var log = logTersaring();
    if (!log.length) { toast("Belum ada transaksi untuk diunduh", "", "bad"); return; }
    var baris = [["Waktu", "Jenis", "Judul", "Penulis", "Jumlah", "Total (Rp)", "Metode"]];
    log.forEach(function (h) {
      baris.push([
        new Date(h.waktu).toLocaleString("id-ID"),
        (AKSI[h.aksi] || { teks: h.aksi }).teks,
        h.judul, h.penulis || "", h.jumlah || "", h.total || "", h.metode || ""
      ]);
    });
    var csv = baris.map(function (r) {
      return r.map(function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join(";");
    }).join("\r\n");
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
    a.download = "transaksi-perpustakaan.csv";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 0);
  });

  // Animasi hilang (sama dengan notifikasi): baris bergeser ke kanan satu per satu, dari paling bawah
  // lalu data dihapus. Gaya dipasang langsung dari sini supaya tidak bergantung pada file CSS.
  var sedangAnimHapus = false;
  function animasiHapus(baris, selesai) {
    var kurangGerak = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (sedangAnimHapus) return;
    if (!baris.length || kurangGerak) { selesai(); return; }
    sedangAnimHapus = true;
    var DURASI = 0.95, JEDA = 0.14, JEDA_MAKS = 1.0; // detik; makin besar = makin pelan
    var wadah = baris[0].parentNode;
    var overflowLama = wadah.style.overflow;
    wadah.style.overflow = "hidden"; // geseran ke kanan tidak memunculkan scroll samping
    baris.forEach(function (it, i) {
      var dariBawah = baris.length - 1 - i;
      it.style.pointerEvents = "none";
      it.style.transition = "transform " + DURASI + "s ease-in-out, opacity " + DURASI + "s ease-in-out";
      it.style.transitionDelay = Math.min(dariBawah * JEDA, JEDA_MAKS) + "s";
    });
    it0 = baris[0].offsetWidth; // paksa reflow agar transisi terpicu
    baris.forEach(function (it) {
      it.style.transform = "translateX(110%)";
      it.style.opacity = "0";
    });
    setTimeout(function () {
      wadah.style.overflow = overflowLama;
      sedangAnimHapus = false;
      selesai();
    }, DURASI * 1000 + Math.min((baris.length - 1) * JEDA, JEDA_MAKS) * 1000 + 40);
  }
  var it0;

  $("#btnHapusLog").addEventListener("click", function () {
    if (!muat(KEY.log, []).length) return;
    if (!confirm("Hapus semua log transaksi? Tindakan ini tidak bisa dibatalkan.")) return;
    animasiHapus($$("#logList .li"), function () {
      simpan(KEY.log, []);
      toast("Log transaksi dihapus", "", "ok");
      renderSemua();
    });
  });

  /* =====================================================
      5b. ULASAN MAHASISWA (rating + isi ulasan dari bill setelah membeli)
     ===================================================== */
  function muatUlasan() {
    var daftar = muat(KEY.ulasan, []);
    var ubah = false;
    daftar.forEach(function (u, i) {
      if (!u.uid) { u.uid = "u" + (u.waktu || 0) + "-" + i; ubah = true; } // ulasan lama belum punya id
    });
    if (ubah) simpan(KEY.ulasan, daftar);
    return daftar;
  }

  // Ulasan selalu dari mahasiswa; data lama yang tercatat atas nama "Admin" ditampilkan sebagai Mahasiswa
  function pengirimUlasan(u) {
    return u.dari && u.dari !== "Admin" ? u.dari : "Mahasiswa";
  }

  function bintangEl(n) {
    var w = el("span", "ul-rate");
    w.setAttribute("aria-label", "Rating " + n + " dari 5");
    for (var i = 1; i <= 5; i++) w.appendChild(el("span", i <= n ? "" : "off", "\u2605"));
    return w;
  }

  function renderUlasan() {
    var daftar = muatUlasan();
    var list = $("#ulList");
    list.innerHTML = "";
    $("#ulEmpty").hidden = daftar.length > 0;

    var rata = daftar.length ? daftar.reduce(function (s, u) { return s + (u.rating || 0); }, 0) / daftar.length : 0;
    var ring = $("#ulRingkas");
    ring.innerHTML = "";
    ring.appendChild(el("span", "ul-chip", daftar.length + " ulasan"));
    if (daftar.length) {
      var cr = el("span", "ul-chip ul-chip-star");
      cr.appendChild(el("span", "ul-chip-ic", "\u2605"));
      cr.appendChild(document.createTextNode(rata.toFixed(1).replace(".", ",") + " / 5"));
      cr.title = "Rata-rata rating";
      ring.appendChild(cr);
    }

    daftar.forEach(function (u) {
      var row = el("div", "li" + (u.dibaca ? "" : " ul-baru"));
      row.appendChild(infoBuku(u.cover, u.judul, pengirimUlasan(u) + " \u00b7 " + tgl(u.waktu)));

      var isi = el("div", "kom-teks");
      isi.appendChild(bintangEl(u.rating || 0));
      isi.appendChild(document.createElement("br"));
      isi.appendChild(u.teks ? document.createTextNode(u.teks) : el("span", "ul-tanpa", "Tanpa komentar"));
      row.appendChild(isi);

      row.appendChild(el("span", "pill " + (u.dibaca ? "p-muted" : "p-info"), u.dibaca ? "Dibaca" : "Baru"));

      var act = el("div", "a-act");
      if (!u.dibaca) {
        var b = el("button", "btn btn-ok", "Tandai dibaca");
        b.type = "button";
        b.setAttribute("data-ul-baca", u.uid);
        act.appendChild(b);
      }
      var h = el("button", "btn out btn-bad", "Hapus");
      h.type = "button";
      h.setAttribute("data-ul-hapus", u.uid);
      act.appendChild(h);
      row.appendChild(act);
      list.appendChild(row);
    });

    var baru = daftar.filter(function (u) { return !u.dibaca; }).length;
    var nU = $("#navUlasan");
    nU.hidden = !baru;
    nU.textContent = baru;
  }

  $("#ulList").addEventListener("click", function (e) {
    var baca = e.target.closest("button[data-ul-baca]");
    var hapus = e.target.closest("button[data-ul-hapus]");
    if (!baca && !hapus) return;
    var id = (baca || hapus).getAttribute(baca ? "data-ul-baca" : "data-ul-hapus");
    var daftar = muatUlasan();
    if (baca) {
      daftar.forEach(function (u) { if (u.uid === id) u.dibaca = true; });
      simpan(KEY.ulasan, daftar);
      renderUlasan();
      renderDashboard();
      return;
    }
    animasiHapus([hapus.closest(".li")], function () {
      var sisa = muatUlasan().filter(function (u) { return u.uid !== id; });
      simpan(KEY.ulasan, sisa);
      toast("Ulasan dihapus", "", "ok");
      renderUlasan();
      renderDashboard();
    });
  });

  $("#btnBacaUlasan").addEventListener("click", function () {
    var daftar = muatUlasan();
    if (!daftar.some(function (u) { return !u.dibaca; })) return;
    daftar.forEach(function (u) { u.dibaca = true; });
    simpan(KEY.ulasan, daftar);
    renderUlasan();
  });

  $("#btnHapusUlasan").addEventListener("click", function () {
    if (!muatUlasan().length) return;
    if (!confirm("Hapus semua ulasan? Tindakan ini tidak bisa dibatalkan.")) return;
    animasiHapus($$("#ulList .li"), function () {
      simpan(KEY.ulasan, []);
      toast("Semua ulasan dihapus", "", "ok");
      renderUlasan();
      renderDashboard();
    });
  });

  /* =====================================================
      6. PENGUMUMAN
     ===================================================== */
  // Daftar "Pengumuman terkirim" sudah dihapus dari halaman; fungsi dibiarkan kosong agar pemanggilnya tetap aman.
  function renderPengumuman() {}

  $("#annForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var teks = $("#annTeks").value.trim();
    if (!teks) return;
    var jenis = "info";
    kirimNotif(teks, "Pengumuman perpustakaan", "#katalog", jenis, true);
    var umum = muat(KEY.umum, []);
    umum.unshift({ teks: teks, jenis: jenis, waktu: Date.now() });
    simpan(KEY.umum, umum.slice(0, 30));
    $("#annTeks").value = "";
    toast("Pengumuman terkirim ke mahasiswa", teks);
    renderPengumuman();
  });

  /* =====================================================
      6b. NOTIFIKASI ADMIN (lonceng di bar atas)
     ===================================================== */
  var bell = $("#bell");
  var notifPanel = $("#notifPanel");
  var bellBadge = $(".badge", bell);
  var npList = $("#npList");
  var npEmpty = $("#npEmpty");
  var notifA = muat(KEY.notifAdmin, []); // { id, teks, judul, tujuan, jenis, waktu, baru }

  // Hapus semua notifikasi sekaligus (tombol di kepala panel)
  var npClear = $("#npClear");
  var sedangHapusSemua = false;
  if (npClear) npClear.addEventListener("click", function () {
    if (sedangHapusSemua) return;
    function selesai() {
      notifA = [];
      simpan(KEY.notifAdmin, notifA);
      sedangHapusSemua = false;
      renderNotifA();
    }
    var item = $$(".np-item", npList);
    var kurangGerak = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!item.length || kurangGerak) { selesai(); return; }
    // Semua notifikasi bergeser ke kanan satu per satu, mulai dari yang paling bawah, lalu daftar dikosongkan
    sedangHapusSemua = true;
    item.forEach(function (it, i) {
      var dariBawah = item.length - 1 - i;
      it.style.setProperty("--d", Math.min(dariBawah * 0.09, 0.6) + "s");
      it.classList.add("np-pergi");
    });
    setTimeout(selesai, 550 + Math.min((item.length - 1) * 90, 600) + 40);
  });

  function hapusNotifA(id) {
    notifA = muat(KEY.notifAdmin, []).filter(function (n) { return n.id !== id; });
    simpan(KEY.notifAdmin, notifA);
    renderNotifA();
  }

  // Geser notifikasi ke kiri/kanan (mouse atau sentuhan) untuk menghapusnya
  function pasangGeser(a, n) {
    var startX = 0, startY = 0, dx = 0;
    var aktif = false, geser = false, barusGeser = false;

    a.draggable = false;

    a.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      aktif = true;
      geser = false;
      barusGeser = false;
      dx = 0;
      startX = e.clientX;
      startY = e.clientY;
      a.style.transition = "none";
    });

    a.addEventListener("pointermove", function (e) {
      if (!aktif) return;
      dx = e.clientX - startX;
      if (!geser) {
        if (Math.abs(dx) < 6) return;
        if (Math.abs(e.clientY - startY) > Math.abs(dx)) { // scroll vertikal
          aktif = false;
          return;
        }
        geser = true;
        try { a.setPointerCapture(e.pointerId); } catch (err) {}
      }
      a.style.transform = "translateX(" + dx + "px)";
      a.style.opacity = String(Math.max(0.3, 1 - Math.abs(dx) / a.offsetWidth));
    });

    function selesai() {
      if (!aktif) return;
      aktif = false;
      if (!geser) return;
      barusGeser = true; // cegah klik ikut terpicu setelah menggeser
      a.style.transition = "transform .2s, opacity .2s";
      if (Math.abs(dx) > a.offsetWidth * 0.4) {
        a.style.transform = "translateX(" + (dx > 0 ? a.offsetWidth : -a.offsetWidth) + "px)";
        a.style.opacity = "0";
        setTimeout(function () { hapusNotifA(n.id); }, 200);
      } else {
        a.style.transform = "";
        a.style.opacity = "";
      }
    }
    a.addEventListener("pointerup", selesai);
    a.addEventListener("pointercancel", selesai);

    // setelah menggeser, jangan buka tautan / tutup panel
    a.addEventListener("click", function (e) {
      if (barusGeser) {
        e.preventDefault();
        e.stopPropagation();
        barusGeser = false;
      }
    }, true);

    // cadangan lewat keyboard: Delete / Backspace pada notifikasi yang difokus
    a.addEventListener("keydown", function (e) {
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        hapusNotifA(n.id);
      }
    });
  }

  function renderNotifA() {
    npList.innerHTML = "";
    npEmpty.hidden = notifA.length > 0;
    if (npClear) npClear.hidden = notifA.length === 0;

    var baru = 0;
    notifA.forEach(function (n) {
      if (n.baru) baru++;

      var a = el("a", "np-item" + (n.jenis ? " " + n.jenis : "") + (n.baru ? "" : " read"));
      a.href = n.tujuan;

      var info = el("span");
      info.appendChild(el("b", "", n.teks));
      info.appendChild(el("small", "", n.judul + " \u00b7 " + jam(n.waktu)));

      a.appendChild(info);
      pasangGeser(a, n);
      npList.appendChild(a);
    });

    bellBadge.hidden = baru === 0;
    bellBadge.textContent = baru > 9 ? "9+" : String(baru);
    bell.setAttribute("aria-label", baru ? "Notifikasi (" + baru + " baru)" : "Notifikasi");
  }

  /* Pop-up bergambar lonceng, hanya untuk: mahasiswa membayar denda, mengembalikan buku, membeli buku, mengirim ulasan, meminta & membatalkan pinjam buku */
  /* Pop-up mengalir masuk ke lonceng setelah waktunya habis */
  function alirKeLonceng(t, selesai) {
    var bel = document.getElementById("bell");
    var kurangi = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!bel || !t.animate || kurangi || !bel.offsetParent) { selesai(false); return; }
    var a = t.getBoundingClientRect();
    var b = bel.getBoundingClientRect();
    var dx = (b.left + b.width / 2) - (a.left + a.width / 2);
    var dy = (b.top + b.height / 2) - (a.top + a.height / 2);
    t.style.pointerEvents = "none";
    var anim = t.animate([
      { transform: "none", opacity: 1, borderRadius: "12px" },
      { transform: "translate(" + dx * 0.35 + "px," + (dy * 0.35 + 18) + "px) scale(0.7)", opacity: 0.95, offset: 0.4 },
      { transform: "translate(" + dx + "px," + dy + "px) scale(0.06)", opacity: 0.2, borderRadius: "50%" }
    ], { duration: 700, easing: "cubic-bezier(0.55, 0, 0.35, 1)", fill: "forwards" });
    anim.onfinish = function () {
      selesai(true);
      bel.classList.remove("bel-goyang");
      void bel.offsetWidth; // ulang animasi kalau beberapa pop-up masuk berurutan
      bel.classList.add("bel-goyang");
      setTimeout(function () { bel.classList.remove("bel-goyang"); }, 700);
    };
  }

  /* Pop-up bisa digeser ke kanan, kiri, atau atas untuk menutupnya */
  function bisaDigeser(t, jeda, lanjut, dihapus) {
    var awalX = 0, awalY = 0, dx = 0, dy = 0, arah = "", aktif = false, idPointer = null, waktuAwal = 0;
    t.setAttribute("draggable", "false");

    t.addEventListener("pointerdown", function (e) {
      if (e.button !== 0 || e.target.closest(".toast-x") || t.classList.contains("alir") || t.classList.contains("keluar")) return;
      aktif = true; arah = ""; dx = dy = 0;
      awalX = e.clientX; awalY = e.clientY; idPointer = e.pointerId; waktuAwal = Date.now();
      jeda();
    });

    t.addEventListener("pointermove", function (e) {
      if (!aktif || e.pointerId !== idPointer) return;
      dx = e.clientX - awalX;
      dy = e.clientY - awalY;
      if (!arah) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        arah = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
        try { t.setPointerCapture(idPointer); } catch (err) {}
        t.classList.add("digeser");
      }
      if (arah === "x") {
        t.style.transform = "translateX(" + dx + "px) rotate(" + dx / 40 + "deg)";
        t.style.opacity = String(Math.max(0.2, 1 - Math.abs(dx) / 260));
      } else {
        var y = dy < 0 ? dy : dy / 5; // ke bawah hanya sedikit mengikuti
        t.style.transform = "translateY(" + y + "px)";
        t.style.opacity = String(dy < 0 ? Math.max(0.2, 1 + dy / 120) : 1);
      }
    });

    function lepas(e) {
      if (!aktif || (e && e.pointerId !== idPointer)) return;
      aktif = false;
      if (!arah) { lanjut(); return; } // hanya ketukan biasa
      t.classList.remove("digeser");
      t.dataset.baruDigeser = "1"; // cegah klik membuka tautan setelah menggeser
      setTimeout(function () { delete t.dataset.baruDigeser; }, 50);

      var cepat = Date.now() - waktuAwal < 250;
      var hapusX = arah === "x" && (Math.abs(dx) > t.offsetWidth * 0.3 || (cepat && Math.abs(dx) > 30));
      var hapusY = arah === "y" && (dy < -40 || (cepat && dy < -15));

      if (hapusX || hapusY) {
        t.classList.add("keluar", "lempar");
        t.style.transform = hapusX
          ? "translateX(" + (dx > 0 ? 1 : -1) * (window.innerWidth) + "px) rotate(" + (dx > 0 ? 12 : -12) + "deg)"
          : "translateY(" + (-t.getBoundingClientRect().bottom - 20) + "px)";
        t.style.opacity = "0";
        setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 260);
        if (dihapus) dihapus(); // digeser keluar: notifikasinya ikut hilang dari kotak lonceng
      } else {
        t.style.transform = "";
        t.style.opacity = "";
        lanjut();
      }
    }
    t.addEventListener("pointerup", lepas);
    t.addEventListener("pointercancel", lepas);

    t.addEventListener("click", function (e) {
      if (t.dataset.baruDigeser) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
    t.addEventListener("dragstart", function (e) { e.preventDefault(); });
  }

  function tampilToastLonceng(n) {
    var wadah = document.getElementById("toasts");
    if (!wadah) return;
    var t = el("a", "toast ok");
    t.href = n.tujuan;
    t.setAttribute("role", "status");

    var ic = el("span", "toast-ic");
    ic.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>';

    var tx = el("span", "toast-tx");
    tx.appendChild(el("b", "", n.teks));
    tx.appendChild(el("small", "", n.judul));

    var x = el("button", "toast-x", "\u00d7");
    x.type = "button";
    x.setAttribute("aria-label", "Tutup notifikasi");

    t.appendChild(ic);
    t.appendChild(tx);
    t.appendChild(x);
    wadah.insertBefore(t, wadah.firstChild);
    while (wadah.children.length > 3) wadah.removeChild(wadah.lastChild);

    var timer;
    function tutup() {
      clearTimeout(timer);
      if (!t.parentNode || t.classList.contains("keluar")) return;
      t.classList.add("keluar");
      setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 260);
    }
    function habis() {
      if (!t.parentNode || t.classList.contains("keluar") || t.classList.contains("alir")) return;
      t.classList.add("alir");
      alirKeLonceng(t, function (berhasil) {
        if (!berhasil) { t.classList.remove("alir"); tutup(); return; }
        if (t.parentNode) t.parentNode.removeChild(t);
      });
    }
    t.addEventListener("mouseenter", function () { clearTimeout(timer); });
    t.addEventListener("mouseleave", function () { timer = setTimeout(habis, 3000); });
    bisaDigeser(t, function () { clearTimeout(timer); }, function () { clearTimeout(timer); timer = setTimeout(habis, 3000); }, function () { hapusNotifA(n.id); });
    x.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); tutup(); hapusNotifA(n.id); });
    t.addEventListener("click", tutup);
    timer = setTimeout(habis, 3000);
  }

  // jenis: "info" (biru) | "ok" (hijau) | "bad" (merah)
  function tambahNotifAdmin(teks, judul, tujuan, jenis, popup) {
    teks = akhiriTitik(teks);
    notifA = muat(KEY.notifAdmin, []);
    var n = {
      id: Date.now() + "-" + Math.floor(Math.random() * 100000),
      teks: teks,
      judul: judul,
      tujuan: tujuan,
      jenis: jenis || "info",
      waktu: Date.now(),
      baru: notifPanel.hidden // kalau panel sedang terbuka, langsung dianggap dibaca
    };
    notifA.unshift(n);
    notifA = notifA.slice(0, 30); // simpan maksimal 30 notifikasi
    simpan(KEY.notifAdmin, notifA);
    renderNotifA();
    if (popup) tampilToastLonceng(n); // hanya notifikasi tertentu yang memunculkan pop-up
  }

  function setPanelNotif(open) {
    notifPanel.hidden = !open;
    bell.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) {
      // notifikasi dianggap sudah dibaca (tanda baru hilang saat panel dibuka)
      notifA = muat(KEY.notifAdmin, []);
      notifA.forEach(function (n) { n.baru = false; });
      simpan(KEY.notifAdmin, notifA);
      bellBadge.hidden = true;
      bell.setAttribute("aria-label", "Notifikasi");
    } else {
      renderNotifA();
    }
  }

  renderNotifA();

  bell.addEventListener("click", function (e) {
    e.stopPropagation();
    setPanelNotif(notifPanel.hidden);
  });

  // klik di luar panel / pilih notifikasi / tekan Esc = tutup
  document.addEventListener("click", function (e) {
    if (!notifPanel.hidden && (!notifPanel.contains(e.target) || e.target.closest(".np-item")))
      setPanelNotif(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !notifPanel.hidden) {
      setPanelNotif(false);
      bell.focus();
    }
  });

  // Notifikasi diubah dari tab admin lain
  window.addEventListener("storage", function (e) {
    if (e.key === KEY.notifAdmin) {
      notifA = muat(KEY.notifAdmin, []);
      renderNotifA();
    }
  });

  /* ---------- Deteksi kejadian baru dari halaman mahasiswa ---------- */
  function maksWaktu(log) {
    return log.reduce(function (m, h) { return Math.max(m, h.waktu || 0); }, 0);
  }

  function cekKejadianBaru() {
    var minta = muat(KEY.minta, {});
    var ulas = muatUlasan();
    var log = muat(KEY.log, []);

    var idMinta = Object.keys(minta);
    var idUlas = ulas.map(function (u) { return u.uid; });
    var waktuLog = maksWaktu(log);

    var lihat = muat(KEY.terlihat, null);
    if (!lihat) {
      // pertama kali dibuka: catat kondisi sekarang, tanpa notifikasi
      simpan(KEY.terlihat, { minta: idMinta, ulasan: idUlas, log: waktuLog });
      return;
    }

    var baru = []; // [teks, judul, tujuan, jenis]

    idMinta.forEach(function (id) {
      if (lihat.minta.indexOf(id) === -1)
        baru.push(["Permintaan pinjam buku", minta[id].judul, "#permintaan", "info", true]);
    });

    if (lihat.ulasan) {
      ulas.slice().reverse().forEach(function (u) {
        if (lihat.ulasan.indexOf(u.uid) === -1)
          baru.push(["Ulasan baru dari " + pengirimUlasan(u) + ": \u2605 " + u.rating + "/5.", u.judul, "#ulasan", "info", true]);
      });
    }

    // Transaksi mahasiswa di log (yang dicatat admin sendiri tidak diberitahukan)
    var beli = {}, urutBeli = [];
    log.filter(function (h) { return h.waktu > lihat.log && h.oleh !== "admin"; })
      .reverse()
      .forEach(function (h) {
        if (h.aksi === "beli") {
          if (!beli[h.waktu]) {
            beli[h.waktu] = { n: 0, total: 0, entri: 0, judul: h.judul };
            urutBeli.push(h.waktu);
          }
          beli[h.waktu].n += h.jumlah || 1;
          beli[h.waktu].total += h.total || 0;
          beli[h.waktu].entri++;
        } else if (h.aksi === "denda") {
          baru.push(["Mahasiswa sudah membayar denda: " + rupiah(h.total) + ".", h.judul, "#kelola-denda", "ok", true]);
        } else if (h.aksi === "kembali") {
          baru.push(["Buku sudah dikembalikan mahasiswa.", h.judul, "#transaksi", "ok", true]);
        } else if (h.aksi === "tarik") {
          baru.push(["Mahasiswa membatalkan permintaan pinjam buku", h.judul, "#permintaan", "info", true]);
        }
      });
    urutBeli.forEach(function (w) {
      var b = beli[w];
      baru.push([
        "Mahasiswa membeli " + b.n + " buku (" + rupiah(b.total) + ").",
        b.judul + (b.entri > 1 ? " dan " + (b.entri - 1) + " lainnya" : ""),
        "#transaksi",
        "ok",
        true
      ]);
    });

    simpan(KEY.terlihat, {
      minta: idMinta,
      ulasan: idUlas,
      log: Math.max(lihat.log || 0, waktuLog)
    });

    baru.slice(-10).forEach(function (n) { tambahNotifAdmin(n[0], n[1], n[2], n[3], n[4]); });
  }

  /* =====================================================
      CHAT DENGAN MAHASISWA + TELEPON & VIDEO CALL
     ===================================================== */
  var SAYA = "admin";
  var LAWAN = "anggota";
  var NAMA_LAWAN = "Mahasiswa";
  var CHAT_KEY = "perpus-chat";                          // [{ id, dari, teks, waktu } | { id, dari, jenis: "panggilan", media, hasil, durasi, waktu }]
  var CHAT_BACA_SAYA = "perpus-chat-baca-" + SAYA;       // waktu pesan lawan terakhir yang sudah saya baca
  var CHAT_BACA_LAWAN = "perpus-chat-baca-" + LAWAN;     // idem, untuk lawan bicara (dipakai centang biru)
  var CHAT_TERIMA_SAYA = "perpus-chat-terima-" + SAYA;   // waktu pesan lawan terakhir yang sudah sampai ke halaman saya
  var CHAT_TERIMA_LAWAN = "perpus-chat-terima-" + LAWAN; // idem, untuk lawan bicara (dipakai centang dua)
  var HADIR_SAYA = "perpus-hadir-" + SAYA;
  var HADIR_LAWAN = "perpus-hadir-" + LAWAN;
  var SINYAL_KEY = "perpus-call-sinyal";                 // sinyal panggilan (WebRTC) antar halaman
  var CHAT_MAKS = 300;
  var DERING_DETIK = 30;
  var chatLog = $("#chatLog");
  var chatForm = $("#chatForm");
  var chatIn = $("#chatIn");
  var navChat = $("#navChat");

  function chatNotif(teks, judul, jenis) {
    tambahNotifAdmin(teks, judul, "#chat", jenis, true);
  }

  var BLOKIR_LOG = "perpus-chat-blokir-log-" + SAYA; // [{ mulai, selesai }]: periode saya memblokir lawan bicara
  // Seluruh pesan apa adanya (dipakai untuk baca-ubah-simpan supaya tidak ada pesan yang hilang)
  function chatMentah() {
    var d = muat(CHAT_KEY, []);
    return Array.isArray(d) ? d : [];
  }
  // Pesan yang saya lihat: pesan lawan yang dikirim saat saya memblokirnya tidak pernah sampai ke saya
  var HAPUS_KEY = "perpus-chat-hapus-" + SAYA; // waktu saya menghapus percakapan: hanya menyembunyikan di halaman saya
  function chatSemua() {
    var d = chatMentah();
    var sampai = angka(HAPUS_KEY);
    var log = muat(BLOKIR_LOG, []);
    var adaLog = Array.isArray(log) && log.length > 0;
    if (!sampai && !adaLog) return d;
    return d.filter(function (c) {
      if (c.waktu <= sampai) return false; // sudah saya hapus dari percakapan saya
      if (!adaLog || c.dari !== LAWAN) return true;
      return !log.some(function (p) { return c.waktu >= p.mulai && (!p.selesai || c.waktu <= p.selesai); });
    });
  }
  function chatMaksWaktu(dari) {
    return chatSemua().reduce(function (m, c) { return c.dari === dari ? Math.max(m, c.waktu || 0) : m; }, 0);
  }
  function angka(key) { return Number(muat(key, 0)) || 0; }
  function chatTerbuka() {
    return location.hash === "#chat" && document.visibilityState === "visible";
  }
  function chatTandaiBaca() {
    var maks = chatMaksWaktu(LAWAN);
    if (maks > angka(CHAT_BACA_SAYA)) simpan(CHAT_BACA_SAYA, maks);
  }
  // Pesan lawan sudah sampai ke halaman ini => lawan melihat centang dua
  function chatCatatTerima() {
    var maks = chatMaksWaktu(LAWAN);
    if (maks > angka(CHAT_TERIMA_SAYA)) simpan(CHAT_TERIMA_SAYA, maks);
  }
  function chatBelumDibaca() {
    var t = angka(CHAT_BACA_SAYA);
    return chatSemua().filter(function (c) { return c.dari === LAWAN && c.waktu > t; }).length;
  }
  function chatHari(ms) {
    return new Date(ms).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  }
  function chatJam(ms) {
    return new Date(ms).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
  }
  function durasiTeks(d) {
    d = Math.max(0, Math.round(d || 0));
    var m = Math.floor(d / 60), s = d % 60;
    return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }
  function ringkas(t) { return t.length > 60 ? t.slice(0, 57) + "..." : t; }

  // Status pesan milik saya: "tunggu" (jam) -> "terima" (centang dua) -> "baca" (centang dua biru)
  // Apakah pesan saya (waktu ms) dikirim saat lawan bicara sedang memblokir saya? Pesan seperti itu tidak pernah sampai.
  function dikirimSaatDiblokir(waktu) {
    var log = muat("perpus-chat-blokir-log-" + LAWAN, []);
    if (!Array.isArray(log)) return false;
    return log.some(function (p) { return waktu >= p.mulai && (!p.selesai || waktu <= p.selesai); });
  }

  function chatStatus(c) {
    if (dikirimSaatDiblokir(c.waktu)) return "kirim"; // tetap centang satu, walau blokir sudah dibuka
    if (angka(CHAT_BACA_LAWAN) >= c.waktu) return "baca";
    if (angka(CHAT_TERIMA_LAWAN) >= c.waktu) return "terima";
    // Belum sampai ke lawan: jam hanya bila tidak ada koneksi internet, selain itu centang satu
    return navigator.onLine === false ? "tunggu" : "kirim";
  }
  var IKON_JAM = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 4.6V8l2.3 1.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var IKON_CENTANG = '<svg viewBox="0 0 18 11" aria-hidden="true"><path d="M1 6l3.4 3.4L11 1.8M7 8.6l.8.8L14.6 1.8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var LABEL_STATUS = { tunggu: "Belum terkirim (tidak ada koneksi internet)", kirim: "Terkirim", terima: "Diterima", baca: "Dibaca" };
  var IKON_CENTANG1 = '<svg viewBox="0 0 18 11" aria-hidden="true"><path d="M5 6l3.4 3.4L15 1.8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var IKON_TELP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>';
  var IKON_VIDEO = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="12" height="12" rx="2"/><path d="M15 10l6-3v10l-6-3z"/></svg>';

  function teksPanggilan(c) {
    var jenis = c.media === "video" ? "video" : "suara";
    var keluar = c.dari === SAYA;
    if (c.hasil === "selesai") return "Panggilan " + jenis + (keluar ? " keluar" : " masuk") + " \u00b7 " + durasiTeks(c.durasi);
    if (c.hasil === "ditolak") return keluar ? "Panggilan " + jenis + " ditolak" : "Anda menolak panggilan " + jenis;
    if (c.hasil === "sibuk") return "Panggilan " + jenis + " tidak tersambung (sibuk)";
    if (c.hasil === "gagal") return "Panggilan " + jenis + " gagal tersambung";
    return keluar ? "Panggilan " + jenis + " tidak dijawab" : "Panggilan " + jenis + " tak terjawab";
  }

  function renderChat(keBawah) {
    if (chatTerbuka()) chatTandaiBaca();
    chatCatatTerima();
    var data = chatSemua();
    var dekat = chatLog.scrollHeight - chatLog.scrollTop - chatLog.clientHeight < 80;
    chatLog.innerHTML = "";
    if (!data.length) {
      chatLog.appendChild(el("div", "chat-empty", "Belum ada pesan dari mahasiswa."));
    }
    var hariLalu = "";
    var sembunyi = daftarSaya(SEMBUNYI_KEY), bintang = daftarSaya(BINTANG_KEY);
    var pinId = (muat(PIN_KEY, null) || {}).id;
    var peta = {};
    data.forEach(function (c) { peta[c.id] = c; });
    data.forEach(function (c) {
      var hari = chatHari(c.waktu);
      if (hari !== hariLalu) {
        chatLog.appendChild(el("div", "chat-day", hari));
        hariLalu = hari;
      }
      if (c.jenis === "panggilan") {
        var buruk = c.dari !== SAYA && c.hasil !== "selesai";
        var p = el("div", "chat-call" + (buruk ? " bad" : ""));
        p.innerHTML = c.media === "video" ? IKON_VIDEO : IKON_TELP;
        p.appendChild(el("span", "", teksPanggilan(c)));
        p.appendChild(el("small", "", chatJam(c.waktu)));
        chatLog.appendChild(p);
        return;
      }
      if (sembunyi.indexOf(c.id) !== -1) return; // dihapus untuk saya saja
      var saya = c.dari === SAYA;
      var row = el("div", "chat-row" + (saya ? " me" : ""));
      var b = el("div", "chat-msg" + (saya ? " me" : "") + (c.dihapus ? " del" : ""));
      b.setAttribute("data-id", c.id);
      if (c.dihapus) {
        b.appendChild(el("div", "chat-t chat-del", saya ? "Anda menghapus pesan ini" : "Pesan ini telah dihapus"));
      } else {
        if (c.balas) {
          var asal = peta[c.balas.id];
          var q = el("button", "chat-q");
          q.type = "button";
          q.setAttribute("data-ke", c.balas.id);
          q.appendChild(el("b", "", c.balas.dari === SAYA ? "Anda" : NAMA_LAWAN));
          q.appendChild(el("span", "", asal && asal.dihapus ? "Pesan telah dihapus" : c.balas.teks));
          b.appendChild(q);
        }
        var lamp = (c.foto || c.fotoHilang) ? buatFoto(c) : ((c.video || c.videoHilang) ? buatVideo(c) : ((c.berkas || c.berkasHilang) ? buatBerkas(c) : null));
        if (lamp) {
          b.appendChild(lamp);
          if (c.caption) b.appendChild(el("div", "chat-t", c.caption));
        } else {
          b.appendChild(c.durasi ? buatPemutar(c) : el("div", "chat-t", c.teks));
        }
      }
      var w = el("span", "chat-w");
      if (!c.dihapus && bintang.indexOf(c.id) !== -1) {
        var bi = el("span", "chat-ic chat-bintang");
        bi.innerHTML = IKON_BINTANG;
        bi.setAttribute("title", "Berbintang");
        w.appendChild(bi);
      }
      if (!c.dihapus && pinId === c.id) {
        var pi = el("span", "chat-ic");
        pi.innerHTML = IKON_PIN;
        pi.setAttribute("title", "Disematkan");
        w.appendChild(pi);
      }
      w.appendChild(el("span", "chat-j", chatJam(c.waktu)));
      if (saya && !c.dihapus) {
        var st = chatStatus(c);
        var ik = el("span", "chat-st st-" + st);
        ik.innerHTML = st === "tunggu" ? IKON_JAM : (st === "kirim" ? IKON_CENTANG1 : IKON_CENTANG);
        ik.setAttribute("title", LABEL_STATUS[st]);
        ik.setAttribute("aria-label", LABEL_STATUS[st]);
        w.appendChild(ik);
      }
      b.appendChild(w);
      row.appendChild(b);
      if (!c.dihapus) {
        var o = el("button", "msg-opt");
        o.type = "button";
        o.innerHTML = IKON_CHEV;
        o.setAttribute("data-id", c.id);
        o.setAttribute("aria-label", "Opsi pesan");
        o.setAttribute("aria-haspopup", "menu");
        o.setAttribute("title", "Opsi pesan");
        b.classList.add("ada-opt");
        b.appendChild(o); // di dalam gelembung, tengah sisi
      }
      chatLog.appendChild(row);
    });
    if (keBawah || dekat) chatLog.scrollTop = chatLog.scrollHeight;
    var n = chatBelumDibaca();
    navChat.hidden = !n;
    navChat.textContent = n;
    chatSesudahRender();
  }

  chatForm.addEventListener("submit", function (e) {
    e.preventDefault();
    if (sayaMemblokir()) return;
    if (suaraRec.aktif) { selesaiRekam(true); return; }
    if (fotoTunda) { kirimFoto(); return; }
    var teks = chatIn.value.trim();
    if (!teks) return;
    var d = chatMentah(); // baca ulang supaya pesan lawan yang baru masuk tidak tertimpa
    var pesan = { id: Date.now() + "-" + Math.floor(Math.random() * 100000), dari: SAYA, teks: teks.slice(0, 500), waktu: Date.now() };
    if (balasKe) pesan.balas = { id: balasKe.id, dari: balasKe.dari, teks: balasKe.teks.slice(0, 120) };
    d.push(pesan);
    batalBalas();
    simpan(CHAT_KEY, d.slice(-CHAT_MAKS));
    chatIn.value = "";
    chatIn.style.height = "";
    segarTombol();
    renderChat(true);
    chatIn.focus();
  });

  // Enter = kirim, Shift + Enter = baris baru
  chatIn.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      if (chatForm.requestSubmit) chatForm.requestSubmit();
      else chatForm.dispatchEvent(new Event("submit", { cancelable: true }));
    }
  });
  chatIn.addEventListener("input", function () {
    chatIn.style.height = "auto";
    chatIn.style.height = Math.min(chatIn.scrollHeight, 120) + "px";
  });

  /* ---------- Pesan suara (voice note) ---------- */
  var chatMic = $("#chatMic");
  var chatRec = $("#chatRec");
  var chatRecT = $("#chatRecT");
  var SUARA_MAKS_DETIK = 60;
  var suaraRec = { aktif: false };
  var audioSuara = {}; // id pesan -> objek Audio (supaya pemutaran tidak putus saat obrolan digambar ulang)
  var IKON_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
  var IKON_JEDA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>';

  // Tombol kanan: ada teks => Kirim, kosong => Mikrofon
  function segarTombol() {
    chatForm.classList.toggle("ada-teks", !!chatIn.value.trim() || !!fotoTunda);
  }
  chatIn.addEventListener("input", segarTombol);

  function fmtDurasi(s) {
    s = Math.max(0, Math.round(s));
    return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2);
  }

  function mulaiRekam() {
    if (suaraRec.aktif || sayaMemblokir()) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
      chatNotif("Perekaman suara tidak didukung di browser ini.", "Pesan suara", "bad");
      return;
    }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      var tipe = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"].filter(function (t) {
        return MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t);
      })[0];
      var opsi = { audioBitsPerSecond: 24000 };
      if (tipe) opsi.mimeType = tipe;
      var mr;
      try {
        mr = new MediaRecorder(stream, opsi);
      } catch (err) {
        stream.getTracks().forEach(function (t) { t.stop(); });
        chatNotif("Perekaman suara tidak didukung di browser ini.", "Pesan suara", "bad");
        return;
      }
      var rec = { aktif: true, mr: mr, stream: stream, chunks: [], mulai: Date.now(), timer: null, kirim: false };
      suaraRec = rec;
      mr.addEventListener("dataavailable", function (e) {
        if (e.data && e.data.size) rec.chunks.push(e.data);
      });
      mr.addEventListener("stop", function () {
        rec.stream.getTracks().forEach(function (t) { t.stop(); });
        var dur = (Date.now() - rec.mulai) / 1000;
        if (rec.kirim && dur >= 1 && rec.chunks.length) {
          kirimSuara(new Blob(rec.chunks, { type: mr.mimeType || tipe || "audio/webm" }), dur);
        }
      });
      mr.start();
      chatRecT.textContent = "0:00";
      chatRec.hidden = false;
      chatForm.classList.add("merekam");
      rec.timer = setInterval(function () {
        var d = (Date.now() - rec.mulai) / 1000;
        chatRecT.textContent = fmtDurasi(d);
        if (d >= SUARA_MAKS_DETIK) selesaiRekam(true);
      }, 250);
    }).catch(function () {
      chatNotif("Izin mikrofon ditolak atau mikrofon tidak ditemukan.", "Pesan suara", "bad");
    });
  }

  function selesaiRekam(kirim) {
    var rec = suaraRec;
    if (!rec.aktif) return;
    rec.aktif = false;
    rec.kirim = !!kirim;
    clearInterval(rec.timer);
    chatForm.classList.remove("merekam");
    chatRec.hidden = true;
    try {
      rec.mr.stop();
    } catch (err) {
      rec.stream.getTracks().forEach(function (t) { t.stop(); });
    }
  }

  // Simpan pesan; jika penyimpanan penuh, suara pesan paling lama dibuang dulu
  function simpanChatAman(d) {
    d = d.slice(-CHAT_MAKS);
    for (var i = 0; i < 100; i++) {
      try {
        localStorage.setItem(CHAT_KEY, JSON.stringify(d));
        return true;
      } catch (err) {
        var k = -1;
        for (var j = 0; j < d.length - 1; j++) {
          if (d[j].suara || d[j].foto || d[j].video || d[j].berkas) { k = j; break; }
        }
        if (k < 0) return false;
        if (d[k].foto) d[k].fotoHilang = true;
        if (d[k].video) d[k].videoHilang = true;
        if (d[k].berkas) d[k].berkasHilang = true;
        delete d[k].suara;
        delete d[k].foto;
        delete d[k].video;
        delete d[k].berkas;
      }
    }
    return false;
  }

  function kirimSuara(blob, dur) {
    var fr = new FileReader();
    fr.onload = function () {
      if (sayaMemblokir()) return;
      var d = chatMentah(); // baca ulang supaya pesan lawan yang baru masuk tidak tertimpa
      var detik = Math.round(dur);
      var pesan = {
        id: Date.now() + "-" + Math.floor(Math.random() * 100000),
        dari: SAYA,
        teks: "Pesan suara (" + fmtDurasi(detik) + ")",
        suara: fr.result,
        durasi: detik,
        waktu: Date.now()
      };
      if (balasKe) pesan.balas = { id: balasKe.id, dari: balasKe.dari, teks: balasKe.teks.slice(0, 120) };
      d.push(pesan);
      batalBalas();
      if (!simpanChatAman(d)) {
        chatNotif("Pesan suara gagal terkirim: penyimpanan browser penuh.", "Pesan suara", "bad");
        return;
      }
      renderChat(true);
    };
    fr.readAsDataURL(blob);
  }

  chatMic.addEventListener("click", mulaiRekam);
  $("#chatRecBatal").addEventListener("click", function () { selesaiRekam(false); });
  window.addEventListener("pagehide", function () { selesaiRekam(false); });
  window.addEventListener("hashchange", function () { if (location.hash !== "#chat") selesaiRekam(false); });

  // Gelembung pemutar pesan suara
  function tampilPemutar(w) {
    var id = w.getAttribute("data-vn");
    var total = Number(w.getAttribute("data-durasi")) || 0;
    var a = audioSuara[id];
    var main = !!a && !a.paused;
    $(".vn-play", w).innerHTML = main ? IKON_JEDA : IKON_PLAY;
    $(".vn-play", w).setAttribute("aria-label", main ? "Jeda pesan suara" : "Putar pesan suara");
    $(".vn-bar i", w).style.width = a && total ? Math.min(100, a.currentTime / total * 100) + "%" : "0%";
    $(".vn-t", w).textContent = fmtDurasi(a && (main || a.currentTime > 0) ? a.currentTime : total);
  }
  function segarPemutar(id) {
    $$('.vn[data-vn="' + id + '"]', chatLog).forEach(tampilPemutar);
  }
  function putarSuara(c) {
    var a = audioSuara[c.id];
    if (!a) {
      a = new Audio(c.suara);
      audioSuara[c.id] = a;
      ["timeupdate", "play", "pause"].forEach(function (nama) {
        a.addEventListener(nama, function () { segarPemutar(c.id); });
      });
      a.addEventListener("ended", function () { a.currentTime = 0; segarPemutar(c.id); });
    }
    if (a.paused) {
      Object.keys(audioSuara).forEach(function (k) {
        if (k !== c.id && !audioSuara[k].paused) audioSuara[k].pause();
      });
      a.play().catch(function () {});
    } else {
      a.pause();
    }
  }
  function buatPemutar(c) {
    var w = el("div", "vn");
    w.setAttribute("data-vn", c.id);
    w.setAttribute("data-durasi", c.durasi || 0);
    if (!c.suara) {
      w.appendChild(el("span", "vn-hilang", "Pesan suara tidak tersedia lagi (" + fmtDurasi(c.durasi || 0) + ")"));
      return w;
    }
    var btn = el("button", "vn-play");
    btn.type = "button";
    btn.addEventListener("click", function () { putarSuara(c); });
    var bar = el("div", "vn-bar");
    bar.appendChild(el("i"));
    w.appendChild(btn);
    w.appendChild(bar);
    w.appendChild(el("span", "vn-t"));
    tampilPemutar(w);
    return w;
  }

  /* ---------- Emoji, lampiran (dokumen / foto / video) & kamera ---------- */
  var chatFile = $("#chatFile");
  var chatPrev = $("#chatPrev");
  var attachMenu = $("#attachMenu");
  var fotoTunda = null; // lampiran yang sudah dipilih dan menunggu dikirim: { jenis: "foto" | "video" | "dokumen", ... }
  var jenisPilih = "foto";
  var BATAS_BYTE = { video: 1.5 * 1024 * 1024, dokumen: 1024 * 1024 }; // dibatasi karena disimpan di penyimpanan browser
  var ACCEPT = {
    foto: "image/*",
    video: "video/*",
    dokumen: ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip,.rar,application/pdf,text/plain"
  };
  var EMOJI = {
    "\uD83D\uDE00": "\uD83D\uDE00 \uD83D\uDE03 \uD83D\uDE04 \uD83D\uDE01 \uD83D\uDE06 \uD83D\uDE05 \uD83D\uDE02 \uD83E\uDD23 \uD83D\uDE0A \uD83D\uDE07 \uD83D\uDE42 \uD83D\uDE09 \uD83D\uDE0D \uD83E\uDD70 \uD83D\uDE18 \uD83D\uDE0B \uD83D\uDE1B \uD83D\uDE1C \uD83E\uDD2A \uD83E\uDD17 \uD83E\uDD14 \uD83D\uDE10 \uD83D\uDE34 \uD83D\uDE0E \uD83E\uDD13 \uD83D\uDE22 \uD83D\uDE2D \uD83D\uDE24 \uD83D\uDE21 \uD83D\uDE31 \uD83D\uDE33 \uD83E\uDD7A".split(" "),
    "\uD83D\uDC4D": "\uD83D\uDC4D \uD83D\uDC4E \uD83D\uDC4C \u270C\uFE0F \uD83E\uDD1E \uD83D\uDC4F \uD83D\uDE4C \uD83D\uDE4F \uD83D\uDCAA \uD83D\uDC4B \uD83E\uDD1D \u270B \uD83D\uDC46 \uD83D\uDC47 \uD83D\uDC48 \uD83D\uDC49".split(" "),
    "\u2764\uFE0F": "\u2764\uFE0F \uD83E\uDDE1 \uD83D\uDC9B \uD83D\uDC9A \uD83D\uDC99 \uD83D\uDC9C \uD83D\uDDA4 \uD83E\uDD0D \uD83D\uDC94 \uD83D\uDC95 \uD83D\uDC96 \uD83D\uDC97 \uD83D\uDCAF \u2728 \uD83D\uDD25 \u2B50 \uD83C\uDF89".split(" "),
    "\uD83D\uDCDA": "\uD83D\uDCDA \uD83D\uDCD6 \uD83D\uDCD5 \uD83D\uDCD7 \uD83D\uDCD8 \uD83D\uDCD9 \uD83D\uDCDD \u270F\uFE0F \uD83D\uDCCC \uD83D\uDCA1 \u23F0 \uD83D\uDCC5 \uD83C\uDF93 \uD83C\uDFEB \uD83D\uDCBB \uD83D\uDCF1 \u2615 \uD83C\uDF40".split(" ")
  };
  var emoPanel = el("div", "emo");
  emoPanel.id = "emoPanel";
  emoPanel.hidden = true;
  var emoTab = el("div", "emo-tab");
  var emoGrid = el("div", "emo-grid");
  emoPanel.appendChild(emoTab);
  emoPanel.appendChild(emoGrid);
  chatForm.appendChild(emoPanel);

  function isiEmoji(kat) {
    emoGrid.innerHTML = "";
    EMOJI[kat].forEach(function (e) {
      var b = el("button", "emo-b", e);
      b.type = "button";
      b.setAttribute("aria-label", "Emoji " + e);
      b.addEventListener("click", function () { sisipEmoji(e); });
      emoGrid.appendChild(b);
    });
    $$(".emo-t", emoTab).forEach(function (t) { t.classList.toggle("cur", t.textContent === kat); });
  }
  Object.keys(EMOJI).forEach(function (kat) {
    var t = el("button", "emo-t", kat);
    t.type = "button";
    t.addEventListener("click", function () { isiEmoji(kat); });
    emoTab.appendChild(t);
  });
  isiEmoji(Object.keys(EMOJI)[0]);

  function sisipEmoji(e) {
    var a = chatIn.selectionStart, b = chatIn.selectionEnd;
    if (typeof a !== "number") { a = b = chatIn.value.length; }
    var baru = chatIn.value.slice(0, a) + e + chatIn.value.slice(b);
    if (baru.length > 500) return;
    chatIn.value = baru;
    chatIn.focus();
    chatIn.setSelectionRange(a + e.length, a + e.length);
    chatIn.dispatchEvent(new Event("input"));
  }
  function tutupEmoji() {
    emoPanel.hidden = true;
    $("#chatEmoji").setAttribute("aria-expanded", "false");
  }
  function tutupMenu() {
    attachMenu.hidden = true;
    $("#chatFoto").setAttribute("aria-expanded", "false");
  }
  $("#chatEmoji").addEventListener("click", function () {
    tutupMenu();
    emoPanel.hidden = !emoPanel.hidden;
    this.setAttribute("aria-expanded", emoPanel.hidden ? "false" : "true");
  });
  $("#chatFoto").addEventListener("click", function () {
    if (sayaMemblokir()) return;
    tutupEmoji();
    attachMenu.hidden = !attachMenu.hidden;
    this.setAttribute("aria-expanded", attachMenu.hidden ? "false" : "true");
  });
  document.addEventListener("click", function (e) {
    if (!emoPanel.hidden && !e.target.closest("#emoPanel") && !e.target.closest("#chatEmoji")) tutupEmoji();
    if (!attachMenu.hidden && !e.target.closest("#attachMenu") && !e.target.closest("#chatFoto")) tutupMenu();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (!emoPanel.hidden) tutupEmoji();
    if (!attachMenu.hidden) tutupMenu();
  });

  // Menu lampiran: Dokumen, Foto, Video
  $$("button[data-jenis]", attachMenu).forEach(function (b) {
    b.addEventListener("click", function () {
      jenisPilih = b.getAttribute("data-jenis");
      chatFile.accept = ACCEPT[jenisPilih];
      tutupMenu();
      chatFile.click();
    });
  });

  function fmtUkuran(n) {
    if (n >= 1024 * 1024) return (n / 1024 / 1024).toFixed(1).replace(".", ",") + " MB";
    return Math.max(1, Math.round(n / 1024)) + " KB";
  }

  // Gambar dikecilkan dulu supaya muat di penyimpanan browser
  function kecilkanGambar(sumber, sw, sh) {
    var maks = 1024;
    var sk = Math.min(1, maks / Math.max(sw, sh));
    var w = Math.max(1, Math.round(sw * sk));
    var h = Math.max(1, Math.round(sh * sk));
    var cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    var cx = cv.getContext("2d");
    cx.fillStyle = "#ffffff";
    cx.fillRect(0, 0, w, h);
    cx.drawImage(sumber, 0, 0, w, h);
    return { jenis: "foto", data: cv.toDataURL("image/jpeg", 0.72), w: w, h: h };
  }

  chatFile.addEventListener("change", function () {
    var f = chatFile.files && chatFile.files[0];
    chatFile.value = "";
    if (!f || sayaMemblokir()) return;
    var jenis = jenisPilih;

    if (jenis === "foto") {
      if (!/^image\//.test(f.type)) {
        chatNotif("File yang dipilih bukan gambar.", "Kirim foto", "bad");
        return;
      }
      if (f.size > 15 * 1024 * 1024) {
        chatNotif("Ukuran foto terlalu besar (maksimal 15 MB).", "Kirim foto", "bad");
        return;
      }
      var fr = new FileReader();
      fr.onload = function () {
        var img = new Image();
        img.onload = function () {
          fotoTunda = kecilkanGambar(img, img.width, img.height);
          tampilPratinjau();
        };
        img.onerror = function () {
          chatNotif("Foto tidak bisa dibuka.", "Kirim foto", "bad");
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(f);
      return;
    }

    if (jenis === "video" && !/^video\//.test(f.type)) {
      chatNotif("File yang dipilih bukan video.", "Kirim video", "bad");
      return;
    }
    if (f.size > BATAS_BYTE[jenis]) {
      chatNotif((jenis === "video" ? "Ukuran video" : "Ukuran dokumen") + " terlalu besar (maksimal " + fmtUkuran(BATAS_BYTE[jenis]) + ").", jenis === "video" ? "Kirim video" : "Kirim dokumen", "bad");
      return;
    }
    var fr2 = new FileReader();
    fr2.onload = function () {
      fotoTunda = { jenis: jenis, data: fr2.result, nama: f.name, ukuran: f.size, tipe: f.type };
      tampilPratinjau();
    };
    fr2.readAsDataURL(f);
  });

  function tampilPratinjau() {
    var x = $("#chatPrevHapus");
    Array.prototype.slice.call(chatPrev.children).forEach(function (n) { if (n !== x) n.remove(); });
    chatPrev.hidden = !fotoTunda;
    if (fotoTunda) {
      var isi;
      if (fotoTunda.jenis === "foto") {
        isi = el("img");
        isi.src = fotoTunda.data;
        isi.alt = "Pratinjau foto";
      } else if (fotoTunda.jenis === "video") {
        isi = el("video");
        isi.src = fotoTunda.data;
        isi.controls = true;
        isi.muted = true;
        isi.playsInline = true;
        isi.setAttribute("aria-label", "Pratinjau video");
      } else {
        isi = el("div", "chat-prev-doc");
        isi.innerHTML = IKON_DOK;
        var t = el("span");
        t.appendChild(el("b", "", fotoTunda.nama));
        t.appendChild(el("small", "", fmtUkuran(fotoTunda.ukuran)));
        isi.appendChild(t);
      }
      chatPrev.insertBefore(isi, x);
    }
    segarTombol();
    chatIn.focus();
  }
  $("#chatPrevHapus").addEventListener("click", function () {
    fotoTunda = null;
    tampilPratinjau();
  });

  var IKON_DOK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h6"/></svg>';

  function kirimFoto() {
    if (!fotoTunda || sayaMemblokir()) return;
    var caption = chatIn.value.trim().slice(0, 500);
    var l = fotoTunda;
    var d = chatMentah();
    var pesan = {
      id: Date.now() + "-" + Math.floor(Math.random() * 100000),
      dari: SAYA,
      teks: caption || (l.jenis === "foto" ? "Foto" : (l.jenis === "video" ? "Video" : l.nama)),
      caption: caption,
      waktu: Date.now()
    };
    if (l.jenis === "foto") {
      pesan.foto = l.data;
      pesan.fw = l.w;
      pesan.fh = l.h;
    } else if (l.jenis === "video") {
      pesan.video = l.data;
      pesan.bnama = l.nama;
      pesan.bukuran = l.ukuran;
    } else {
      pesan.berkas = l.data;
      pesan.bnama = l.nama;
      pesan.bukuran = l.ukuran;
      pesan.btipe = l.tipe;
    }
    if (balasKe) pesan.balas = { id: balasKe.id, dari: balasKe.dari, teks: balasKe.teks.slice(0, 120) };
    d.push(pesan);
    batalBalas();
    chatIn.value = "";
    chatIn.style.height = "";
    fotoTunda = null;
    tampilPratinjau();
    tutupEmoji();
    if (!simpanChatAman(d)) {
      chatNotif("Lampiran gagal terkirim: penyimpanan browser penuh.", "Kirim lampiran", "bad");
      return;
    }
    renderChat(true);
  }

  // Kamera: ambil foto langsung, hasilnya masuk ke pratinjau seperti foto biasa
  $("#chatKamera").addEventListener("click", function () {
    if (sayaMemblokir()) return;
    tutupEmoji();
    tutupMenu();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      chatNotif("Kamera tidak didukung di browser ini.", "Kamera", "bad");
      return;
    }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false }).then(function (stream) {
      var ov = el("div", "kam");
      ov.setAttribute("role", "dialog");
      ov.setAttribute("aria-label", "Kamera");
      var v = el("video");
      v.autoplay = true;
      v.muted = true;
      v.playsInline = true;
      v.srcObject = stream;
      var bar = el("div", "kam-bar");
      var batal = el("button", "kam-x", "Batal");
      batal.type = "button";
      var jepret = el("button", "kam-shot");
      jepret.type = "button";
      jepret.setAttribute("aria-label", "Ambil foto");
      bar.appendChild(batal);
      bar.appendChild(jepret);
      bar.appendChild(el("span", "kam-sp"));
      ov.appendChild(v);
      ov.appendChild(bar);
      function tutup() {
        document.removeEventListener("keydown", esc);
        stream.getTracks().forEach(function (t) { t.stop(); });
        ov.remove();
      }
      function esc(e) { if (e.key === "Escape") tutup(); }
      document.addEventListener("keydown", esc);
      batal.addEventListener("click", tutup);
      jepret.addEventListener("click", function () {
        if (!v.videoWidth) return;
        fotoTunda = kecilkanGambar(v, v.videoWidth, v.videoHeight);
        tutup();
        tampilPratinjau();
      });
      document.body.appendChild(ov);
    }).catch(function () {
      chatNotif("Izin kamera ditolak atau kamera tidak ditemukan.", "Kamera", "bad");
    });
  });

  function bukaFoto(src) {
    var lb = el("div", "foto-lb");
    lb.setAttribute("role", "dialog");
    lb.setAttribute("aria-label", "Foto");
    var im = el("img");
    im.src = src;
    im.alt = "Foto";
    lb.appendChild(im);
    function tutup() {
      document.removeEventListener("keydown", esc);
      lb.remove();
    }
    function esc(e) { if (e.key === "Escape") tutup(); }
    lb.addEventListener("click", tutup);
    document.addEventListener("keydown", esc);
    document.body.appendChild(lb);
  }

  function buatFoto(c) {
    var w = el("div", "chat-lamp chat-foto");
    if (!c.foto) {
      w.appendChild(el("span", "vn-hilang", "Foto tidak tersedia lagi"));
      return w;
    }
    var b = el("button", "chat-foto-b");
    b.type = "button";
    b.setAttribute("aria-label", "Buka foto");
    var im = el("img");
    im.src = c.foto;
    im.alt = "Foto kiriman";
    if (c.fw && c.fh) { im.width = c.fw; im.height = c.fh; }
    b.appendChild(im);
    b.addEventListener("click", function () { bukaFoto(c.foto); });
    w.appendChild(b);
    return w;
  }

  function buatVideo(c) {
    var w = el("div", "chat-lamp");
    if (!c.video) {
      w.appendChild(el("span", "vn-hilang", "Video tidak tersedia lagi"));
      return w;
    }
    var v = el("video", "chat-video");
    v.controls = true;
    v.preload = "metadata";
    v.playsInline = true;
    v.src = c.video;
    w.appendChild(v);
    return w;
  }

  function unduhBerkas(c) {
    var p = c.berkas.split(",");
    var mime = (p[0].match(/:(.*?);/) || [])[1] || "application/octet-stream";
    var bin = atob(p[1] || "");
    var u8 = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    var url = URL.createObjectURL(new Blob([u8], { type: mime }));
    var a = document.createElement("a");
    a.href = url;
    a.download = c.bnama || "dokumen";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }

  function buatBerkas(c) {
    var w = el("div", "chat-lamp");
    if (!c.berkas) {
      w.appendChild(el("span", "vn-hilang", "Dokumen tidak tersedia lagi"));
      return w;
    }
    var b = el("button", "chat-berkas");
    b.type = "button";
    b.setAttribute("aria-label", "Unduh " + (c.bnama || "dokumen"));
    b.innerHTML = IKON_DOK;
    var t = el("span");
    t.appendChild(el("b", "", c.bnama || "Dokumen"));
    t.appendChild(el("small", "", fmtUkuran(c.bukuran || 0) + " \u00b7 ketuk untuk mengunduh"));
    b.appendChild(t);
    b.addEventListener("click", function () { unduhBerkas(c); });
    w.appendChild(b);
    return w;
  }

  /* ---------- Menu titik tiga: cari, blokir, hapus ---------- */
  var BLOKIR_SAYA = "perpus-chat-blokir-" + SAYA;        // true = saya memblokir lawan
  var BLOKIR_LAWAN = "perpus-chat-blokir-" + LAWAN;      // true = lawan memblokir saya
  var PIN_KEY = "perpus-chat-pin";                       // { id, oleh, waktu } pesan tersemat (terlihat kedua pihak)
  var BINTANG_KEY = "perpus-chat-bintang-" + SAYA;       // [id] pesan berbintang milik saya
  var SEMBUNYI_KEY = "perpus-chat-sembunyi-" + SAYA;     // [id] pesan lawan yang saya hapus untuk diri sendiri
  var IKON_CHEV = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  var IKON_PIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6l-1 6 4 4H6l4-4z" fill="currentColor"/><path d="M12 13v8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  var IKON_BINTANG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" fill="currentColor"/></svg>';
  var balasKe = null;
  function daftarSaya(key) { var d = muat(key, []); return Array.isArray(d) ? d : []; }
  var btnChatMenu = $("#btnChatMenu");
  var chatMenu = $("#chatMenu");
  var chatCari = $("#chatCari");
  var chatCariIn = $("#chatCariIn");
  var cariHasil = [];
  var cariIdx = -1;

  function sayaMemblokir() { return muat(BLOKIR_SAYA, false) === true; }
  function sayaDiblokir() { return muat(BLOKIR_LAWAN, false) === true; }
  function chatTerblokir() { return sayaMemblokir() || sayaDiblokir(); }

  function gulirKe(target) {
    if (!target) return;
    var a = chatLog.getBoundingClientRect(), b = target.getBoundingClientRect();
    chatLog.scrollTop += (b.top - a.top) - (chatLog.clientHeight / 2) + (b.height / 2);
  }

  /* Dipanggil di akhir renderChat */
  function chatSesudahRender() {
    tampilKetik(); // renderChat mengosongkan log, jadi gelembung mengetik digambar ulang
    // Bar pesan tersemat
    var pin = pinSekarang();
    $("#chatPin").hidden = !pin;
    if (pin) $("#chatPinIsi").textContent = pin.teks;
    if (balasKe && !pesanAda(balasKe.id)) batalBalas();

    // Blokir
    var memblokir = sayaMemblokir(), diblokir = sayaDiblokir();
    var blok = $("#chatBlok");
    blok.hidden = !memblokir; // pihak yang diblokir tidak diberi tahu: kolom tulis tetap tampil
    chatForm.hidden = memblokir;
    $("#chatBlokBuka").hidden = !memblokir;
    $("#chatBlokTeks").textContent = memblokir ? "Anda memblokir " + NAMA_LAWAN + ". Pesan dan panggilan tidak bisa dikirim atau diterima." : "";
    $("#btnTelp").disabled = memblokir || diblokir;
    $("#btnVideo").disabled = memblokir || diblokir;
    $("#lblBlokir").textContent = memblokir ? "Buka blokir" : "Blokir " + NAMA_LAWAN;
    if (memblokir) batalBalas();

    // Pencarian tetap disorot setelah daftar pesan digambar ulang
    if (!chatCari.hidden) terapkanCari(false, false);
  }

  /* ----- Menu ----- */
  function bukaMenu(buka) {
    chatMenu.hidden = !buka;
    btnChatMenu.setAttribute("aria-expanded", buka ? "true" : "false");
    if (buka) { var b = chatMenu.querySelector("button"); if (b) b.focus(); }
  }
  btnChatMenu.addEventListener("click", function (e) {
    e.stopPropagation();
    bukaMenu(chatMenu.hidden);
  });
  document.addEventListener("click", function (e) {
    if (!chatMenu.hidden && !e.target.closest(".chat-more")) bukaMenu(false);
  });
  chatMenu.addEventListener("keydown", function (e) {
    var item = $$("button", chatMenu), i = item.indexOf(document.activeElement);
    if (e.key === "ArrowDown") { e.preventDefault(); item[(i + 1) % item.length].focus(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); item[(i - 1 + item.length) % item.length].focus(); }
    else if (e.key === "Escape") { bukaMenu(false); btnChatMenu.focus(); }
  });
  chatMenu.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-aksi]");
    if (!b) return;
    bukaMenu(false);
    var aksi = b.getAttribute("data-aksi");
    if (aksi === "cari") bukaCari();
    else if (aksi === "blokir") alihBlokir();
    else if (aksi === "hapus") hapusPercakapan();
  });

  /* ----- Cari chat ----- */
  function bukaCari() {
    chatCari.hidden = false;
    chatCariIn.focus();
    chatCariIn.select();
    terapkanCari(true, true);
  }
  function tutupCari() {
    chatCari.hidden = true;
    chatCariIn.value = "";
    terapkanCari(false, true);
  }
  // baru = kata kunci berubah (lompat ke hasil terbaru), gulir = geser tampilan ke hasil aktif
  function terapkanCari(gulir, baru) {
    var q = chatCari.hidden ? "" : chatCariIn.value.trim().toLowerCase();
    var lama = cariIdx;
    cariHasil = [];
    $$(".chat-t:not(.chat-del)", chatLog).forEach(function (t) {
      var asli = t.textContent;
      t.textContent = asli;
      if (!q) return;
      var kecil = asli.toLowerCase(), i = 0, pos, frag = document.createDocumentFragment();
      while ((pos = kecil.indexOf(q, i)) !== -1) {
        frag.appendChild(document.createTextNode(asli.slice(i, pos)));
        var m = el("mark", "chat-hl", asli.slice(pos, pos + q.length));
        frag.appendChild(m);
        cariHasil.push(m);
        i = pos + q.length;
      }
      if (i > 0) {
        frag.appendChild(document.createTextNode(asli.slice(i)));
        t.textContent = "";
        t.appendChild(frag);
      }
    });
    cariIdx = baru ? cariHasil.length - 1 : Math.min(lama, cariHasil.length - 1);
    if (cariIdx < 0 && cariHasil.length) cariIdx = cariHasil.length - 1;
    tandaiHasil(gulir);
  }
  function tandaiHasil(gulir) {
    var n = $("#chatCariN");
    cariHasil.forEach(function (m, i) { m.classList.toggle("cur", i === cariIdx); });
    if (!chatCariIn.value.trim()) n.textContent = "";
    else n.textContent = cariHasil.length ? (cariIdx + 1) + " dari " + cariHasil.length : "Tidak ditemukan";
    $("#chatCariAtas").disabled = cariIdx <= 0;
    $("#chatCariBawah").disabled = cariIdx < 0 || cariIdx >= cariHasil.length - 1;
    if (gulir && cariHasil[cariIdx]) gulirKe(cariHasil[cariIdx]);
  }
  function geserHasil(arah) {
    if (!cariHasil.length) return;
    cariIdx = Math.max(0, Math.min(cariHasil.length - 1, cariIdx + arah));
    tandaiHasil(true);
  }
  chatCariIn.addEventListener("input", function () { terapkanCari(true, true); });
  chatCariIn.addEventListener("keydown", function (e) {
    if (e.key === "Enter") { e.preventDefault(); geserHasil(e.shiftKey ? 1 : -1); }
    else if (e.key === "Escape") { e.preventDefault(); tutupCari(); btnChatMenu.focus(); }
  });
  $("#chatCariAtas").addEventListener("click", function () { geserHasil(-1); });
  $("#chatCariBawah").addEventListener("click", function () { geserHasil(1); });
  $("#chatCariTutup").addEventListener("click", tutupCari);

  /* ----- Blokir ----- */
  function alihBlokir() {
    if (sayaMemblokir()) {
      try { localStorage.removeItem(BLOKIR_SAYA); } catch (err) {}
      var lg0 = muat(BLOKIR_LOG, []);
      if (lg0.length && !lg0[lg0.length - 1].selesai) { lg0[lg0.length - 1].selesai = Date.now(); simpan(BLOKIR_LOG, lg0); }
    } else {
      if (!window.confirm("Blokir " + NAMA_LAWAN + "? " + NAMA_LAWAN + " tidak akan bisa mengirim pesan atau menelepon Anda sampai blokir dibuka.")) return;
      simpan(BLOKIR_SAYA, true);
      var lg1 = muat(BLOKIR_LOG, []);
      lg1.push({ mulai: Date.now(), selesai: null });
      simpan(BLOKIR_LOG, lg1);
      if (call) akhiri(call.mulai ? "selesai" : (call.peran === "penelepon" ? "tak-terjawab" : "ditolak"), true);
    }
    renderChat();
  }
  $("#chatBlokBuka").addEventListener("click", alihBlokir);

  /* ----- Hapus percakapan ----- */
  function hapusPercakapan() {
    if (!chatSemua().length) return;
    if (!window.confirm("Hapus seluruh percakapan dari chat Anda? Pesan tetap ada di halaman " + NAMA_LAWAN + ".")) return;
    simpan(HAPUS_KEY, Date.now()); // hanya menyembunyikan di halaman saya; pesan di halaman lawan tidak ikut terhapus
    batalBalas();
    renderChat(true);
  }

  /* ---------- Opsi per pesan: balas, salin, sematkan, bintang, hapus ---------- */
  var msgMenu = $("#msgMenu");
  var msgMenuId = null;
  var timerKabar = null;

  function pesanAda(id) {
    return chatSemua().some(function (c) { return c.id === id && !c.dihapus; });
  }
  function cariPesan(id) {
    return chatSemua().filter(function (c) { return c.id === id; })[0] || null;
  }
  function pinSekarang() {
    var p = muat(PIN_KEY, null);
    if (!p || !p.id) return null;
    var c = cariPesan(p.id);
    return c && !c.dihapus && c.jenis !== "panggilan" ? c : null;
  }
  function kabar(teks) {
    var k = $("#chatKabar");
    k.textContent = teks;
    k.hidden = false;
    clearTimeout(timerKabar);
    timerKabar = setTimeout(function () { k.hidden = true; }, 1800);
  }
  function kilau(msg) {
    if (!msg) return;
    msg.classList.remove("kilau");
    void msg.offsetWidth;
    msg.classList.add("kilau");
  }
  function lompatKe(id) {
    var m = chatLog.querySelector('.chat-msg[data-id="' + id + '"]');
    if (!m) { kabar("Pesan tidak ditemukan"); return; }
    gulirKe(m);
    kilau(m);
  }

  var IKON_MENU = {
    balas: '<path d="M10 8L4 13l6 5"/><path d="M4 13h10a6 6 0 0 1 6 6"/>',
    salin: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h9"/>',
    pin: '<path d="M9 3h6l-1 6 4 4H6l4-4z"/><path d="M12 13v8"/>',
    bintang: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    hapus: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'
  };
  function itemMenu(aksi, ikon, label, bahaya) {
    var b = el("button", bahaya ? "cm-bad" : "");
    b.type = "button";
    b.setAttribute("role", "menuitem");
    b.setAttribute("data-aksi", aksi);
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + IKON_MENU[ikon] + "</svg>";
    b.appendChild(document.createTextNode(label));
    return b;
  }

  function bukaMsgMenu(tombol) {
    var id = tombol.getAttribute("data-id");
    var c = cariPesan(id);
    if (!c || c.dihapus) return;
    msgMenuId = id;
    msgMenu.innerHTML = "";
    if (!sayaMemblokir()) msgMenu.appendChild(itemMenu("balas", "balas", "Balas"));
    msgMenu.appendChild(itemMenu("salin", "salin", "Salin"));
    var dipin = (muat(PIN_KEY, null) || {}).id === id;
    msgMenu.appendChild(itemMenu("pin", "pin", dipin ? "Lepas sematan" : "Sematkan"));
    var berbintang = daftarSaya(BINTANG_KEY).indexOf(id) !== -1;
    msgMenu.appendChild(itemMenu("bintang", "bintang", berbintang ? "Hapus bintang" : "Beri bintang"));
    msgMenu.appendChild(itemMenu("hapus", "hapus", "Hapus", true));
    msgMenu.hidden = false;

    // Posisi: pesan biru (kanan) => menu membuka ke kiri; pesan putih (kiri) => ke kanan
    var r = tombol.getBoundingClientRect();
    var lebar = msgMenu.offsetWidth, tinggi = msgMenu.offsetHeight;
    var kiri = c.dari === SAYA ? r.right - lebar : r.left;
    kiri = Math.max(8, Math.min(kiri, window.innerWidth - lebar - 8));
    var atas = r.bottom + 6;
    if (atas + tinggi > window.innerHeight - 8) atas = Math.max(8, r.top - tinggi - 6);
    msgMenu.style.left = kiri + "px";
    msgMenu.style.top = atas + "px";
    $$(".msg-opt.aktif", chatLog).forEach(function (x) { x.classList.remove("aktif"); });
    tombol.classList.add("aktif");
    tombol.setAttribute("aria-expanded", "true");
    msgMenu.querySelector("button").focus();
  }
  function tutupMsgMenu() {
    if (msgMenu.hidden) return;
    msgMenu.hidden = true;
    $$(".msg-opt.aktif", chatLog).forEach(function (x) {
      x.classList.remove("aktif");
      x.setAttribute("aria-expanded", "false");
    });
    msgMenuId = null;
  }

  chatLog.addEventListener("click", function (e) {
    var o = e.target.closest(".msg-opt");
    if (o) {
      e.stopPropagation();
      if (!msgMenu.hidden && msgMenuId === o.getAttribute("data-id")) tutupMsgMenu();
      else bukaMsgMenu(o);
      return;
    }
    var q = e.target.closest(".chat-q");
    if (q) lompatKe(q.getAttribute("data-ke"));
  });
  chatLog.addEventListener("scroll", tutupMsgMenu);
  window.addEventListener("resize", tutupMsgMenu);
  document.addEventListener("click", function (e) {
    if (!msgMenu.hidden && !e.target.closest("#msgMenu")) tutupMsgMenu();
  });
  msgMenu.addEventListener("keydown", function (e) {
    var item = $$("button", msgMenu), i = item.indexOf(document.activeElement);
    if (e.key === "ArrowDown") { e.preventDefault(); item[(i + 1) % item.length].focus(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); item[(i - 1 + item.length) % item.length].focus(); }
    else if (e.key === "Escape") {
      var t = chatLog.querySelector(".msg-opt.aktif");
      tutupMsgMenu();
      if (t) t.focus();
    }
  });
  msgMenu.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-aksi]");
    if (!b || !msgMenuId) return;
    var id = msgMenuId, aksi = b.getAttribute("data-aksi");
    tutupMsgMenu();
    var c = cariPesan(id);
    if (!c || c.dihapus) return;
    if (aksi === "balas") mulaiBalas(c);
    else if (aksi === "salin") salinPesan(c.teks);
    else if (aksi === "pin") alihPin(c);
    else if (aksi === "bintang") alihBintang(c);
    else if (aksi === "hapus") hapusPesan(c);
  });

  /* Balas */
  function mulaiBalas(c) {
    balasKe = c;
    $("#chatBalasNama").textContent = c.dari === SAYA ? "Anda" : NAMA_LAWAN;
    $("#chatBalasTeks").textContent = c.teks;
    $("#chatBalas").hidden = false;
    chatIn.focus();
  }
  function batalBalas() {
    balasKe = null;
    var bar = $("#chatBalas");
    if (bar) bar.hidden = true;
  }
  $("#chatBalasTutup").addEventListener("click", function () { batalBalas(); chatIn.focus(); });
  chatIn.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && balasKe) { e.preventDefault(); batalBalas(); }
  });

  /* Salin */
  function salinPesan(teks) {
    function cadangan() {
      var t = el("textarea");
      t.value = teks;
      t.setAttribute("readonly", "");
      t.style.position = "fixed";
      t.style.opacity = "0";
      document.body.appendChild(t);
      t.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (err) {}
      document.body.removeChild(t);
      kabar(ok ? "Pesan disalin" : "Gagal menyalin pesan");
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(teks).then(function () { kabar("Pesan disalin"); }, cadangan);
    } else {
      cadangan();
    }
  }

  /* Sematkan */
  function alihPin(c) {
    if ((muat(PIN_KEY, null) || {}).id === c.id) {
      try { localStorage.removeItem(PIN_KEY); } catch (err) {}
      kabar("Sematan dilepas");
    } else {
      simpan(PIN_KEY, { id: c.id, oleh: SAYA, waktu: Date.now() });
      kabar("Pesan disematkan");
    }
    renderChat();
  }
  $("#chatPinTeks").addEventListener("click", function () {
    var pin = pinSekarang();
    if (pin) lompatKe(pin.id);
  });
  $("#chatPinLepas").addEventListener("click", function () {
    try { localStorage.removeItem(PIN_KEY); } catch (err) {}
    renderChat();
  });

  /* Beri bintang */
  function alihBintang(c) {
    var d = daftarSaya(BINTANG_KEY);
    var i = d.indexOf(c.id);
    if (i === -1) { d.push(c.id); kabar("Pesan diberi bintang"); }
    else { d.splice(i, 1); kabar("Bintang dihapus"); }
    simpan(BINTANG_KEY, d.slice(-CHAT_MAKS));
    renderChat();
  }

  /* Hapus pesan */
  function hapusPesan(c) {
    if (c.dari === SAYA) {
      if (!window.confirm("Hapus pesan ini untuk semua orang? " + NAMA_LAWAN + " akan melihat \u201cPesan ini telah dihapus\u201d.")) return;
      var d = chatMentah();
      d.forEach(function (x) {
        if (x.id === c.id) { x.dihapus = true; x.teks = ""; delete x.balas; delete x.suara; delete x.durasi; delete x.foto; delete x.fotoHilang; delete x.video; delete x.videoHilang; delete x.berkas; delete x.berkasHilang; delete x.caption; }
      });
      simpan(CHAT_KEY, d);
    } else {
      if (!window.confirm("Hapus pesan ini dari chat Anda? Pesan tetap ada di halaman " + NAMA_LAWAN + ".")) return;
      var s = daftarSaya(SEMBUNYI_KEY);
      if (s.indexOf(c.id) === -1) s.push(c.id);
      simpan(SEMBUNYI_KEY, s.slice(-CHAT_MAKS));
    }
    if ((muat(PIN_KEY, null) || {}).id === c.id) {
      try { localStorage.removeItem(PIN_KEY); } catch (err) {}
    }
    if (balasKe && balasKe.id === c.id) batalBalas();
    kabar("Pesan dihapus");
    renderChat();
  }

  // Blokir dari tab lain
  window.addEventListener("storage", function (e) {
    if ([BLOKIR_SAYA, BLOKIR_LAWAN, PIN_KEY, BINTANG_KEY, SEMBUNYI_KEY].indexOf(e.key) !== -1) renderChat();
  });

  // Pesan baru dari lawan bicara => notifikasi di lonceng (kecuali chat sedang dibuka)
  var chatWaktuLawan = chatMaksWaktu(LAWAN);
  function cekChatBaru() {
    var semua = chatSemua().filter(function (c) { return c.dari === LAWAN && c.waktu > chatWaktuLawan; });
    if (!semua.length) return;
    chatWaktuLawan = semua[semua.length - 1].waktu;
    var teksBaru = semua.filter(function (c) { return c.jenis !== "panggilan"; });
    if (teksBaru.length && !chatTerbuka()) chatNotif("Pesan baru dari " + NAMA_LAWAN + ".", ringkas(teksBaru[teksBaru.length - 1].teks), "info");
  }

  /* ---------- Status online lawan bicara ---------- */
  function hadirDetak() { simpan(HADIR_SAYA, Date.now()); }
  function lawanOnline() { return Date.now() - angka(HADIR_LAWAN) < 30000; } // longgar: tab latar belakang sering diperlambat browser
  // Terakhir dilihat: waktu terakhir lawan bicara aktif (tetap tersimpan setelah offline)
  var LIHAT_SAYA = "perpus-terakhir-" + SAYA;
  var LIHAT_LAWAN = "perpus-terakhir-" + LAWAN;
  function teksTerakhirDilihat(ms) {
    var d = new Date(ms), n = new Date();
    var h0 = new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime();
    var jam = chatJam(ms);
    if (ms >= h0) return "Terakhir dilihat hari ini pukul " + jam;
    if (ms >= h0 - 86400000) return "Terakhir dilihat kemarin pukul " + jam;
    return "Terakhir dilihat " + d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) + " pukul " + jam;
  }
  // Setelah lawan bicara menutup browser, status tetap "Online" selama TUNDA_OFFLINE sebelum berganti ke "Terakhir dilihat"
  var TUNDA_OFFLINE = 2000;
  var tampakOnline = false, tundaOffline = null;
  function tampilHadir() {
    var s = $("#chatStatus");
    if (!s) return;
    // Ada blokir (saya memblokir atau diblokir): status online, terakhir dilihat, dan titik hijau disembunyikan
    if (sayaDiblokir() || sayaMemblokir()) {
      clearTimeout(tundaOffline);
      tundaOffline = null;
      tampakOnline = false;
      s.textContent = "";
      s.className = "";
      var av0 = document.querySelector(".chat-head .chat-av");
      if (av0) av0.classList.remove("hadir");
      return;
    }
    var nyata = lawanOnline();
    if (nyata) {
      clearTimeout(tundaOffline);
      tundaOffline = null;
      tampakOnline = true;
    } else if (tampakOnline && !tundaOffline) {
      tundaOffline = setTimeout(function () { tampakOnline = false; tundaOffline = null; tampilHadir(); }, TUNDA_OFFLINE);
    }
    var on = nyata || tampakOnline;
    // Cadangan: bila belum ada catatan, pakai waktu pesan terakhir dari lawan bicara
    var lihat = Math.max(angka(LIHAT_LAWAN), angka(HADIR_LAWAN), chatMaksWaktu(LAWAN));
    s.textContent = on ? "Online" : (lihat ? teksTerakhirDilihat(lihat) : "Offline");
    s.className = on ? "on" : "";
    var av = document.querySelector(".chat-head .chat-av");
    if (av) av.classList.toggle("hadir", on); // titik hijau di foto profil saat lawan bicara online
  }
  var sudahKeluar = false;
  function detakLengkap() { if (sudahKeluar) return; hadirDetak(); simpan(LIHAT_SAYA, Date.now()); }
  detakLengkap();
  setInterval(detakLengkap, 4000);
  // Timer di tab latar belakang diperlambat browser; Web Worker tidak ikut diperlambat,
  // jadi detak tetap jalan walau tab sedang tidak dilihat.
  try {
    var wkr = new Worker(URL.createObjectURL(new Blob(["setInterval(function(){postMessage(1)},4000)"], { type: "text/javascript" })));
    wkr.onmessage = detakLengkap;
  } catch (err) {}
  setInterval(tampilHadir, 3000);
  // Jam muncul/hilang seketika saat koneksi internet putus/pulih
  window.addEventListener("online", function () { renderChat(); });
  window.addEventListener("offline", function () { renderChat(); });
  tampilHadir();
  // Perbarui seketika saat tab dibuka kembali atau saat lawan bicara mengirim detak
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") { detakLengkap(); tampilHadir(); } });
  window.addEventListener("focus", function () { detakLengkap(); tampilHadir(); });
  window.addEventListener("storage", function (e) {
    if (e.key === HADIR_LAWAN || e.key === LIHAT_LAWAN) tampilHadir();
  });
  function tandaiKeluar() { sudahKeluar = true; simpan(LIHAT_SAYA, Date.now()); simpan(HADIR_SAYA, 0); }
  window.addEventListener("beforeunload", tandaiKeluar);
  window.addEventListener("pagehide", tandaiKeluar);
  window.addEventListener("pageshow", function () { sudahKeluar = false; detakLengkap(); tampilHadir(); }); // kembali dari cache browser

  /* ---------- Indikator "sedang mengetik" ---------- */
  var KETIK_SAYA = "perpus-ketik-" + SAYA;     // waktu terakhir saya mengetik (0 = tidak mengetik)
  var KETIK_LAWAN = "perpus-ketik-" + LAWAN;   // idem, untuk lawan bicara
  var KETIK_BATAS = 5000;  // dianggap berhenti mengetik bila tak ada ketukan selama ini (ms)
  var KETIK_JEDA = 2000;   // sinyal "mengetik" dikirim paling sering sekali per jeda ini (ms)
  var ketikTerakhir = 0;

  function lawanMengetik() {
    var t = angka(KETIK_LAWAN);
    // Pesan lawan yang masuk setelah ketukan terakhir berarti ia sudah mengirim
    return lawanOnline() && t > 0 && Date.now() - t < KETIK_BATAS && chatMaksWaktu(LAWAN) < t;
  }

  function kirimKetik(aktif) {
    if (!aktif) {
      if (ketikTerakhir) { ketikTerakhir = 0; simpan(KETIK_SAYA, 0); }
      return;
    }
    var n = Date.now();
    if (n - ketikTerakhir < KETIK_JEDA) return;
    ketikTerakhir = n;
    simpan(KETIK_SAYA, n);
  }

  // Gelembung tiga titik di akhir percakapan + teks di bawah nama lawan bicara
  function tampilKetik() {
    var ada = lawanMengetik();
    var b = document.getElementById("chatKetik");
    if (ada && !b) {
      var dekat = chatLog.scrollHeight - chatLog.scrollTop - chatLog.clientHeight < 80;
      b = el("div", "chat-row chat-ketik");
      b.id = "chatKetik";
      b.setAttribute("role", "status");
      b.setAttribute("aria-label", NAMA_LAWAN + " sedang mengetik");
      b.innerHTML = '<div class="chat-msg ketik-b" aria-hidden="true"><i></i><i></i><i></i></div>';
      chatLog.appendChild(b);
      if (dekat) chatLog.scrollTop = chatLog.scrollHeight;
    } else if (!ada && b) {
      b.parentNode.removeChild(b);
    }
    tampilHadir();
  }

  chatIn.addEventListener("input", function () {
    kirimKetik(!!chatIn.value.trim() && !chatTerblokir());
  });
  chatIn.addEventListener("blur", function () { kirimKetik(false); });
  // Fase capture: sinyal dihapus lebih dulu dari pengiriman pesan, jadi gelembung tidak sempat berkedip
  chatForm.addEventListener("submit", function () { kirimKetik(false); }, true);
  window.addEventListener("beforeunload", function () { kirimKetik(false); });
  window.addEventListener("pagehide", function () { kirimKetik(false); });
  window.addEventListener("storage", function (e) {
    if (e.key === KETIK_LAWAN) tampilKetik();
  });
  setInterval(tampilKetik, 1000); // gelembung hilang sendiri bila lawan berhenti mengetik

  /* =====================================================
      TELEPON & VIDEO CALL (WebRTC, sinyal lewat penyimpanan browser)
     ===================================================== */
  var call = null; // { id, media, peran, status, local, remote, pc, ice, mulai, ... }
  var sinyalDilihat = {};
  var rantaiSinyal = Promise.resolve();
  var dering = null;

  function hentikanStream(s) {
    if (s) s.getTracks().forEach(function (t) { try { t.stop(); } catch (err) {} });
  }

  function kirimSinyal(idCall, tipe, data) {
    var now = Date.now();
    var d = muat(SINYAL_KEY, []);
    if (!Array.isArray(d)) d = [];
    d = d.filter(function (s) { return now - s.waktu < 90000; });
    d.push({ id: now + "-" + Math.floor(Math.random() * 1000000), dari: SAYA, call: idCall, tipe: tipe, data: data || null, waktu: now });
    simpan(SINYAL_KEY, d);
  }

  function deringMulai() {
    deringBerhenti();
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      var ctx = new AC();
      var bip = function () {
        [0, 0.45].forEach(function (t) {
          var o = ctx.createOscillator();
          var g = ctx.createGain();
          o.frequency.value = 480;
          g.gain.value = 0.08;
          o.connect(g);
          g.connect(ctx.destination);
          o.start(ctx.currentTime + t);
          o.stop(ctx.currentTime + t + 0.3);
        });
      };
      bip();
      dering = { ctx: ctx, timer: setInterval(bip, 2000) };
    } catch (err) {}
  }
  function deringBerhenti() {
    if (!dering) return;
    clearInterval(dering.timer);
    try { dering.ctx.close(); } catch (err) {}
    dering = null;
  }

  function tampilCall() {
    var box = $("#callBox");
    if (!call) {
      box.hidden = true;
      box.classList.remove("vid-on");
      return;
    }
    var st = call.status;
    var masuk = st === "berdering";
    box.hidden = false;
    $("#callNama").textContent = NAMA_LAWAN;
    $("#callAv").textContent = NAMA_LAWAN.charAt(0).toUpperCase();
    $("#callStatus").textContent =
      st === "memanggil" ? "Memanggil\u2026" :
      masuk ? (call.media === "video" ? "Panggilan video masuk" : "Panggilan suara masuk") :
      st === "menghubung" ? "Menghubungkan\u2026" :
      durasiTeks((Date.now() - call.mulai) / 1000);
    $("#callNote").textContent = call.catatan || "";
    $("#callAccept").hidden = !masuk;
    $("#callReject").hidden = !masuk;
    $("#callEnd").hidden = masuk;
    $("#callMute").hidden = masuk;
    $("#callCam").hidden = masuk || call.media !== "video" || !(call.local && call.local.getVideoTracks().length);
    $("#callLocal").hidden = masuk || call.media !== "video" || !(call.local && call.local.getVideoTracks().length);
    var adaVideoLawan = call.remote && call.remote.getVideoTracks().length > 0;
    box.classList.toggle("vid-on", call.media === "video" && st === "tersambung" && !!adaVideoLawan);
  }

  // Izin mikrofon/kamera; kalau gagal, panggilan tetap jalan tanpa media sendiri
  async function ambilMedia(c) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      c.catatan = "Browser tidak bisa mengakses mikrofon/kamera (gunakan https atau localhost).";
      return null;
    }
    try {
      return await navigator.mediaDevices.getUserMedia({ audio: true, video: c.media === "video" });
    } catch (e1) {
      if (c.media === "video") {
        try {
          var s = await navigator.mediaDevices.getUserMedia({ audio: true });
          c.catatan = "Kamera tidak tersedia, panggilan dilanjutkan tanpa video Anda.";
          return s;
        } catch (e2) {}
      }
      c.catatan = "Mikrofon/kamera tidak bisa diakses, tetapi Anda masih bisa mendengar lawan bicara.";
      return null;
    }
  }
  function pasangLocal() {
    var v = $("#callLocal");
    if (call && call.local && call.local.getVideoTracks().length) v.srcObject = new MediaStream(call.local.getVideoTracks());
    else v.srcObject = null;
  }

  function buatPC(c) {
    var pc = new RTCPeerConnection({ iceServers: [] });
    c.pc = pc;
    c.remote = new MediaStream();
    var rv = $("#callRemote");
    rv.srcObject = c.remote;
    var adaA = false, adaV = false;
    if (c.local) {
      c.local.getTracks().forEach(function (t) {
        pc.addTrack(t, c.local);
        if (t.kind === "audio") adaA = true; else adaV = true;
      });
    }
    if (!adaA) pc.addTransceiver("audio", { direction: "recvonly" });
    if (c.media === "video" && !adaV) pc.addTransceiver("video", { direction: "recvonly" });
    pc.ontrack = function (e) {
      c.remote.addTrack(e.track);
      var p = rv.play();
      if (p && p.catch) p.catch(function () {});
      tampilCall();
    };
    pc.onicecandidate = function (e) {
      if (e.candidate) kirimSinyal(c.id, "ice", e.candidate.toJSON());
    };
    pc.onconnectionstatechange = function () {
      var st = pc.connectionState;
      if (st === "connected" && call === c && !c.mulai) {
        c.status = "tersambung";
        c.mulai = Date.now();
        c.timerHitung = setInterval(tampilCall, 1000);
        tampilCall();
      } else if (st === "failed" && call === c) {
        akhiri(c.mulai ? "selesai" : "gagal", true);
      } else if (st === "disconnected") {
        setTimeout(function () {
          if (call === c && pc.connectionState === "disconnected") akhiri(c.mulai ? "selesai" : "gagal", true);
        }, 5000);
      }
    };
  }

  async function kosongkanIce(c) {
    var daftar = c.ice;
    c.ice = [];
    for (var i = 0; i < daftar.length; i++) {
      try { await c.pc.addIceCandidate(daftar[i]); } catch (err) {}
    }
  }

  // Penelepon menulis riwayat panggilan di chat
  function catatPanggilan(media, hasil, durasi) {
    var d = chatMentah();
    d.push({ id: Date.now() + "-" + Math.floor(Math.random() * 100000), dari: SAYA, jenis: "panggilan", media: media, hasil: hasil, durasi: durasi, waktu: Date.now() });
    simpan(CHAT_KEY, d.slice(-CHAT_MAKS));
    renderChat(true);
  }

  function akhiri(hasil, kirimAkhir) {
    var c = call;
    if (!c) return;
    call = null;
    clearTimeout(c.timerDering);
    clearInterval(c.timerHitung);
    deringBerhenti();
    var durasi = c.mulai ? Math.round((Date.now() - c.mulai) / 1000) : 0;
    if (kirimAkhir) kirimSinyal(c.id, hasil === "ditolak" && c.peran === "penerima" ? "reject" : "end", null);
    try { if (c.pc) c.pc.close(); } catch (err) {}
    hentikanStream(c.local);
    $("#callRemote").srcObject = null;
    $("#callLocal").srcObject = null;
    $("#callMute").classList.remove("off");
    $("#callCam").classList.remove("off");
    tampilCall();
    if (c.peran === "penelepon") catatPanggilan(c.media, hasil, durasi);
  }

  async function mulaiPanggil(media) {
    if (call || chatTerblokir()) return;
    var c = {
      id: Date.now() + "-" + Math.floor(Math.random() * 100000),
      media: media, peran: "penelepon", status: "memanggil",
      local: null, remote: null, pc: null, ice: [], catatan: "", mulai: 0
    };
    call = c;
    tampilCall();
    c.local = await ambilMedia(c);
    if (call !== c) { hentikanStream(c.local); return; } // dibatalkan saat menunggu izin
    pasangLocal();
    tampilCall();
    kirimSinyal(c.id, "ring", { media: media });
    c.timerDering = setTimeout(function () {
      if (call === c && c.status === "memanggil") akhiri("tak-terjawab", true);
    }, DERING_DETIK * 1000);
  }

  function masukPanggil(s) {
    if (call || chatTerblokir()) {
      kirimSinyal(s.call, "sibuk", null);
      return;
    }
    var c = {
      id: s.call, media: s.data && s.data.media === "video" ? "video" : "audio",
      peran: "penerima", status: "berdering",
      local: null, remote: null, pc: null, ice: [], catatan: "", mulai: 0
    };
    call = c;
    tampilCall();
    deringMulai();
    c.timerDering = setTimeout(function () {
      if (call === c && c.status === "berdering") {
        akhiri("tak-terjawab", false);
        chatNotif("Panggilan " + (c.media === "video" ? "video" : "suara") + " tak terjawab.", NAMA_LAWAN, "bad");
      }
    }, (DERING_DETIK + 2) * 1000);
  }

  async function terimaPanggil() {
    var c = call;
    if (!c || c.status !== "berdering") return;
    clearTimeout(c.timerDering);
    deringBerhenti();
    c.status = "menghubung";
    tampilCall();
    c.local = await ambilMedia(c);
    if (call !== c) { hentikanStream(c.local); return; }
    pasangLocal();
    buatPC(c);
    kirimSinyal(c.id, "accept", null);
    tampilCall();
  }

  async function olahSinyal(s) {
    if (s.tipe === "ring") {
      masukPanggil(s);
      return;
    }
    var c = call;
    if (!c || c.id !== s.call) return;
    if (s.tipe === "accept" && c.peran === "penelepon" && c.status === "memanggil") {
      clearTimeout(c.timerDering);
      c.status = "menghubung";
      tampilCall();
      buatPC(c);
      var offer = await c.pc.createOffer();
      await c.pc.setLocalDescription(offer);
      kirimSinyal(c.id, "offer", { type: offer.type, sdp: offer.sdp });
    } else if (s.tipe === "offer" && c.peran === "penerima" && c.pc) {
      await c.pc.setRemoteDescription(new RTCSessionDescription(s.data));
      await kosongkanIce(c);
      var jawab = await c.pc.createAnswer();
      await c.pc.setLocalDescription(jawab);
      kirimSinyal(c.id, "answer", { type: jawab.type, sdp: jawab.sdp });
    } else if (s.tipe === "answer" && c.peran === "penelepon" && c.pc) {
      await c.pc.setRemoteDescription(new RTCSessionDescription(s.data));
      await kosongkanIce(c);
    } else if (s.tipe === "ice") {
      if (c.pc && c.pc.remoteDescription) {
        try { await c.pc.addIceCandidate(s.data); } catch (err) {}
      } else {
        c.ice.push(s.data);
      }
    } else if (s.tipe === "reject") {
      akhiri("ditolak", false);
    } else if (s.tipe === "sibuk") {
      akhiri("sibuk", false);
    } else if (s.tipe === "end") {
      if (c.peran === "penerima") {
        var belumDijawab = c.status === "berdering";
        var media = c.media;
        akhiri("selesai", false);
        if (belumDijawab) chatNotif("Panggilan " + (media === "video" ? "video" : "suara") + " tak terjawab.", NAMA_LAWAN, "bad");
      } else {
        akhiri(c.mulai ? "selesai" : "gagal", false);
      }
    }
  }

  function bacaSinyalBaru() {
    var d = muat(SINYAL_KEY, []);
    if (!Array.isArray(d)) return;
    d.forEach(function (s) {
      if (sinyalDilihat[s.id]) return;
      sinyalDilihat[s.id] = true;
      if (s.dari === SAYA) {
        // panggilan sudah dijawab/ditolak di tab lain milik saya => hentikan dering di tab ini
        if ((s.tipe === "accept" || s.tipe === "reject") && call && call.id === s.call && call.status === "berdering") {
          var c0 = call;
          call = null;
          clearTimeout(c0.timerDering);
          deringBerhenti();
          tampilCall();
        }
        return;
      }
      rantaiSinyal = rantaiSinyal.then(function () { return olahSinyal(s); }).catch(function (err) {
        if (window.console) console.error(err);
      });
    });
  }
  window.addEventListener("storage", function (e) {
    if (e.key === SINYAL_KEY) bacaSinyalBaru();
  });

  // Saat halaman dibuka: tandai sinyal lama, tapi panggilan masuk yang masih berdering tetap dimunculkan
  (function () {
    var d = muat(SINYAL_KEY, []);
    if (!Array.isArray(d)) return;
    var now = Date.now();
    d.forEach(function (s) { sinyalDilihat[s.id] = true; });
    d.forEach(function (s) {
      if (s.dari !== LAWAN || s.tipe !== "ring" || now - s.waktu >= DERING_DETIK * 1000) return;
      var selesai = d.some(function (x) {
        return x.call === s.call && (x.tipe === "end" || x.tipe === "reject" || x.tipe === "accept" || x.tipe === "sibuk");
      });
      if (!selesai) masukPanggil(s);
    });
  })();

  $("#btnTelp").addEventListener("click", function () { mulaiPanggil("audio"); });
  $("#btnVideo").addEventListener("click", function () { mulaiPanggil("video"); });
  $("#callAccept").addEventListener("click", terimaPanggil);
  $("#callReject").addEventListener("click", function () { akhiri("ditolak", true); });
  $("#callEnd").addEventListener("click", function () {
    if (!call) return;
    akhiri(call.mulai ? "selesai" : (call.peran === "penelepon" ? "tak-terjawab" : "gagal"), true);
  });
  function alihTrack(jenis, tombol) {
    if (!call || !call.local) return;
    var trek = jenis === "audio" ? call.local.getAudioTracks() : call.local.getVideoTracks();
    if (!trek.length) return;
    var aktif = !trek[0].enabled;
    trek.forEach(function (t) { t.enabled = aktif; });
    tombol.classList.toggle("off", !aktif);
  }
  $("#callMute").addEventListener("click", function () { alihTrack("audio", this); });
  $("#callCam").addEventListener("click", function () { alihTrack("video", this); });
  window.addEventListener("beforeunload", function () {
    if (call) akhiri(call.mulai ? "selesai" : (call.peran === "penelepon" ? "tak-terjawab" : "gagal"), true);
  });

  window.addEventListener("hashchange", function () { if (location.hash === "#chat") renderChat(true); });
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") renderChat(); });
  renderChat(true);

  /* =====================================================
      7. SINKRON DENGAN HALAMAN MAHASISWA
     ===================================================== */
  function cekDenda() {
    // Kalau halaman mahasiswa tidak terbuka, admin tetap mencatat keterlambatan
    var pinjaman = muat(KEY.pinjam, {});
    var denda = muat(KEY.denda, []);
    var now = Date.now();
    var berubah = false;

    // Denda belum dibayar: tiap kelipatan BATAS_BAYAR_DETIK setelah jatuh tempo => bunga lagi (berulang)
    denda.forEach(function (f) {
      if (f.lunas || f.dibayar) return; // sudah dibayar mahasiswa: bunga berhenti
      var sudah = f.bunga === true ? 1 : (f.bunga || 0); // data lama: true = 1x bunga
      var seharusnya = Math.floor((now - f.tempo) / (BATAS_BAYAR_DETIK * 1000));
      while (sudah < seharusnya) {
        var bunga = Math.round(f.jumlah * BUNGA_PERSEN / 100);
        f.jumlah += bunga;
        sudah++;
        kirimNotif("Denda belum dibayar " + BATAS_BAYAR_DETIK + " detik lagi, ditambah bunga " + BUNGA_PERSEN + "% (" + rupiah(bunga) + "). Total denda: " + rupiah(f.jumlah) + ".", f.judul, "#denda", "bad", true, "lonceng");
        berubah = true;
      }
      f.bunga = sudah;
    });

    Object.keys(pinjaman).forEach(function (id) {
      var p = pinjaman[id];
      var tempo = p.pinjam + LAMA_PINJAM_DETIK * 1000;
      var ada = denda.some(function (f) { return f.id === id && !f.kembali; });
      if (now > tempo && !ada) {
        denda.push({ id: id, judul: p.judul, penulis: p.penulis, cover: p.cover, pinjam: p.pinjam, tempo: tempo, jumlah: NOMINAL_DENDA, kembali: null, lunas: null });
        kirimNotif("Maaf, Anda kena denda karena belum mengembalikan buku.", p.judul, "#denda", "bad", true, "lonceng");
        berubah = true;
      }
    });
    if (berubah) simpan(KEY.denda, denda);
  }

  function renderSemua() {
    renderDashboard();
    renderPermintaan();
    renderKoleksi();
    renderDiskon();
    renderKelolaPinjaman();
    renderPeminjaman();
    renderDenda();
    renderTransaksi();
    renderUlasan();
    renderPengumuman();
    renderChat();
  }

  // Gambar ulang hanya jika data di penyimpanan berubah (mis. dari tab mahasiswa)
  var jejak = "";
  function jejakData() {
    return [KEY.pinjam, KEY.denda, KEY.log, KEY.harga, KEY.diskon, KEY.stok, KEY.stokPinjam, KEY.umum, KEY.minta, KEY.ulasan, CHAT_KEY, CHAT_BACA_SAYA, CHAT_BACA_LAWAN, CHAT_TERIMA_SAYA, CHAT_TERIMA_LAWAN].map(baca).join("|");
  }
  function sinkron() {
    cekDenda();
    cekKejadianBaru();
    cekChatBaru();
    var j = jejakData();
    if (j !== jejak) {
      jejak = j;
      renderSemua();
    }
    hitungMundur();
  }
  sinkron();
  setInterval(sinkron, 1000);

  /* =====================================================
      8. TAMPILAN: sidebar, tema, menu akun, keluar
     ===================================================== */
  var app = $(".app");
  var burger = $("#burger");
  var mobile = window.matchMedia("(max-width: 860px)");
  function setSidebar(open) {
    if (mobile.matches) {
      // HP/tablet: sidebar disembunyikan penuh
      app.classList.remove("mini");
      app.classList.toggle("collapsed", !open);
    } else {
      // Layar besar: sidebar mengecil jadi ikon saja
      app.classList.remove("collapsed");
      app.classList.toggle("mini", !open);
    }
    burger.setAttribute("aria-expanded", open ? "true" : "false");
  }
  function sidebarTerbuka() {
    return mobile.matches ? app.classList.contains("collapsed") === false : app.classList.contains("mini") === false;
  }
  // Label menu untuk tooltip saat sidebar hanya menampilkan ikon
  document.querySelectorAll("aside nav a, aside .logout").forEach(function (a) {
    var teks = "";
    a.childNodes.forEach(function (n) { if (n.nodeType === 3) teks += n.textContent; });
    a.setAttribute("data-label", teks.replace(/\s+/g, " ").trim());
  });
  setSidebar(!mobile.matches);
  mobile.addEventListener("change", function () { setSidebar(!mobile.matches); });
  burger.addEventListener("click", function () { setSidebar(!sidebarTerbuka()); });
  document.addEventListener("click", function (e) {
    if (mobile.matches && !app.classList.contains("collapsed") && !e.target.closest("aside") && !e.target.closest("#burger")) setSidebar(false);
    if (mobile.matches && e.target.closest("aside nav a")) setSidebar(false);
  });

  // Hash tidak dikenal => Dashboard
  function cekHash() {
    var id = location.hash.slice(1);
    if (!id || !document.getElementById(id) || !document.getElementById(id).classList.contains("view")) {
      location.replace("#dashboard");
    }
  }
  cekHash();
  window.addEventListener("hashchange", function () { cekHash(); window.scrollTo(0, 0); });

  // Dropdown "Kelola Buku": buka otomatis saat salah satu submenunya aktif
  (function () {
    var grup = document.getElementById("navKelola");
    var tombol = document.getElementById("navKelolaBtn");
    if (!grup || !tombol) return;
    var SUB = ["#koleksi", "#kelola-pinjaman"];
    function atur(buka) {
      grup.classList.toggle("tutup", !buka);
      tombol.setAttribute("aria-expanded", buka ? "true" : "false");
    }
    function sinkron() {
      var di = SUB.indexOf(location.hash) !== -1;
      grup.classList.toggle("aktif", di);
      if (di) atur(true);
    }
    tombol.addEventListener("click", function () { atur(grup.classList.contains("tutup")); });
    window.addEventListener("hashchange", sinkron);
    sinkron();
  })();

  var root = document.documentElement;
  var themeBtn = $("#themeToggle");
  function terapkanTema(t) {
    root.setAttribute("data-theme", t);
    var l = t === "dark" ? "Ganti ke mode terang" : "Ganti ke mode gelap";
    themeBtn.setAttribute("aria-label", l);
    themeBtn.title = l;
  }
  terapkanTema(root.getAttribute("data-theme") || "light");
  themeBtn.addEventListener("click", function () {
    var t = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    terapkanTema(t);
    try { localStorage.setItem(KEY.tema, t); } catch (err) {}
  });

  var acctBtn = $("#acctBtn");
  var acctPanel = $("#acctPanel");
  function setAcct(open) {
    acctPanel.hidden = !open;
    acctBtn.setAttribute("aria-expanded", open ? "true" : "false");
  }
  acctBtn.addEventListener("click", function () { setAcct(acctPanel.hidden); });
  document.addEventListener("click", function (e) {
    if (!acctPanel.hidden && !e.target.closest(".acct")) setAcct(false);
  }, true);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !acctPanel.hidden) { setAcct(false); acctBtn.focus(); }
  });

  $$(".logout, .ap-logout").forEach(function (a) {
    a.addEventListener("click", function () {
      try { localStorage.removeItem(KEY.akun); } catch (err) {}
    });
  });

  // Keluar dari tab lain => tutup panel admin juga
  window.addEventListener("storage", function (e) {
    if (e.key === KEY.akun && e.newValue !== "admin") location.replace("index.html#login");
  });
})();

/* ===== Lencana angka di menu samping: hilang seketika saat fitur dibuka =====
   Angka yang ditampilkan = jumlah yang BELUM dilihat. Saat menu/halaman fitur
   dibuka, semua yang ada ditandai sudah dilihat; yang datang sesudahnya muncul lagi. */
(function () {
  var KUNCI = "perpus-navlihat-admin";
  var PETA = {"navMinta": "#permintaan", "navPinjam": "#peminjaman", "navDenda": "#kelola-denda", "navUlasan": "#ulasan", "navChat": "#chat"};
  var lihat = {};
  try { lihat = JSON.parse(localStorage.getItem(KUNCI)) || {}; } catch (e) {}

  function simpanLihat() {
    try { localStorage.setItem(KUNCI, JSON.stringify(lihat)); } catch (e) {}
  }

  Object.keys(PETA).forEach(function (id) {
    var b = document.getElementById(id);
    if (!b) return;
    var mentah = b.hidden ? 0 : (parseInt(b.textContent, 10) || 0);
    var sibuk = false;

    function terapkan() {
      var s = lihat[id] || 0;
      if (location.hash === PETA[id] || mentah < s) {
        if (s !== mentah) { lihat[id] = mentah; simpanLihat(); }
        s = mentah;
      }
      var tampil = Math.max(0, mentah - s);
      sibuk = true;
      b.hidden = !tampil;
      b.textContent = tampil > 99 ? "99+" : String(tampil);
      obs.takeRecords();
      sibuk = false;
    }

    var obs = new MutationObserver(function () {
      if (sibuk) return;
      mentah = b.hidden ? 0 : (parseInt(b.textContent, 10) || 0);
      terapkan();
    });
    obs.observe(b, { attributes: true, attributeFilter: ["hidden"], childList: true, characterData: true, subtree: true });

    window.addEventListener("hashchange", terapkan);
    terapkan();
  });
})();

/* ===== Lencana di menu Transaksi (admin) =====
   Muncul saat ada notifikasi baru yang tujuannya Transaksi (mahasiswa membeli / mengembalikan buku).
   Hilang saat menu Transaksi dibuka atau ditinggalkan; notifikasi yang datang saat halaman
   Transaksi sedang terbuka tetap memunculkan lencana. */
(function () {
  var NOTIF_KEY = "perpus-notif-admin";
  var KUNCI = "perpus-navlihat-admin-transaksi";
  var TUJUAN = "#transaksi";
  var a = document.querySelector('aside nav a[href="' + TUJUAN + '"]');
  if (!a) return;
  var b = document.createElement("b");
  b.className = "nav-count";
  b.hidden = true;
  a.appendChild(b);

  var lihat = 0;
  try { lihat = parseInt(localStorage.getItem(KUNCI), 10) || 0; } catch (e) {}
  if (!lihat) { lihat = Date.now(); } // pertama kali: yang lama dianggap sudah dilihat
  var hashLalu = "";

  function simpanLihat() {
    try { localStorage.setItem(KUNCI, String(lihat)); } catch (e) {}
  }

  function segarkan() {
    var daftar = [];
    try { daftar = JSON.parse(localStorage.getItem(NOTIF_KEY)) || []; } catch (e) {}
    var buka = location.hash === TUJUAN;
    if ((buka && hashLalu !== TUJUAN) || (!buka && hashLalu === TUJUAN)) {
      lihat = Date.now();
      simpanLihat();
    }
    hashLalu = location.hash;
    var n = daftar.filter(function (x) { return x.tujuan === TUJUAN && x.waktu > lihat; }).length;
    b.hidden = n === 0;
    b.textContent = n > 99 ? "99+" : String(n);
  }

  window.addEventListener("hashchange", segarkan);
  window.addEventListener("storage", segarkan);
  setInterval(segarkan, 1000); // notifikasi dari tab yang sama tidak memicu event storage
  segarkan();
})();