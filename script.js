(function () {
  "use strict";

  /* ---------- Helper ---------- */
  function $(sel, root) {
    return (root || document).querySelector(sel);
  }
  function $$(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }
  function norm(s) {
    return s.toLowerCase().replace(/[’‘]/g, "'");
  }
  function titleOf(row) {
    return $(".t b", row).textContent.trim();
  }

  var rows = $$(".row.cat");
  var app = $(".app");
  var foot = $(".foot");
  var input = $("#cari");

  /* =====================================================
      1. SEARCH
     ===================================================== */
  var noResult = document.createElement("div");
  noResult.className = "empty";
  noResult.id = "noResult";
  noResult.hidden = true;
  noResult.textContent = "Tidak ada koleksi yang cocok dengan pencarian Anda.";
  foot.parentNode.insertBefore(noResult, foot);

  var PER_PAGE = 5;
  var page = 1;

  var pager = document.createElement("div");
  pager.setAttribute("role", "navigation");
  pager.className = "pager";
  pager.setAttribute("aria-label", "Halaman katalog");
  foot.parentNode.insertBefore(pager, foot);

  function matches(row) {
    var q = norm(input.value.trim());
    var fmt = $('input[name="fmt"]:checked');
    var fmtId = fmt ? fmt.id : "f-all";
    var text = norm(titleOf(row) + " " + $(".au", row).textContent);
    var matchText = !q || text.indexOf(q) > -1;
    var matchFmt =
      fmtId === "f-all" ||
      row.classList.contains("k-" + fmtId.replace("f-", ""));
    return matchText && matchFmt;
  }

  function renderPager(pages) {
    isiPager(pager, page, pages);
  }

  // Isi kotak paginasi (dipakai Katalog dan Belanja)
  function isiPager(box, page, pages) {
    box.innerHTML = "";
    box.hidden = pages <= 1;
    if (pages <= 1) return;

    function add(label, target, opts) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = label;
      b.setAttribute("data-page", target);
      if (opts && opts.disabled) b.disabled = true;
      if (opts && opts.current) {
        b.classList.add("cur");
        b.setAttribute("aria-current", "page");
      }
      if (opts && opts.label) b.setAttribute("aria-label", opts.label);
      box.appendChild(b);
    }

    add("‹", page - 1, { disabled: page === 1, label: "Halaman sebelumnya" });

    // Ringkas: paling banyak 3 nomor halaman, jendela nomor ikut bergeser
    // (mis. 1 2 ... 4 -> 2 3 4 | 1 2 ... 9 -> 5 6 ... 9 -> 7 8 9)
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
      if (n - prev > 1 && prev !== 0) {
        var gap = document.createElement("span");
        gap.className = "gap";
        gap.textContent = "...";
        box.appendChild(gap);
      }
      add(String(n), n, { current: n === page, label: "Halaman " + n });
      prev = n;
    });

    add("›", page + 1, { disabled: page === pages, label: "Halaman berikutnya" });
  }

  function filterRows() {
    var matched = rows.filter(matches);
    var total = matched.length;
    var pages = Math.max(1, Math.ceil(total / PER_PAGE));
    if (page > pages) page = pages;
    var start = (page - 1) * PER_PAGE;
    var end = start + PER_PAGE;

    rows.forEach(function (row) {
      var i = matched.indexOf(row);
      row.classList.toggle("hide", i === -1);
      row.classList.toggle("pg-hide", i !== -1 && (i < start || i >= end));
    });

    renderPager(pages);
    noResult.hidden = total !== 0;
    foot.textContent = total
      ? "Menampilkan " + (start + 1) + "–" + Math.min(end, total) +
        " dari " + total + " koleksi"
      : "Menampilkan 0 koleksi";
  }

  function resetAndFilter() {
    page = 1;
    filterRows();
  }

  pager.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-page]");
    if (!b || b.disabled) return;
    page = parseInt(b.getAttribute("data-page"), 10);
    filterRows();
    var h2 = $("#katalog h2");
    if (h2 && h2.scrollIntoView) h2.scrollIntoView({ block: "start" });
  });

  input.addEventListener("input", resetAndFilter);

  $$('input[name="fmt"]').forEach(function (radio) {
    radio.addEventListener("change", resetAndFilter);
  });

  /* =====================================================
      2. PINTASAN KEYBOARD
     ===================================================== */
  // tekan "/" untuk fokus ke kolom search
  document.addEventListener("keydown", function (e) {
    if (
      e.key === "/" &&
      !/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)
    ) {
      e.preventDefault();
      input.focus();
    }
  });

  /* =====================================================
      3. TOMBOL GARIS 3 (HAMBURGER)
     ===================================================== */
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

  // Kondisi awal dan perubahan ukuran layar
  function responsiveSidebar() {
    if (mobile.matches) {
      setSidebar(false);
    } else {
      setSidebar(true);
    }
  }

  responsiveSidebar();
  mobile.addEventListener("change", responsiveSidebar);

  // Klik tombol hamburger
  burger.addEventListener("click", function () {
    setSidebar(!sidebarTerbuka());
  });

  // Klik di luar sidebar untuk menutup
  document.addEventListener("click", function (e) {
    if (
      mobile.matches &&
      !app.classList.contains("collapsed") &&
      !e.target.closest("aside") &&
      !e.target.closest("#burger")
    ) {
      setSidebar(false);
    }
  });

  // Di layar kecil, sidebar tertutup dulu
  if (window.matchMedia("(max-width: 860px)").matches) setSidebar(false);

  /* =====================================================
      4. LONCENG NOTIFIKASI
     ===================================================== */
  var bell = $("#bell");
  var panel = $("#notifPanel");
  var badge = $(".badge", bell);
  var npList = $("#npList");
  var npEmpty = $("#npEmpty");
  var NOTIF_KEY = "perpus-notif";
  var notif = muat(NOTIF_KEY, []); // { teks, judul, tujuan, waktu, baru }

  // Hapus semua notifikasi sekaligus (tombol di kepala panel)
  var npClear = $("#npClear");
  var sedangHapusSemua = false;
  if (npClear) npClear.addEventListener("click", function () {
    if (sedangHapusSemua) return;
    function selesai() {
      notif = [];
      simpan(NOTIF_KEY, notif);
      sedangHapusSemua = false;
      renderNotif();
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

  // Hapus satu notifikasi dari daftar berdasarkan id (atau waktu+teks+judul untuk data lama)
  function hapusNotifByEntri(e) {
    notif = muat(NOTIF_KEY, notif);
    var i = -1;
    for (var k = 0; k < notif.length; k++) {
      var n = notif[k];
      if (e.id ? n.id === e.id : (n.waktu === e.waktu && n.teks === e.teks && n.judul === e.judul)) { i = k; break; }
    }
    if (i === -1) return;
    notif.splice(i, 1);
    simpan(NOTIF_KEY, notif);
    renderNotif();
  }

  function hapusNotif(n) {
    var i = notif.indexOf(n);
    if (i === -1) return;
    notif.splice(i, 1);
    simpan(NOTIF_KEY, notif);
    renderNotif();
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
        setTimeout(function () { hapusNotif(n); }, 200);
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
        hapusNotif(n);
      }
    });
  }

  function renderNotif() {
    npList.innerHTML = "";
    npEmpty.hidden = notif.length > 0;
    if (npClear) npClear.hidden = notif.length === 0;

    var baru = 0;
    notif.forEach(function (n) {
      if (n.baru) baru++;

      var a = document.createElement("a");
      a.className = "np-item" + (n.jenis ? " " + n.jenis : "") + (n.baru ? "" : " read");
      a.href = n.tujuan;

      var info = document.createElement("span");
      var msg = document.createElement("b");
      msg.textContent = akhiriTitik(n.teks);
      var sm = document.createElement("small");
      sm.textContent = n.judul + " \u00b7 " +
        new Date(n.waktu).toLocaleTimeString("id-ID", {
          hour: "2-digit", minute: "2-digit", second: "2-digit"
        });
      info.appendChild(msg);
      info.appendChild(sm);

      a.appendChild(info);
      pasangGeser(a, n);
      npList.appendChild(a);
    });

    badge.hidden = baru === 0;
    badge.textContent = baru > 9 ? "9+" : String(baru);
    bell.setAttribute(
      "aria-label",
      baru ? "Notifikasi (" + baru + " baru)" : "Notifikasi"
    );
  }

  // jenis: "info" (biru) | "ok" (hijau) | "bad" (merah)
  // Pastikan kalimat notifikasi selalu diakhiri titik
  function akhiriTitik(teks) {
    teks = String(teks || "").trim();
    if (!teks || /\.$/.test(teks)) return teks;
    return teks.replace(/[\s,;:!?]+$/, "") + ".";
  }

  function tambahNotif(teks, judul, tujuan, jenis, ikon) {
    teks = akhiriTitik(teks);
    var entri = {
      id: Date.now() + "-" + Math.floor(Math.random() * 100000),
      teks: teks,
      judul: judul,
      tujuan: tujuan,
      jenis: jenis || "info",
      waktu: Date.now(),
      baru: panel.hidden // kalau panel sedang terbuka, langsung dianggap dibaca
    };
    notif.unshift(entri);
    notif = notif.slice(0, 20); // simpan maksimal 20 notifikasi
    simpan(NOTIF_KEY, notif);
    renderNotif();
    tampilToast(teks, judul, tujuan, jenis || "info", ikon, entri);
  }

  /* ---------- Pop-up notifikasi (muncul di pojok kanan atas) ---------- */
  var toasts = $("#toasts");
  var TOAST_MS = 3000; // lama pop-up tampil (ms)
  var TOAST_IKON = {
    info: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    bad: '<path d="M12 8v5"/><path d="M12 16.5v.01"/><path d="M10.3 3.9L2.5 18a2 2 0 0 0 1.7 3h15.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>'
  };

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

  function tampilToast(teks, judul, tujuan, jenis, ikon, entri) {
    teks = akhiriTitik(teks);
    var t = document.createElement("a");
    t.className = "toast " + jenis;
    t.href = tujuan;
    t.setAttribute("role", jenis === "bad" ? "alert" : "status");

    var ic = document.createElement("span");
    ic.className = "toast-ic";
    ic.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ikon === "lonceng" ? TOAST_IKON.info : (TOAST_IKON[jenis] || TOAST_IKON.info)) + "</svg>";

    var tx = document.createElement("span");
    tx.className = "toast-tx";
    var b = document.createElement("b");
    b.textContent = teks;
    var sm = document.createElement("small");
    sm.textContent = judul;
    tx.appendChild(b);
    tx.appendChild(sm);

    var x = document.createElement("button");
    x.type = "button";
    x.className = "toast-x";
    x.setAttribute("aria-label", "Tutup notifikasi");
    x.textContent = "\u00d7";

    t.appendChild(ic);
    t.appendChild(tx);
    t.appendChild(x);
    toasts.insertBefore(t, toasts.firstChild);

    // maksimal 3 pop-up sekaligus
    while (toasts.children.length > 3) toasts.removeChild(toasts.lastChild);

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
    function mulai() { timer = setTimeout(habis, TOAST_MS); }

    t.addEventListener("mouseenter", function () { clearTimeout(timer); });
    t.addEventListener("mouseleave", mulai);
    function hapusDariLonceng() { if (entri) hapusNotifByEntri(entri); }
    bisaDigeser(t, function () { clearTimeout(timer); }, function () { clearTimeout(timer); mulai(); }, hapusDariLonceng);
    x.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      tutup();
      hapusDariLonceng(); // ditutup dengan tombol ×: ikut hilang dari kotak lonceng
    });
    t.addEventListener("click", function () {
      // buka halaman terkait, tandai sudah dibaca
      notif.forEach(function (n) { if (n.teks === teks && n.judul === judul) n.baru = false; });
      simpan(NOTIF_KEY, notif);
      renderNotif();
      tutup();
    });
    mulai();
  }

  function setPanel(open) {
    panel.hidden = !open;
    bell.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) {
      // notifikasi dianggap sudah dibaca (tanda baru hilang saat panel dibuka)
      notif.forEach(function (n) { n.baru = false; });
      simpan(NOTIF_KEY, notif);
      badge.hidden = true;
      bell.setAttribute("aria-label", "Notifikasi");
    } else {
      renderNotif();
    }
  }

  renderNotif();

  bell.addEventListener("click", function (e) {
    e.stopPropagation();
    setPanel(panel.hidden);
  });

  // klik di luar panel / pilih notifikasi / tekan Esc = tutup
  document.addEventListener("click", function (e) {
    if (!panel.hidden && (!panel.contains(e.target) || e.target.closest(".np-item")))
      setPanel(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !panel.hidden) {
      setPanel(false);
      bell.focus();
    }
  });

  /* =====================================================
      5. RIWAYAT
     ===================================================== */
  var histList = $("#histList");
  var histEmpty = $("#histEmpty");
  var HIST_KEY = "perpus-riwayat";
  var riwayat = [];

  // Riwayat disimpan di browser agar tidak hilang saat halaman dimuat ulang
  try {
    riwayat = JSON.parse(localStorage.getItem(HIST_KEY)) || [];
  } catch (err) {
    riwayat = [];
  }

  // Setelah 30 detik sejak catatan pertama, SELURUH riwayat dihapus (termasuk pembelian)
  var RIWAYAT_TTL_MS = 30 * 1000;

  function bersihkanRiwayat() {
    if (!riwayat.length) return false;
    var tertua = Math.min.apply(null, riwayat.map(function (h) { return h.waktu; }));
    if (Date.now() - tertua < RIWAYAT_TTL_MS) return false;
    riwayat = [];
    simpan(HIST_KEY, riwayat);
    return true;
  }

  var AKSI = {
    pinjam: { teks: "Dipinjam", kelas: "p-info" },
    beli: { teks: "Dibeli", kelas: "p-ok" },
    kembali: { teks: "Dikembalikan", kelas: "p-ok" },
    reservasi: { teks: "Direservasi", kelas: "p-warn" },
    batal: { teks: "Reservasi dibatalkan", kelas: "p-muted" }, // hanya untuk riwayat lama
    minta: { teks: "Minta pinjam", kelas: "p-warn" },
    tarik: { teks: "Permintaan dibatalkan", kelas: "p-muted" },
    tolak: { teks: "Ditolak admin", kelas: "p-bad" }
  };

  function formatWaktu(ms) {
    return new Date(ms).toLocaleString("id-ID", {
      day: "numeric", month: "short", year: "numeric",
      hour: "2-digit", minute: "2-digit"
    });
  }

  function renderHistory() {
    histList.innerHTML = "";
    histEmpty.hidden = riwayat.length > 0;

    riwayat.forEach(function (h) {
      var aksi = AKSI[h.aksi];
      var item = document.createElement("div");
      item.className = "hist";

      var t = document.createElement("div");
      t.className = "t";
      var img = document.createElement("img");
      img.className = "cover";
      img.src = h.cover;
      img.alt = "Sampul " + h.judul;
      var info = document.createElement("span");
      var b = document.createElement("b");
      b.textContent = h.judul;
      var sm = document.createElement("small");
      sm.textContent = h.penulis + (h.total ? " \u00b7 " + rupiah(h.total) : "");
      info.appendChild(b);
      info.appendChild(sm);
      // Permintaan ditolak admin: tampilkan alasannya di riwayat
      if (h.aksi === "tolak") {
        var al = document.createElement("small");
        al.className = "h-alasan";
        al.textContent = h.alasan ? "Alasan: " + h.alasan : "Permintaan pinjam ditolak admin";
        info.appendChild(al);
      }
      t.appendChild(img);
      t.appendChild(info);

      var pill = document.createElement("span");
      pill.className = "pill " + aksi.kelas;
      pill.textContent = aksi.teks + (h.jumlah > 1 ? " \u00d7" + h.jumlah : "");

      var waktu = document.createElement("time");
      waktu.className = "h-time";
      waktu.dateTime = new Date(h.waktu).toISOString();
      waktu.textContent = formatWaktu(h.waktu);

      item.appendChild(t);
      item.appendChild(pill);
      item.appendChild(waktu);
      histList.appendChild(item);
    });
  }

  function catat(chk) {
    var row = chk.closest(".row");
    var aksi = chk.checked ? "pinjam" : "kembali";

    if (chk.checked) {
      mulaiPinjam(chk.id, row);
      tambahNotif("Jangan lupa mengembalikan buku sebelum jatuh tempo.", titleOf(row), "#pinjaman", "info");
    } else {
      selesaiPinjam(chk.id);
    }

    riwayat.unshift({
      judul: titleOf(row),
      penulis: $(".au", row).textContent.trim(),
      cover: $(".cover", row).getAttribute("src"),
      aksi: aksi,
      waktu: Date.now()
    });
    riwayat = riwayat.slice(0, 100); // simpan maksimal 100 catatan
    logAdmin(riwayat[0]);
    if (aksi === "kembali") {
      mintaUlasan({ id: chk.id, judul: riwayat[0].judul, penulis: riwayat[0].penulis, cover: riwayat[0].cover });
    }

    try {
      localStorage.setItem(HIST_KEY, JSON.stringify(riwayat));
    } catch (err) {}

    renderHistory();
  }

  // Semua checkbox pinjam (juga yang diklik dari halaman Pinjaman Saya,
  // karena label di sana terhubung ke checkbox yang sama)
  $$(".chk").forEach(function (chk) {
    chk.addEventListener("change", function () {
      // Pinjam tidak langsung jadi: kirim permintaan dulu, admin yang menyetujui
      if (chk.checked) {
        chk.checked = false;
        ajukanPinjam(chk);
        return;
      }
      if (!chk.checked) {
        cekDenda(); // pastikan keterlambatan terakhir sudah tercatat
        var f = dendaAktif(chk.id);
        if (f && !f.lunas) {
          chk.checked = true; // batalkan pengembalian
          tambahNotif(f.dibayar ? "Pembayaran denda Anda masih menunggu konfirmasi petugas. Setelah diterima, baru kembalikan bukunya." : "Bayar dendanya terlebih dahulu di menu Denda, baru kembalikan bukunya.", titleOf(chk.closest(".row")), "#denda", "bad");
          return;
        }
      }
      catat(chk);
    });
  });

  bersihkanRiwayat();
  renderHistory();
  setInterval(function () {
    if (bersihkanRiwayat()) renderHistory();
  }, 1000); // cek tiap detik

  /* =====================================================
      6. DENDA
     ===================================================== */
  var LAMA_PINJAM_DETIK = 30; // batas peminjaman (detik)
  var NOMINAL_DENDA = 50000;  // denda per buku yang terlambat dikembalikan (Rp)
  var BATAS_BAYAR_DETIK = 30; // denda belum dibayar selama ini => kena bunga (harus sama dengan admin.js)
  var BUNGA_PERSEN = 5;       // bunga yang ditambahkan berulang tiap BATAS_BAYAR_DETIK pada denda yang belum dibayar
  var LOAN_KEY = "perpus-pinjaman";
  var FINE_KEY = "perpus-denda";

  function muat(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem(key)) || fallback;
    } catch (err) {
      return fallback;
    }
  }
  function simpan(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (err) {}
  }

  // Log transaksi untuk halaman admin (tidak ikut terhapus seperti Riwayat)
  var LOG_KEY = "perpus-log";
  function logAdmin(entri) {
    var log = muat(LOG_KEY, []);
    var e = {};
    for (var k in entri) e[k] = entri[k];
    e.akun = (function () { try { return localStorage.getItem("perpus-akun") || "mahasiswa"; } catch (err) { return "mahasiswa"; } })();
    log.unshift(e);
    simpan(LOG_KEY, log.slice(0, 500));
  }

  var pinjaman = muat(LOAN_KEY, {}); // buku yang sedang dipinjam: { idCheckbox: {...} }
  var denda = muat(FINE_KEY, []);    // daftar denda

  // Pulihkan status "dipinjam" setelah halaman dimuat ulang
  Object.keys(pinjaman).forEach(function (id) {
    var c = document.getElementById(id);
    if (c) c.checked = true;
  });

  /* ---------- Permintaan pinjam (menunggu izin admin) ---------- */
  var REQ_KEY = "perpus-permintaan";
  var permintaan = muat(REQ_KEY, {}); // { idCheckbox: { judul, penulis, cover, waktu } }

  // Stok buku yang diatur admin; stok 0 = "Habis" (harus sama dengan admin.js)
  var STOK_KEY = "perpus-stok";
  var STOK_AWAL = 5;
  var stok = muat(STOK_KEY, {});
  function stokHabis(id) {
    return (typeof stok[id] === "number" ? stok[id] : STOK_AWAL) <= 0;
  }
  function stokSisa(id) {
    return typeof stok[id] === "number" ? stok[id] : STOK_AWAL;
  }
  // Stok BELANJA: beli mengurangi stok (admin ikut berubah)
  function ubahStok(id, selisih) {
    stok = muat(STOK_KEY, {});
    stok[id] = Math.max(0, stokSisa(id) + selisih);
    simpan(STOK_KEY, stok);
    renderProduk();
    cekStatusStok();
  }

  // Stok PINJAM: terpisah dari stok belanja (diatur admin di menu Kelola Pinjaman)
  var STOK_PINJAM_KEY = "perpus-stok-pinjam";
  var stokPinjam = muat(STOK_PINJAM_KEY, {});
  function stokPinjamSisa(id) {
    return typeof stokPinjam[id] === "number" ? stokPinjam[id] : STOK_AWAL;
  }
  function stokPinjamHabis(id) {
    return stokPinjamSisa(id) <= 0;
  }
  // Buku dikembalikan menambah stok pinjam (admin ikut berubah)
  function ubahStokPinjam(id, selisih) {
    stokPinjam = muat(STOK_PINJAM_KEY, {});
    stokPinjam[id] = Math.max(0, stokPinjamSisa(id) + selisih);
    simpan(STOK_PINJAM_KEY, stokPinjam);
    syncStok();
    cekStatusStokPinjam();
  }

  // Notifikasi stok pinjam: stok jadi 0 => "telah habis", stok kembali ada => "kembali tersedia".
  // Status terakhir disimpan, jadi perubahan saat halaman ini tertutup tetap diberitahukan saat dibuka lagi.
  var STATUS_STOK_PINJAM_KEY = "perpus-stok-pinjam-status"; // { idBuku: true } buku yang terakhir diketahui habis dipinjam
  function cekStatusStokPinjam() {
    stokPinjam = muat(STOK_PINJAM_KEY, {});
    var lama = muat(STATUS_STOK_PINJAM_KEY, null);
    var baru = {};
    rows.forEach(function (row) {
      var id = $(".chk", row).id;
      if (stokPinjamHabis(id)) baru[id] = true;
    });
    simpan(STATUS_STOK_PINJAM_KEY, baru); // simpan dulu supaya tab lain tidak mengirim notifikasi yang sama
    if (lama === null) return; // pertama kali: hanya catat keadaan sekarang
    rows.forEach(function (row) {
      var id = $(".chk", row).id;
      if (baru[id] && !lama[id]) {
        tambahNotif("Stok pinjam buku ini telah habis.", titleOf(row), "#katalog", "bad", "lonceng");
      } else if (!baru[id] && lama[id]) {
        tambahNotif("Kabar baik! Stok pinjam buku ini kembali tersedia.", titleOf(row), "#katalog", "ok", "lonceng");
      }
    });
  }
  function syncStok() {
    rows.forEach(function (row) {
      row.classList.toggle("habis", stokPinjamHabis($(".chk", row).id));
    });
  }

  function catatRiwayat(entri) {
    riwayat.unshift(entri);
    riwayat = riwayat.slice(0, 100);
    simpan(HIST_KEY, riwayat);
    renderHistory();
  }

  function ajukanPinjam(chk) {
    var row = chk.closest(".row");
    if (permintaan[chk.id] || pinjaman[chk.id]) return;
    if (stokPinjamHabis(chk.id)) {
      tambahNotif("Stok pinjam buku ini sedang habis.", titleOf(row), "#katalog", "bad");
      return;
    }
    var data = {
      judul: titleOf(row),
      penulis: $(".au", row).textContent.trim(),
      cover: $(".cover", row).getAttribute("src"),
      waktu: Date.now()
    };
    permintaan[chk.id] = data;
    simpan(REQ_KEY, permintaan);
    var entri = { judul: data.judul, penulis: data.penulis, cover: data.cover, aksi: "minta", waktu: data.waktu };
    catatRiwayat(entri);
    logAdmin(entri);
    syncPermintaan();
  }

  function batalkanPermintaan(id) {
    var r = permintaan[id];
    if (!r) return;
    delete permintaan[id];
    simpan(REQ_KEY, permintaan);
    var entri = { judul: r.judul, penulis: r.penulis, cover: r.cover, aksi: "tarik", waktu: Date.now() };
    catatRiwayat(entri);
    logAdmin(entri);
    syncPermintaan();
  }

  syncStok();
  cekStatusStokPinjam();

  // Tambahkan label "Menunggu izin" dan tombol "Batalkan" di tiap baris katalog
  rows.forEach(function (row) {
    var id = $(".chk", row).id;
    var pill = document.createElement("span");
    pill.className = "pill p-warn pend";
    pill.textContent = "Menunggu izin admin";
    $(".st", row).appendChild(pill);
    var hp = document.createElement("span");
    hp.className = "pill p-bad hbs";
    hp.textContent = "Habis";
    $(".st", row).appendChild(hp);
    var hb = document.createElement("button");
    hb.type = "button";
    hb.className = "btn out hbs";
    hb.disabled = true;
    hb.textContent = "Habis";
    $(".act", row).appendChild(hb);
    var b = document.createElement("button");
    b.type = "button";
    b.className = "btn out pend";
    b.setAttribute("data-batal", id);
    b.textContent = "Batalkan";
    $(".act", row).appendChild(b);
  });

  // Daftar "menunggu persetujuan" di halaman Pinjaman Saya
  var pendList = document.createElement("div");
  pendList.id = "pendList";
  $(".none-l").insertAdjacentElement("afterend", pendList);

  function syncPermintaan() {
    rows.forEach(function (row) {
      var id = $(".chk", row).id;
      row.classList.toggle("pending", !!permintaan[id] && !pinjaman[id]);
    });

    pendList.innerHTML = "";
    Object.keys(permintaan).forEach(function (id) {
      if (pinjaman[id]) return;
      var r = permintaan[id];
      var item = document.createElement("div");
      item.className = "mine pend-item";
      var t = document.createElement("div");
      t.className = "t";
      var img = document.createElement("img");
      img.className = "cover";
      img.src = r.cover;
      img.alt = "Sampul " + r.judul;
      var info = document.createElement("span");
      var b = document.createElement("b");
      b.textContent = r.judul;
      var sm = document.createElement("small");
      sm.textContent = r.penulis;
      info.appendChild(b);
      info.appendChild(sm);
      t.appendChild(img);
      t.appendChild(info);
      var pill = document.createElement("span");
      pill.className = "pill p-warn";
      pill.textContent = "Menunggu izin admin";
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn out";
      btn.setAttribute("data-batal", id);
      btn.textContent = "Batalkan";
      item.appendChild(t);
      item.appendChild(pill);
      item.appendChild(btn);
      pendList.appendChild(item);
    });
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-batal]");
    if (b) batalkanPermintaan(b.getAttribute("data-batal"));
  });

  // Admin menyetujui / menolak di tab lain
  window.addEventListener("storage", function (e) {
    if (e.key === REQ_KEY) {
      permintaan = muat(REQ_KEY, {});
      syncPermintaan();
    } else if (e.key === LOAN_KEY) {
      var lama = pinjaman;
      pinjaman = muat(LOAN_KEY, {});
      // buku dikembalikan oleh admin => minta ulasan juga
      Object.keys(lama).forEach(function (id) {
        if (!pinjaman[id]) mintaUlasan({ id: id, judul: lama[id].judul, penulis: lama[id].penulis, cover: lama[id].cover });
      });
      rows.forEach(function (row) {
        var c = $(".chk", row);
        c.checked = !!pinjaman[c.id];
      });
      syncPermintaan();
    } else if (e.key === HIST_KEY) {
      riwayat = muat(HIST_KEY, []);
      renderHistory();
    }
  });

  syncPermintaan();

  function rupiah(n) {
    return "Rp " + n.toLocaleString("id-ID");
  }
  function tgl(ms) {
    return new Date(ms).toLocaleString("id-ID", {
      day: "numeric", month: "short", year: "numeric",
      hour: "2-digit", minute: "2-digit", second: "2-digit"
    });
  }
  function dendaAktif(id) {
    for (var i = 0; i < denda.length; i++) {
      if (denda[i].id === id && !denda[i].kembali) return denda[i];
    }
    return null;
  }

  function mulaiPinjam(id, row) {
    pinjaman[id] = {
      judul: titleOf(row),
      penulis: $(".au", row).textContent.trim(),
      cover: $(".cover", row).getAttribute("src"),
      pinjam: Date.now()
    };
    simpan(LOAN_KEY, pinjaman);
  }

  function selesaiPinjam(id) {
    cekDenda(); // pastikan keterlambatan terakhir sudah tercatat
    var f = dendaAktif(id);
    if (f) {
      if (f.lunas) {
        // denda sudah dibayar lebih dulu, bukunya sekarang dikembalikan => selesai
        denda.splice(denda.indexOf(f), 1);
      } else {
        f.kembali = Date.now();
      }
      simpan(FINE_KEY, denda);
    }
    if (pinjaman[id]) ubahStokPinjam(id, 1); // buku kembali ke rak (stok pinjam bertambah)
    delete pinjaman[id];
    simpan(LOAN_KEY, pinjaman);
    renderDenda();
  }

  // Buku yang belum dikembalikan lewat jatuh tempo => denda
  function cekDenda() {
    var now = Date.now();
    var berubah = false;

    // Denda belum dibayar: tiap kelipatan BATAS_BAYAR_DETIK setelah jatuh tempo => bunga lagi (berulang)
    denda = muat(FINE_KEY, denda); // ambil data terbaru (bisa sudah diubah halaman admin)
    denda.forEach(function (f) {
      if (f.lunas || f.dibayar) return; // sudah dibayar (menunggu konfirmasi petugas): bunga berhenti
      var sudah = f.bunga === true ? 1 : (f.bunga || 0); // data lama: true = 1x bunga
      var seharusnya = Math.floor((now - f.tempo) / (BATAS_BAYAR_DETIK * 1000));
      while (sudah < seharusnya) {
        var bunga = Math.round(f.jumlah * BUNGA_PERSEN / 100);
        f.jumlah += bunga;
        sudah++;
        tambahNotif("Denda belum dibayar " + BATAS_BAYAR_DETIK + " detik lagi, ditambah bunga " + BUNGA_PERSEN + "% (" + rupiah(bunga) + "). Total denda: " + rupiah(f.jumlah) + ".", f.judul, "#denda", "bad", "lonceng");
        berubah = true;
      }
      f.bunga = sudah;
    });

    Object.keys(pinjaman).forEach(function (id) {
      var p = pinjaman[id];
      var tempo = p.pinjam + LAMA_PINJAM_DETIK * 1000;
      if (now > tempo && !dendaAktif(id)) {
        denda.push({
          id: id,
          judul: p.judul,
          penulis: p.penulis,
          cover: p.cover,
          pinjam: p.pinjam,
          tempo: tempo,
          jumlah: NOMINAL_DENDA,
          kembali: null,
          lunas: null
        });
        tambahNotif("Maaf, Anda kena denda karena belum mengembalikan buku.", p.judul, "#denda", "bad", "lonceng");
        berubah = true;
      }
    });
    if (berubah) {
      simpan(FINE_KEY, denda);
      renderDenda();
    }
  }

  var dendaList = $("#dendaList");
  var dendaEmpty = $("#dendaEmpty");
  var dendaTotal = $("#dendaTotal");
  var dendaTotalNum = $("#dendaTotalNum");

  function renderDenda() {
    dendaList.innerHTML = "";
    dendaEmpty.hidden = denda.length > 0;

    var total = 0;
    var adaTagihan = false;
    denda.forEach(function (f, idx) {
      if (!f.lunas && !f.dibayar) {
        total += f.jumlah;
        adaTagihan = true;
      }

      var item = document.createElement("div");
      item.className = "fine";

      var t = document.createElement("div");
      t.className = "t";
      var img = document.createElement("img");
      img.className = "cover";
      img.src = f.cover;
      img.alt = "Sampul " + f.judul;
      var info = document.createElement("span");
      var b = document.createElement("b");
      b.textContent = f.judul;
      var sm = document.createElement("small");
      sm.textContent = "Jatuh tempo " + tgl(f.tempo) + (f.bunga ? " \u00b7 termasuk bunga " + BUNGA_PERSEN + "% x" + (f.bunga === true ? 1 : f.bunga) : "");
      info.appendChild(b);
      info.appendChild(sm);
      t.appendChild(img);
      t.appendChild(info);

      var pill = document.createElement("span");
      pill.className = "pill " + (f.lunas ? "p-ok" : (f.dibayar ? "p-info" : "p-bad"));
      pill.textContent = f.lunas ? "Sudah dibayar" : (f.dibayar ? "Menunggu konfirmasi" : "Belum dibayar");

      var amt = document.createElement("span");
      amt.className = "fine-amt";
      amt.textContent = rupiah(f.jumlah);

      var bayar = document.createElement("button");
      bayar.type = "button";
      bayar.className = "btn";
      bayar.setAttribute("data-bayar", idx);
      bayar.textContent = f.lunas ? "Lunas" : (f.dibayar ? "Menunggu konfirmasi" : "Bayar");
      if (f.lunas || f.dibayar) bayar.disabled = true;

      item.appendChild(t);
      item.appendChild(pill);
      item.appendChild(amt);
      item.appendChild(bayar);
      dendaList.appendChild(item);
    });

    dendaTotal.hidden = !adaTagihan;
    dendaTotalNum.textContent = rupiah(total);
  }

  // Bayar denda: mahasiswa menandai sudah membayar, lalu petugas (admin) yang menerima pembayarannya
  dendaList.addEventListener("click", function (e) {
    var btn = e.target.closest("button[data-bayar]");
    if (!btn) return;
    var f = denda[parseInt(btn.getAttribute("data-bayar"), 10)];
    if (!f) return;
    if (f.lunas || f.dibayar) return;
    f.dibayar = Date.now();
    simpan(FINE_KEY, denda);
    tambahNotif("Pembayaran denda terkirim. Menunggu konfirmasi petugas.", f.judul, "#denda", "ok");
    renderDenda();
  });

  cekDenda();
  renderDenda();
  setInterval(cekDenda, 1000); // cek tiap detik

  // Perubahan dari halaman admin (tab lain): muat ulang denda & notifikasi
  window.addEventListener("storage", function (e) {
    if (e.key === FINE_KEY) {
      denda = muat(FINE_KEY, []);
      renderDenda();
    } else if (e.key === NOTIF_KEY) {
      var lama = notif.length ? notif[0].waktu : 0;
      notif = muat(NOTIF_KEY, []);
      renderNotif();
      // pengumuman baru dari admin juga muncul sebagai pop-up
      notif.forEach(function (n) {
        if (n.dariAdmin && n.waktu > lama) tampilToast(n.teks, n.judul, n.tujuan, n.jenis || "info", n.ikon, n);
      });
    }
  });

  /* =====================================================
      7. MODE GELAP / TERANG
     ===================================================== */
  var THEME_KEY = "perpus-theme";
  var themeBtn = $("#themeToggle");
  var rootEl = document.documentElement;
  var sistemGelap = window.matchMedia("(prefers-color-scheme: dark)");

  function temaTersimpan() {
    try {
      var t = localStorage.getItem(THEME_KEY);
      return t === "dark" || t === "light" ? t : null;
    } catch (err) {
      return null;
    }
  }


  function terapkanTema(tema) {
    rootEl.setAttribute("data-theme", tema);
    var label = tema === "dark" ? "Ganti ke mode terang" : "Ganti ke mode gelap";
    themeBtn.setAttribute("aria-label", label);
    themeBtn.title = label;
  }

  function pilihTema(tema) {
    terapkanTema(tema);
    try {
      localStorage.setItem(THEME_KEY, tema);
    } catch (err) {}
  }

  // Urutan: pilihan tersimpan, lalu tema sistem
  terapkanTema(temaTersimpan() || (sistemGelap.matches ? "dark" : "light"));

  themeBtn.addEventListener("click", function () {
    pilihTema(rootEl.getAttribute("data-theme") === "dark" ? "light" : "dark");
  });

  // Ikuti perubahan tema sistem selama pengguna belum memilih sendiri
  sistemGelap.addEventListener("change", function (e) {
    if (!temaTersimpan()) terapkanTema(e.matches ? "dark" : "light");
  });

  /* =====================================================
      9. MENU AKUN
     ===================================================== */
  var AKUN_KEY = "perpus-akun";
  var AKUN = {
    mahasiswa: { nama: "Mahasiswa", peran: "Mahasiswa perpustakaan" },
    admin: { nama: "Admin", peran: "Administrator" }
  };
  var acctBtn = $("#acctBtn");
  var acctPanel = $("#acctPanel");

  function akunAktif() {
    var u = null;
    try {
      u = localStorage.getItem(AKUN_KEY);
    } catch (err) {}
    return AKUN[u] ? u : "mahasiswa";
  }

  function renderAkun() {
    var a = AKUN[akunAktif()];
    $("#apNama").textContent = a.nama;
    $("#apPeran").textContent = a.peran;
  }

  function setAcct(open) {
    acctPanel.hidden = !open;
    acctBtn.setAttribute("aria-expanded", open ? "true" : "false");
  }

  // Pasangan username & password yang sah
  var SANDI = { mahasiswa: "mhs123", admin: "admin123" };
  var uIn = $("#u");
  var pIn = $("#p");
  var NAMA_PERAN = { mahasiswa: "Mahasiswa", admin: "Admin" };
  function peranDipilih() {
    var r = $('input[name="peran"]:checked');
    return r ? r.value : "mahasiswa";
  }
  function cekPasangan() {
    var u = uIn.value.trim().toLowerCase();
    var peran = peranDipilih();
    // username harus sesuai pilihan Mahasiswa / Admin di atas
    uIn.setCustomValidity(SANDI[u] && u !== peran ? "Username ini bukan akun " + NAMA_PERAN[peran] + ". Ubah pilihan masuk di atas." : "");
    pIn.setCustomValidity(SANDI[u] && pIn.value && pIn.value !== SANDI[u] ? "Password tidak cocok dengan username." : "");
  }
  function terapkanPeran() {
    var peran = peranDipilih();
    $("#lsub").textContent = "Masuk sebagai " + NAMA_PERAN[peran];
    uIn.placeholder = "Username " + NAMA_PERAN[peran].toLowerCase();
    cekPasangan();
  }
  uIn.addEventListener("input", cekPasangan);
  pIn.addEventListener("input", cekPasangan);
  $$('input[name="peran"]').forEach(function (r) {
    r.addEventListener("change", terapkanPeran);
  });
  terapkanPeran();

  // Judul tab: "PERPUSTAKAAN" di halaman login, "MAHASISWA" setelah masuk ke aplikasi
  var JUDUL_LOGIN = "PERPUSTAKAAN | KASTARA";
  var JUDUL_APP = "MAHASISWA | PERPUSTAKAAN KASTARA";
  function perbaruiJudul() {
    document.title = document.querySelector(".view:target") ? JUDUL_APP : JUDUL_LOGIN;
  }
  window.addEventListener("hashchange", perbaruiJudul);
  window.addEventListener("pageshow", perbaruiJudul);
  perbaruiJudul();

  // Simpan akun yang dipakai saat login berhasil; admin diarahkan ke panel admin
  $(".lcard form").addEventListener("submit", function (e) {
    var u = uIn.value.trim().toLowerCase();
    try {
      localStorage.setItem(AKUN_KEY, u);
    } catch (err) {}
    if (u === "admin") {
      e.preventDefault();
      location.href = "admin.html#dashboard";
      return;
    }
    renderAkun();
  });

  // Keluar: lupakan akun
  $$(".logout, .ap-logout").forEach(function (a) {
    a.addEventListener("click", function () {
      try {
        localStorage.removeItem(AKUN_KEY);
      } catch (err) {}
      setAcct(false);
      renderAkun();
    });
  });

  acctBtn.addEventListener("click", function () {
    setAcct(acctPanel.hidden);
  });

  // Pilih menu = tutup
  acctPanel.addEventListener("click", function (e) {
    if (e.target.closest(".ap-item")) setAcct(false);
  });

  // Klik di luar (fase capture, supaya tetap jalan walau elemen lain menahan klik)
  document.addEventListener("click", function (e) {
    if (!acctPanel.hidden && !e.target.closest(".acct")) setAcct(false);
  }, true);

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !acctPanel.hidden) {
      setAcct(false);
      acctBtn.focus();
    }
  });

  renderAkun();

  /* =====================================================
      10. BELANJA
     ===================================================== */
  var CART_KEY = "perpus-keranjang";
  // Harga contoh (Rp), urut sesuai daftar buku di Katalog
  var HARGA = [150000, 185000, 140000, 120000, 110000, 95000, 85000, 90000, 99000, 105000, 79000, 95000, 89000, 85000, 110000, 98000, 89000, 100000, 92000, 87000, 94000, 25000, 35000];

  // Harga yang diubah admin (disimpan di browser) menggantikan harga contoh
  var HARGA_KEY = "perpus-harga";
  var hargaAdmin = muat(HARGA_KEY, {});

  // Diskon per buku yang diatur admin: { idBuku: persen }. Harga normal dicoret, harga diskon jadi harga jual.
  var DISKON_BUKU_KEY = "perpus-diskon-buku";
  var diskonBuku = muat(DISKON_BUKU_KEY, {});

  function terapkanHarga(p, i) {
    var normal = hargaAdmin[p.id] || HARGA[i] || 100000;
    var persen = Math.round(Number(diskonBuku[p.id]) || 0);
    if (persen < 1 || persen > 100) persen = 0;
    p.hargaNormal = normal;
    p.diskon = persen;
    p.harga = persen ? Math.round(normal * (100 - persen) / 100) : normal;
  }

  var produk = rows.map(function (row, i) {
    var pid = $(".chk", row).id;
    return {
      id: pid,
      judul: titleOf(row),
      penulis: $(".au", row).textContent.trim(),
      cover: $(".cover", row).getAttribute("src"),
      rating: row.hasAttribute("data-rating") ? parseFloat(row.getAttribute("data-rating")) : NaN, // tidak tampil di Katalog, dipakai di Belanja
      harga: 0 // diisi terapkanHarga (harga normal dikurangi diskon bila ada)
    };
  });
  produk.forEach(terapkanHarga);
  var produkById = {};
  produk.forEach(function (p) { produkById[p.id] = p; });

  var keranjang = muat(CART_KEY, {}); // { idProduk: jumlah }
  Object.keys(keranjang).forEach(function (id) {
    if (!produkById[id] || !(keranjang[id] > 0)) delete keranjang[id];
  });

  // Keranjang di bar atas: tempat menyimpan buku dulu, lalu dipindahkan ke Orderan saya
  var TROLI_KEY = "perpus-keranjang-atas";
  var troli = muat(TROLI_KEY, {}); // { idProduk: jumlah }
  Object.keys(troli).forEach(function (id) {
    if (!produkById[id] || !(troli[id] > 0)) delete troli[id];
  });

  // Komentar/catatan per buku: { idProduk: teks }
  var KOMENTAR_KEY = "perpus-komentar";
  var komentar = muat(KOMENTAR_KEY, {});
  var KOM_ADMIN_KEY = "perpus-komentar-admin"; // komentar yang dikirim ke admin
  var komTerbuka = null; // id buku yang kolom komentarnya sedang terbuka

  var shopGrid = $("#shopGrid");
  var cartList = $("#cartList");
  var cartEmpty = $("#cartEmpty");
  var cartCount = $("#cartCount");
  var cartTotal = $("#cartTotal");
  var cartDiskon = $("#cartDiskon");
  var cartSubtotal = $("#cartSubtotal");
  var cartDiskonNum = $("#cartDiskonNum");
  var cartDiskonLabel = $("#cartDiskonLabel");
  var cartPajakLabel = $("#cartPajakLabel");
  var cartPajakNum = $("#cartPajakNum");
  var btnCheckout = $("#btnCheckout");
  var cartBtn = $("#cartBtn");
  var cartBadge = $("#cartBadge");
  var cartPanel = $("#cartPanel");
  var cpList = $("#cpList");
  var cpEmpty = $("#cpEmpty");
  var cpFoot = $("#cpFoot");
  var cpTotal = $("#cpTotal");
  var payOpt = $("#payOpt");
  var tahapBayar = false; // false = baru Checkout, true = sedang memilih metode

  // Metode pembayaran baru muncul setelah Checkout diklik
  function setTahapBayar(on) {
    tahapBayar = on;
    payOpt.hidden = !on;
    btnCheckout.textContent = on ? "Bayar" : "Checkout";
    if (!on) {
      var cash = $('input[name="bayar"][value="Cash"]');
      if (cash) cash.checked = true;
    }
  }
  var navCount = $("#navCount");

  function jumlahItem() {
    var n = 0;
    Object.keys(keranjang).forEach(function (id) { n += keranjang[id]; });
    return n;
  }

  // Diskon: belanja lebih dari DISKON_MIN mendapat potongan DISKON_PERSEN% dari seluruh belanja
  var DISKON_MIN = 200000;
  var DISKON_PERSEN = 70;
  var PAJAK_PERSEN = 0; // pajak dihitung dari belanja setelah diskon

  function subtotalHarga() {
    var t = 0;
    Object.keys(keranjang).forEach(function (id) { t += keranjang[id] * produkById[id].harga; });
    return t;
  }

  function diskonHarga() {
    var sub = subtotalHarga();
    return sub > DISKON_MIN ? Math.round(sub * DISKON_PERSEN / 100) : 0;
  }

  function pajakHarga() {
    return Math.round((subtotalHarga() - diskonHarga()) * PAJAK_PERSEN / 100);
  }

  // Total yang harus dibayar (sudah dipotong diskon bila berhak, ditambah pajak)
  function totalHarga() {
    return subtotalHarga() - diskonHarga() + pajakHarga();
  }

  function el(tag, cls, teks) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (teks !== undefined) e.textContent = teks;
    return e;
  }

  function aksiBtn(cls, teks, label, act, id) {
    var b = el("button", cls, teks);
    b.type = "button";
    b.setAttribute("aria-label", label);
    b.setAttribute("data-act", act);
    b.setAttribute("data-id", id);
    return b;
  }

  var PER_PAGE_BELANJA = 8;
  var halamanBelanja = 1;
  var cariBelanja = $("#cariBelanja");
  var shopPager = $("#shopPager");
  var shopEmpty = $("#shopEmpty");
  var shopFoot = $("#shopFoot");

  function renderProduk() {
    var q = norm(cariBelanja.value.trim());
    var hasil = produk.filter(function (p) {
      return !q || norm(p.judul + " " + p.penulis).indexOf(q) > -1;
    });
    var total = hasil.length;
    var pages = Math.max(1, Math.ceil(total / PER_PAGE_BELANJA));
    if (halamanBelanja > pages) halamanBelanja = pages;
    var start = (halamanBelanja - 1) * PER_PAGE_BELANJA;
    var end = start + PER_PAGE_BELANJA;

    shopGrid.innerHTML = "";
    hasil.slice(start, end).forEach(function (p) {
      var card = el("div", "p-card");

      var img = el("img", "p-img");
      img.src = p.cover;
      img.alt = "Sampul " + p.judul;
      img.loading = "lazy";

      var add = el("button", "btn", "Tambah ke order");
      add.type = "button";
      add.setAttribute("data-add", p.id);
      add.setAttribute("aria-label", "Tambah " + p.judul + " ke order");

      card.appendChild(img);
      card.appendChild(el("b", "", p.judul));
      card.appendChild(el("small", "", p.penulis));
      if (!isNaN(p.rating)) {
        var rate = el("div", "rating");
        rate.setAttribute("role", "img");
        rate.setAttribute("aria-label", "Rating " + p.rating + " dari 5");
        var st = el("span", "stars", "\u2605\u2605\u2605\u2605\u2605");
        st.style.setProperty("--r", p.rating);
        st.setAttribute("aria-hidden", "true");
        rate.appendChild(st);
        rate.appendChild(el("span", "rate-n", p.rating + "/5"));
        card.appendChild(rate);
      }
      var hargaEl = el("div", "p-price" + (p.diskon ? " ada-diskon" : ""));
      if (p.diskon) {
        card.classList.add("ada-diskon");
        var badge = el("span", "p-badge", "-" + p.diskon + "%");
        badge.setAttribute("aria-label", "Diskon " + p.diskon + " persen");
        card.appendChild(badge);
        var coret = el("s", "p-normal", rupiah(p.hargaNormal));
        coret.setAttribute("aria-label", "Harga sebelum diskon " + rupiah(p.hargaNormal));
        hargaEl.appendChild(coret);
        hargaEl.appendChild(el("b", "p-now", rupiah(p.harga)));
      } else {
        hargaEl.textContent = rupiah(p.harga);
      }
      card.appendChild(hargaEl);
      var troliBtn = el("button", "p-troli");
      troliBtn.type = "button";
      troliBtn.setAttribute("data-troli", p.id);
      troliBtn.setAttribute("aria-label", "Masukkan " + p.judul + " ke keranjang");
      troliBtn.title = "Masukkan ke keranjang";
      troliBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.6 12.2a1 1 0 0 0 1 .8h8.8a1 1 0 0 0 1-.76L20 8H6M13 9v4M11 11h4"/></svg>';
      if (stokHabis(p.id)) {
        add.disabled = true;
        add.textContent = "Habis";
        troliBtn.disabled = true;
        card.classList.add("habis");
      }
      var aksi = el("div", "p-act");
      aksi.appendChild(add);
      aksi.appendChild(troliBtn);
      card.appendChild(aksi);

      shopGrid.appendChild(card);
    });

    isiPager(shopPager, halamanBelanja, pages);
    shopEmpty.hidden = total !== 0;
    shopFoot.textContent = total
      ? "Menampilkan " + (start + 1) + "\u2013" + Math.min(end, total) +
        " dari " + total + " buku"
      : "Menampilkan 0 buku";
  }

  cariBelanja.addEventListener("input", function () {
    halamanBelanja = 1;
    renderProduk();
  });

  shopPager.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-page]");
    if (!b || b.disabled) return;
    halamanBelanja = parseInt(b.getAttribute("data-page"), 10);
    renderProduk();
    var h2 = $("#belanja h2");
    if (h2 && h2.scrollIntoView) h2.scrollIntoView({ block: "start" });
  });

  function renderKeranjang() {
    cartList.innerHTML = "";
    var ids = Object.keys(keranjang);
    cartEmpty.hidden = ids.length > 0;

    ids.forEach(function (id) {
      var p = produkById[id];
      var q = keranjang[id];

      var item = el("div", "c-item");
      var img = el("img", "cover");
      img.src = p.cover;
      img.alt = "";

      var info = el("div", "c-info");

      var top = el("div", "c-top");
      top.appendChild(el("b", "", p.judul));
      var delBtn = aksiBtn("c-del", "", "Hapus " + p.judul + " dari orderan saya", "hapus", id);
      delBtn.title = "Hapus";
      delBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1L5 6M10 11v6M14 11v6"/></svg>';
      top.appendChild(delBtn);

      var bot = el("div", "c-bot");
      var qty = el("div", "qty");
      qty.appendChild(aksiBtn("q-btn", "\u2212", "Kurangi jumlah " + p.judul, "kurang", id));
      qty.appendChild(el("span", "q-n", String(q)));
      qty.appendChild(aksiBtn("q-btn", "+", "Tambah jumlah " + p.judul, "tambah", id));
      bot.appendChild(qty);
      var subEl = el("span", "c-sub");
      if (p.diskon) subEl.appendChild(el("s", "p-normal", rupiah(p.hargaNormal * q)));
      subEl.appendChild(document.createTextNode(rupiah(p.harga * q)));
      bot.appendChild(subEl);

      info.appendChild(top);
      if (komentar[id]) info.appendChild(el("small", "c-note", "Komentar: " + komentar[id]));
      info.appendChild(bot);
      item.appendChild(img);
      item.appendChild(info);
      cartList.appendChild(item);
    });

    var n = jumlahItem();
    cartCount.textContent = n + " item";
    var diskon = diskonHarga();
    cartDiskon.hidden = diskon === 0;
    cartSubtotal.textContent = rupiah(subtotalHarga());
    cartDiskonNum.textContent = "\u2212" + rupiah(diskon);
    cartDiskonLabel.textContent = "Diskon (" + DISKON_PERSEN + "%)";
    cartPajakLabel.textContent = "Pajak (" + PAJAK_PERSEN + "%)";
    cartPajakNum.textContent = rupiah(pajakHarga());
    cartTotal.textContent = rupiah(totalHarga());
    btnCheckout.disabled = n === 0;
    if (n === 0 && tahapBayar) setTahapBayar(false);
    navCount.hidden = n === 0;
    navCount.textContent = n > 99 ? "99+" : String(n);
  }

  // Keranjang di bar atas
  function renderMiniCart() {
    var ids = Object.keys(troli);
    var n = 0, total = 0;
    cpList.innerHTML = "";
    ids.forEach(function (id) {
      var p = produkById[id];
      var q = troli[id];
      n += q;
      total += q * p.harga;

      function tb(teks, label, act) {
        var x = el("button", "cp-b", teks);
        x.type = "button";
        x.setAttribute("aria-label", label + " " + p.judul);
        x.setAttribute("data-ta", act);
        x.setAttribute("data-id", id);
        if (act === "hapus") {
          x.title = "Hapus";
          x.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1L5 6M10 11v6M14 11v6"/></svg>';
        }
        return x;
      }
      var row = el("div", "cp-item");
      var img = el("img", "cover");
      img.src = p.cover;
      img.alt = "";
      var info = el("span", "cp-t");
      info.appendChild(el("b", "", p.judul));
      info.appendChild(el("small", "", rupiah(p.harga)));
      var kanan = el("div", "cp-r");
      kanan.appendChild(el("span", "cp-sub", rupiah(p.harga * q)));
      var qty = el("div", "cp-q");
      qty.appendChild(tb("\u2212", "Kurangi", "kurang"));
      qty.appendChild(el("b", "cp-n", String(q)));
      qty.appendChild(tb("+", "Tambah", "tambah"));
      qty.appendChild(tb("\u00d7", "Hapus", "hapus"));
      kanan.appendChild(qty);
      row.appendChild(img);
      row.appendChild(info);
      row.appendChild(kanan);
      cpList.appendChild(row);
    });
    cpEmpty.hidden = n > 0;
    cpFoot.hidden = n === 0;
    cpTotal.textContent = rupiah(total);
    cartBadge.hidden = n === 0;
    cartBadge.textContent = n > 99 ? "99+" : String(n);
    cartBtn.setAttribute("aria-label", n ? "Keranjang, " + n + " item" : "Keranjang");
  }

  function ubahTroli() {
    simpan(TROLI_KEY, troli);
    renderMiniCart();
  }

  function setCartPanel(open) {
    cartPanel.hidden = !open;
    cartBtn.setAttribute("aria-expanded", open ? "true" : "false");
  }

  cartBtn.addEventListener("click", function () {
    setCartPanel(cartPanel.hidden);
  });
  // Klik di luar (fase capture, supaya tetap jalan walau panel lain menahan klik)
  document.addEventListener("click", function (e) {
    if (!cartPanel.hidden && !e.target.closest(".cartnav")) setCartPanel(false);
  }, true);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !cartPanel.hidden) {
      setCartPanel(false);
      cartBtn.focus();
    }
  });

  // Tambah / kurangi / hapus buku di panel keranjang
  cpList.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-ta]");
    if (!b) return;
    var id = b.getAttribute("data-id");
    var act = b.getAttribute("data-ta");
    if (act === "tambah") troli[id] = Math.min(troli[id] + 1, 99);
    else if (act === "kurang" && troli[id] > 1) troli[id]--;
    else delete troli[id];
    ubahTroli();
  });

  // Pindahkan seluruh isi keranjang ke Orderan saya, lalu buka Belanja
  $("#cpGo").addEventListener("click", function () {
    var n = 0;
    Object.keys(troli).forEach(function (id) {
      n += troli[id];
      keranjang[id] = Math.min((keranjang[id] || 0) + troli[id], 99);
    });
    if (!n) return;
    troli = {};
    ubahTroli();
    ubahKeranjang();
    setCartPanel(false);
    tambahNotif("Isi keranjang dipindahkan ke Orderan saya.", n + " buku", "#belanja", "ok");
    if (location.hash === "#belanja") {
      $(".cart").scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      location.hash = "#belanja";
    }
  });

  function ubahKeranjang() {
    simpan(CART_KEY, keranjang);
    renderKeranjang();
  }

  // Admin mengubah harga di tab lain: perbarui tampilan Belanja
  window.addEventListener("storage", function (e) {
    if (e.key !== HARGA_KEY && e.key !== DISKON_BUKU_KEY) return;
    hargaAdmin = muat(HARGA_KEY, {});
    diskonBuku = muat(DISKON_BUKU_KEY, {});
    produk.forEach(terapkanHarga);
    renderProduk();
    renderKeranjang();
    renderMiniCart();
  });

  // Notifikasi stok: stok jadi 0 => "telah habis", stok kembali ada => "kembali tersedia".
  // Status terakhir disimpan, jadi perubahan saat halaman ini tertutup tetap diberitahukan saat dibuka lagi.
  var STATUS_STOK_KEY = "perpus-stok-status"; // { idBuku: true } buku yang terakhir diketahui habis
  function cekStatusStok() {
    if (!produk) return;
    stok = muat(STOK_KEY, {});
    var lama = muat(STATUS_STOK_KEY, null);
    var baru = {};
    produk.forEach(function (p) { if (stokHabis(p.id)) baru[p.id] = true; });
    simpan(STATUS_STOK_KEY, baru); // simpan dulu supaya tab lain tidak mengirim notifikasi yang sama
    if (lama === null) return; // pertama kali: hanya catat keadaan sekarang
    produk.forEach(function (p) {
      if (baru[p.id] && !lama[p.id]) {
        tambahNotif("Stok belanja buku ini telah habis.", p.judul, "#belanja", "bad", "lonceng");
      } else if (!baru[p.id] && lama[p.id]) {
        tambahNotif("Kabar baik! Stok belanja buku ini kembali tersedia.", p.judul, "#belanja", "ok", "lonceng");
      }
    });
  }

  // Admin mengubah stok di tab lain: perbarui status Habis di Katalog & Belanja
  window.addEventListener("storage", function (e) {
    if (e.key === STOK_PINJAM_KEY) {
      stokPinjam = muat(STOK_PINJAM_KEY, {});
      syncStok();
      cekStatusStokPinjam();
      return;
    }
    if (e.key !== STOK_KEY) return;
    stok = muat(STOK_KEY, {});
    renderProduk();
    cekStatusStok();
  });
  cekStatusStok();

  shopGrid.addEventListener("input", function (e) {
    var k = e.target.closest("textarea[data-kom]");
    if (!k) return;
    var kid = k.getAttribute("data-kom");
    var v = k.value.trim();
    if (v) komentar[kid] = v; else delete komentar[kid];
    simpan(KOMENTAR_KEY, komentar);
    var tb = shopGrid.querySelector('button[data-kom-toggle="' + kid + '"]');
    if (tb) tb.classList.toggle("ada", !!v);
    var kirimBtn = k.closest(".p-kom-box").querySelector(".p-kom-send");
    if (kirimBtn) kirimBtn.disabled = !v;
    renderKeranjang();
  });

  // Tutup semua kolom komentar
  function tutupKomentar() {
    komTerbuka = null;
    $$(".p-kom-box", shopGrid).forEach(function (b) { b.hidden = true; });
    $$("button[data-kom-toggle]", shopGrid).forEach(function (b) {
      b.setAttribute("aria-expanded", "false");
    });
  }

  // Buka kolom komentar satu buku (yang lain otomatis tertutup)
  function bukaKomentar(tombol) {
    tutupKomentar();
    komTerbuka = tombol.getAttribute("data-kom-toggle");
    var box = tombol.closest(".p-card").querySelector(".p-kom-box");
    box.hidden = false;
    tombol.setAttribute("aria-expanded", "true");
    box.querySelector("textarea").focus();
  }

  // Kirim komentar ke admin (muncul di menu Komentar halaman admin)
  function kirimKomentar(id) {
    var p = produkById[id];
    var teks = (komentar[id] || "").trim();
    if (!p || !teks) return;

    var daftar = muat(KOM_ADMIN_KEY, []);
    daftar.unshift({
      id: "k" + Date.now() + Math.floor(Math.random() * 1000),
      bukuId: id,
      judul: p.judul,
      penulis: p.penulis,
      cover: p.cover,
      teks: teks,
      dari: AKUN.mahasiswa.nama, // komentar dari halaman mahasiswa selalu atas nama mahasiswa
      waktu: Date.now(),
      dibaca: false
    });
    simpan(KOM_ADMIN_KEY, daftar.slice(0, 200));

    // komentar sudah terkirim: kosongkan isian
    delete komentar[id];
    simpan(KOMENTAR_KEY, komentar);
    var ta = shopGrid.querySelector('textarea[data-kom="' + id + '"]');
    if (ta) ta.value = "";
    var tb = shopGrid.querySelector('button[data-kom-toggle="' + id + '"]');
    if (tb) tb.classList.remove("ada");
    var kb = shopGrid.querySelector('button[data-kom-kirim="' + id + '"]');
    if (kb) kb.disabled = true;

    tutupKomentar();
    renderKeranjang();
  }

  // Klik di mana pun di luar kolom komentar = kolom komentar tertutup
  document.addEventListener("click", function (e) {
    if (komTerbuka === null) return;
    if (e.target.closest(".p-kom-box, button[data-kom-toggle]")) return;
    tutupKomentar();
  });

  shopGrid.addEventListener("click", function (e) {
    var kt = e.target.closest("button[data-kom-toggle]");
    if (kt) {
      if (komTerbuka === kt.getAttribute("data-kom-toggle")) tutupKomentar();
      else bukaKomentar(kt);
      return;
    }
    var kk = e.target.closest("button[data-kom-kirim]");
    if (kk) {
      kirimKomentar(kk.getAttribute("data-kom-kirim"));
      return;
    }
    var t = e.target.closest("button[data-troli]");
    if (t) {
      if (stokHabis(t.getAttribute("data-troli"))) return;
      var tid = t.getAttribute("data-troli");
      troli[tid] = Math.min((troli[tid] || 0) + 1, 99);
      ubahTroli();
      cartBtn.classList.remove("bump");
      void cartBtn.offsetWidth; // ulangi animasi
      cartBtn.classList.add("bump");
      return;
    }
    var b = e.target.closest("button[data-add]");
    if (!b) return;
    var id = b.getAttribute("data-add");
    if (stokHabis(id)) return;
    keranjang[id] = Math.min((keranjang[id] || 0) + 1, 99, stokSisa(id));
    ubahKeranjang();
    // Kalau kotak Orderan saya belum terlihat di layar (mis. layar kecil: ada di bawah daftar buku), geser ke sana
    geserKeOrderan();
  });

  // Geser ke kotak Orderan saya bila belum terlihat. Setelah geseran halus selesai, posisinya dicek lagi
  // karena gambar sampul yang baru dimuat bisa menggeser tata letak dan membuat geseran berhenti di tengah jalan.
  function geserKeOrderan() {
    var kartu = $(".cart");
    if (!kartu) return;
    var tinggiLayar = window.innerHeight || document.documentElement.clientHeight;
    var r = kartu.getBoundingClientRect();
    if (r.top >= 0 && r.bottom <= tinggiLayar) return; // sudah terlihat
    var kurangGerak = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function ke(halus) {
      var y = kartu.getBoundingClientRect().top + (window.pageYOffset || document.documentElement.scrollTop) - 80; // 80 = tinggi bar atas
      try {
        window.scrollTo({ top: Math.max(0, y), behavior: halus ? "smooth" : "auto" });
      } catch (err) {
        window.scrollTo(0, Math.max(0, y));
      }
    }
    // tunggu tampilan selesai digambar ulang, baru geser
    window.requestAnimationFrame(function () {
      ke(!kurangGerak);
      if (kurangGerak) return;
      setTimeout(function () {
        var t = kartu.getBoundingClientRect().top;
        if (Math.abs(t - 80) > 40) ke(false); // masih meleset: rapikan
      }, 900);
    });
  }

  cartList.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-act]");
    if (!b) return;
    var id = b.getAttribute("data-id");
    var act = b.getAttribute("data-act");
    if (act === "tambah") keranjang[id] = Math.min(keranjang[id] + 1, 99, Math.max(stokSisa(id), 1));
    else if (act === "kurang" && keranjang[id] > 1) keranjang[id]--;
    else delete keranjang[id]; // hapus, atau kurang dari 1
    ubahKeranjang();
  });

  /* ---------- Pembayaran (Cash, QRIS, Virtual Account) ---------- */
  var payModal = $("#payModal");
  var payBody = $("#payBody");
  var metodeTertunda = null;
  // Data rekening yang tampil saat barcode dipindai (ganti sesuai rekening perpustakaan)
  var timerQris = null;
  var tokenQris = 0;
  var REKENING = { bank: "Bank BRI", no: "0123-01-004567-50-3", nama: "Perpustakaan KASTARA" };

  function metodeDipilih() {
    var r = $('input[name="bayar"]:checked');
    return r ? r.value : "Cash";
  }

  function acak(n) {
    var s = "";
    for (var i = 0; i < n; i++) s += Math.floor(Math.random() * 10);
    return s;
  }

  /* ---------- Kartu QRIS (format EMVCo seperti QRIS asli) ---------- */
  var NMID_QRIS = "ID1026541230987";

  function tlv(tag, val) {
    val = String(val);
    return tag + (val.length < 10 ? "0" : "") + val.length + val;
  }

  function crc16(str) {
    var c = 0xFFFF;
    for (var i = 0; i < str.length; i++) {
      c ^= str.charCodeAt(i) << 8;
      for (var j = 0; j < 8; j++) {
        c = (c & 0x8000) ? ((c << 1) ^ 0x1021) & 0xFFFF : (c << 1) & 0xFFFF;
      }
    }
    return ("000" + c.toString(16).toUpperCase()).slice(-4);
  }

  function isiQris(total) {
    var p = tlv("00", "01") + tlv("01", "12") +
      tlv("26", tlv("00", "ID.CO.QRIS.WWW") + tlv("01", NMID_QRIS)) +
      tlv("52", "8220") + tlv("53", "360") + tlv("54", String(total)) +
      tlv("58", "ID") + tlv("59", "PERPUSTAKAAN UIN SAIZU") + tlv("60", "INDONESIA") +
      tlv("62", tlv("05", "REF" + acak(10))) + "6304";
    return p + crc16(p);
  }

  function kartuQris(total, urlSim) {
    var kartu = el("div", "qris");
    kartu.setAttribute("role", "img");
    kartu.setAttribute("aria-label", "Kode QRIS pembayaran " + rupiah(total));
    kartu.appendChild(el("div", "qris-nama", "Perpustakaan KASTARA"));
    kartu.appendChild(el("div", "qris-nmid", "NMID : " + NMID_QRIS));
    kartu.appendChild(el("div", "qris-kode", "A01"));

    var kotak = el("div", "qris-qr");
    var qr = QR.svg(urlSim || isiQris(total));
    if (qr) {
      // buang zona tenang bawaan; ruang putih di sekitarnya sudah ada di gambar dasar
      var w = parseFloat(qr.getAttribute("viewBox").split(" ")[2]);
      qr.setAttribute("viewBox", "4 4 " + (w - 8) + " " + (w - 8));
      qr.setAttribute("aria-hidden", "true");
      kotak.appendChild(qr);
    }
    kartu.appendChild(kotak);
    return kartu;
  }

  // Halaman pembayaran mini (tampilan "Konfirmasi") yang ditanam langsung di dalam barcode,
  // jadi HP bisa membukanya tanpa server dan tanpa jaringan. Dibuat sesingkat mungkin
  // supaya barcode tetap mudah dipindai.
  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }
  function halamanBayarData(total) {
    var h = '<meta name=viewport content=width=device-width><body style="text-align:center;font:18px sans-serif">' +
      '<h3 style=background:#28d;color:#fff;padding:14px;margin:0>Konfirmasi</h3>' +
      '<p>Perpustakaan UIN Saizu<h1>' + rupiah(total) + '</h1>' +
      '<button id=k style=width:90vw;height:50px;font-size:18px;background:#28d;color:#fff;border:0 ' +
      'onclick="k.outerHTML=\'<h3>Berhasil</h3>\'">Bayar</button>';
    return "data:text/html;charset=utf-8," + h.replace(/%/g, "%25").replace(/#/g, "%23");
  }

  function bukaBayar(metode, total) {
    metodeTertunda = metode;
    payBody.innerHTML = "";
    $("#payTotal").textContent = rupiah(total);

    if (metode === "QRIS") {
      $("#payTitle").textContent = "Bayar dengan QRIS";
      $("#paySub").textContent = "Pindai dengan e-wallet atau mobile banking";
      // Isi barcode berupa teks rekening + nominal (tanpa alamat web), jadi tidak butuh jaringan.
      var isiRek = "PEMBAYARAN PERPUSTAKAAN\n" +
        REKENING.bank + "\n" +
        "No. Rekening: " + REKENING.no + "\n" +
        "a.n. " + REKENING.nama + "\n" +
        "Nominal: " + rupiah(total) + "\n" +
        "Ref: " + "QR" + acak(8);
      var tanpaServer = !/^https?:$/.test(location.protocol);
      var dataHal = halamanBayarData(total);
      var kartu = kartuQris(total, tanpaServer ? dataHal : isiRek);
      payBody.appendChild(kartu);
      var info = el("div", "pay-note", "");
      payBody.appendChild(info);

      // Kalau aplikasi dijalankan lewat server.js: barcode berisi alamat halaman bayar
      // (bayar.html: tampilan rekening + tombol Bayar) dan pesanan selesai otomatis setelah dibayar.
      var ref = "QR" + Date.now().toString(36).toUpperCase() + acak(4);
      var tokenIni = ++tokenQris;
      if (/^https?:$/.test(location.protocol) && window.fetch) {
        fetch("/api/info", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (d) {
          if (tokenIni !== tokenQris || metodeTertunda !== "QRIS") return;
          var lokal = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
          var asal = lokal ? "http://" + d.ip + ":" + (location.port || d.port) : location.origin;
          var urlBayar = asal + "/bayar.html?ref=" + encodeURIComponent(ref) + "&total=" + total +
            "&bank=" + encodeURIComponent(REKENING.bank) + "&no=" + encodeURIComponent(REKENING.no) +
            "&nama=" + encodeURIComponent(REKENING.nama);
          payBody.replaceChild(kartuQris(total, urlBayar), kartu);
          $("#btnSudahBayar").hidden = true;
          clearInterval(timerQris);
          timerQris = setInterval(function () {
            fetch("/api/status?ref=" + encodeURIComponent(ref), { cache: "no-store" })
              .then(function (r) { return r.json(); })
              .then(function (st) {
                if (!st.paid || tokenIni !== tokenQris || metodeTertunda !== "QRIS") return;
                tutupBayar();
                selesaikanPesanan("QRIS");
              }).catch(function () {});
          }, 1000);
        }).catch(function () {
          // tanpa server: barcode berisi halaman pembayaran langsung; selesai lewat "Saya sudah bayar"
          if (tokenIni !== tokenQris || metodeTertunda !== "QRIS") return;
          payBody.replaceChild(kartuQris(total, dataHal), kartu);
        });
      }
    } else {
      $("#payTitle").textContent = "Bayar dengan Virtual Account";
      $("#paySub").textContent = "Transfer lewat ATM, mobile banking, atau internet banking";
      var va = "8808" + acak(12);
      var grup = va.replace(/(\d{4})(?=\d)/g, "$1 ");
      payBody.appendChild(el("div", "pay-va-l", "Nomor Virtual Account"));
      payBody.appendChild(el("div", "pay-va", grup));
      var salin = el("button", "btn out pay-copy", "Salin nomor");
      salin.type = "button";
      salin.addEventListener("click", function () {
        function ok() { salin.textContent = "Tersalin"; }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(va).then(ok, function () {});
        }
      });
      payBody.appendChild(salin);
    }

    $("#btnSudahBayar").hidden = false;
    payModal.hidden = false;
    $("#btnSudahBayar").focus();
  }

  function tutupBayar() {
    clearInterval(timerQris);
    timerQris = null;
    tokenQris++;
    payModal.hidden = true;
    metodeTertunda = null;
  }

  function selesaikanPesanan(metode) {
    var n = jumlahItem();
    if (!n) return;
    var subtotal = subtotalHarga();
    var diskon = diskonHarga();
    var pajak = pajakHarga();
    var total = subtotal - diskon + pajak;
    var daftar = Object.keys(keranjang).map(function (id) {
      return { id: id, judul: produkById[id].judul, cover: produkById[id].cover, harga: produkById[id].harga, hargaNormal: produkById[id].hargaNormal, diskon: produkById[id].diskon, jumlah: keranjang[id] };
    });

    // Catat tiap buku yang dibeli ke Riwayat
    // (diskon dibagi rata sesuai porsi harga tiap buku; buku terakhir menyerap selisih pembulatan)
    var waktu = Date.now();
    var idBeli = Object.keys(keranjang);
    var sisaTotal = total;
    idBeli.forEach(function (id, idx) {
      var p = produkById[id];
      var q = keranjang[id];
      var totalBuku = idx === idBeli.length - 1 ? sisaTotal : (subtotal ? Math.round(p.harga * q * total / subtotal) : 0);
      sisaTotal -= totalBuku;
      ubahStok(id, -q); // buku yang dibeli mengurangi stok
      riwayat.unshift({
        judul: p.judul,
        penulis: p.penulis,
        cover: p.cover,
        aksi: "beli",
        jumlah: q,
        total: totalBuku,
        catatan: komentar[id] || "",
        waktu: waktu
      });
      logAdmin({ judul: p.judul, penulis: p.penulis, cover: p.cover, aksi: "beli", id: id, jumlah: q, total: totalBuku, catatan: komentar[id] || "", metode: metode, waktu: waktu });
    });
    riwayat = riwayat.slice(0, 100);
    simpan(HIST_KEY, riwayat);
    renderHistory();

    Object.keys(keranjang).forEach(function (id) { delete komentar[id]; });
    simpan(KOMENTAR_KEY, komentar);
    keranjang = {};
    ubahKeranjang();
    renderProduk();
    tampilBill(daftar, total, waktu, metode, subtotal, diskon, pajak);
  }

  btnCheckout.addEventListener("click", function () {
    if (!jumlahItem()) return;
    if (!tahapBayar) {
      setTahapBayar(true); // klik pertama: buka pilihan metode pembayaran
      return;
    }
    var metode = metodeDipilih();
    if (metode === "Cash") selesaikanPesanan(metode);
    else bukaBayar(metode, totalHarga());
  });

  $("#btnSudahBayar").addEventListener("click", function () {
    var metode = metodeTertunda;
    tutupBayar();
    if (metode) selesaikanPesanan(metode);
  });
  $("#btnBatalBayar").addEventListener("click", tutupBayar);
  payModal.addEventListener("click", function (e) {
    if (e.target === payModal) tutupBayar();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !payModal.hidden) tutupBayar();
  });

  /* ---------- Generator QR code (mandiri, tanpa library; mode byte, koreksi level M) ---------- */
  var QR = (function () {
    var ECC_PER_BLOCK = [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28];
    var NUM_BLOCKS = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49];

    function rawModules(ver) {
      var r = (16 * ver + 128) * ver + 64;
      if (ver >= 2) {
        var na = Math.floor(ver / 7) + 2;
        r -= (25 * na - 10) * na - 55;
        if (ver >= 7) r -= 36;
      }
      return r;
    }
    function dataCodewords(ver) {
      return Math.floor(rawModules(ver) / 8) - ECC_PER_BLOCK[ver] * NUM_BLOCKS[ver];
    }
    function gfMul(x, y) {
      var z = 0;
      for (var i = 7; i >= 0; i--) {
        z = (z << 1) ^ ((z >>> 7) * 0x11d);
        z ^= ((y >>> i) & 1) * x;
      }
      return z;
    }
    function rsDivisor(deg) {
      var res = [], i, j;
      for (i = 0; i < deg; i++) res.push(0);
      res[deg - 1] = 1;
      var root = 1;
      for (i = 0; i < deg; i++) {
        for (j = 0; j < deg; j++) {
          res[j] = gfMul(res[j], root);
          if (j + 1 < deg) res[j] ^= res[j + 1];
        }
        root = gfMul(root, 2);
      }
      return res;
    }
    function rsRemainder(data, div) {
      var res = div.map(function () { return 0; });
      data.forEach(function (b) {
        var f = b ^ res.shift();
        res.push(0);
        div.forEach(function (c, i) { res[i] ^= gfMul(c, f); });
      });
      return res;
    }
    function bit(x, i) {
      return ((x >>> i) & 1) !== 0;
    }

    function buatData(bytes, ver) {
      var bits = [];
      function put(val, len) {
        for (var i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
      }
      put(4, 4);
      put(bytes.length, ver <= 9 ? 8 : 16);
      bytes.forEach(function (b) { put(b, 8); });
      var cap = dataCodewords(ver) * 8;
      put(0, Math.min(4, cap - bits.length));
      put(0, (8 - (bits.length % 8)) % 8);
      var out = [], i;
      for (i = 0; i < bits.length; i += 8) {
        var v = 0;
        for (var k = 0; k < 8; k++) v = (v << 1) | bits[i + k];
        out.push(v);
      }
      for (var pad = 0xec; out.length < cap / 8; pad ^= 0xec ^ 0x11) out.push(pad);
      return out;
    }

    function eccDanInterleave(data, ver) {
      var nb = NUM_BLOCKS[ver], eccLen = ECC_PER_BLOCK[ver];
      var raw = Math.floor(rawModules(ver) / 8);
      var nShort = nb - (raw % nb), shortLen = Math.floor(raw / nb);
      var blocks = [], div = rsDivisor(eccLen), k = 0, i, j;
      for (i = 0; i < nb; i++) {
        var dat = data.slice(k, k + shortLen - eccLen + (i < nShort ? 0 : 1));
        k += dat.length;
        var ecc = rsRemainder(dat, div);
        if (i < nShort) dat.push(0);
        blocks.push(dat.concat(ecc));
      }
      var res = [];
      for (i = 0; i < blocks[0].length; i++) {
        for (j = 0; j < nb; j++) {
          if (i !== shortLen - eccLen || j >= nShort) res.push(blocks[j][i]);
        }
      }
      return res;
    }

    function penalti(m, size) {
      var p = 0, x, y, run, i;
      var A = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0], B = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
      function cocok(line, at, pat) {
        for (var q = 0; q < 11; q++) if ((line[at + q] ? 1 : 0) !== pat[q]) return false;
        return true;
      }
      for (var pass = 0; pass < 2; pass++) {
        for (y = 0; y < size; y++) {
          var line = [];
          for (x = 0; x < size; x++) line.push(pass ? m[x][y] : m[y][x]);
          run = 1;
          for (i = 1; i < size; i++) {
            if (line[i] === line[i - 1]) {
              run++;
              if (run === 5) p += 3;
              else if (run > 5) p++;
            } else run = 1;
          }
          for (i = 0; i + 11 <= size; i++) {
            if (cocok(line, i, A) || cocok(line, i, B)) p += 40;
          }
        }
      }
      var dark = 0;
      for (y = 0; y < size; y++) {
        for (x = 0; x < size; x++) {
          if (m[y][x]) dark++;
          if (x < size - 1 && y < size - 1 && m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) p += 3;
        }
      }
      var total = size * size;
      p += (Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1) * 10;
      return p;
    }

    /* Mengembalikan matriks boolean (true = modul gelap) */
    function buat(teks) {
      var bytes = Array.prototype.slice.call(new TextEncoder().encode(teks));
      var ver = 1;
      while (ver <= 40 && 4 + (ver <= 9 ? 8 : 16) + bytes.length * 8 > dataCodewords(ver) * 8) ver++;
      if (ver > 40) return null;

      var size = ver * 4 + 17, m = [], fn = [], x, y, i;
      for (y = 0; y < size; y++) {
        m.push([]); fn.push([]);
        for (x = 0; x < size; x++) { m[y].push(false); fn[y].push(false); }
      }
      function setFn(x, y, d) { m[y][x] = d; fn[y][x] = true; }

      for (i = 0; i < size; i++) { setFn(6, i, i % 2 === 0); setFn(i, 6, i % 2 === 0); }
      function finder(cx, cy) {
        for (var dy = -4; dy <= 4; dy++) {
          for (var dx = -4; dx <= 4; dx++) {
            var d = Math.max(Math.abs(dx), Math.abs(dy)), xx = cx + dx, yy = cy + dy;
            if (xx >= 0 && xx < size && yy >= 0 && yy < size) setFn(xx, yy, d !== 2 && d !== 4);
          }
        }
      }
      finder(3, 3); finder(size - 4, 3); finder(3, size - 4);

      var pos = [];
      if (ver > 1) {
        var na = Math.floor(ver / 7) + 2;
        var step = ver === 32 ? 26 : Math.ceil((ver * 4 + 4) / (na * 2 - 2)) * 2;
        pos = [6];
        for (var ps = size - 7; pos.length < na; ps -= step) pos.splice(1, 0, ps);
      }
      pos.forEach(function (cy, a) {
        pos.forEach(function (cx, b) {
          if ((a === 0 && b === 0) || (a === 0 && b === pos.length - 1) || (a === pos.length - 1 && b === 0)) return;
          for (var dy = -2; dy <= 2; dy++)
            for (var dx = -2; dx <= 2; dx++) setFn(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        });
      });

      function formatBits(mask) {
        var data = (0 << 3) | mask, rem = data; // level M = 00
        for (var k = 0; k < 10; k++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
        var bits = ((data << 10) | rem) ^ 0x5412;
        for (k = 0; k <= 5; k++) setFn(8, k, bit(bits, k));
        setFn(8, 7, bit(bits, 6)); setFn(8, 8, bit(bits, 7)); setFn(7, 8, bit(bits, 8));
        for (k = 9; k < 15; k++) setFn(14 - k, 8, bit(bits, k));
        for (k = 0; k < 8; k++) setFn(size - 1 - k, 8, bit(bits, k));
        for (k = 8; k < 15; k++) setFn(8, size - 15 + k, bit(bits, k));
        setFn(8, size - 8, true);
      }
      formatBits(0);
      if (ver >= 7) {
        var rem = ver;
        for (i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
        var vb = (ver << 12) | rem;
        for (i = 0; i < 18; i++) {
          var c = bit(vb, i), a = size - 11 + (i % 3), b = Math.floor(i / 3);
          setFn(a, b, c); setFn(b, a, c);
        }
      }

      var cw = eccDanInterleave(buatData(bytes, ver), ver);
      i = 0;
      for (var right = size - 1; right >= 1; right -= 2) {
        if (right === 6) right = 5;
        for (var vert = 0; vert < size; vert++) {
          for (var j = 0; j < 2; j++) {
            var xx = right - j, up = ((right + 1) & 2) === 0, yy = up ? size - 1 - vert : vert;
            if (!fn[yy][xx] && i < cw.length * 8) {
              m[yy][xx] = bit(cw[i >>> 3], 7 - (i & 7));
              i++;
            }
          }
        }
      }

      function mask(mk) {
        for (var yy = 0; yy < size; yy++) {
          for (var xx = 0; xx < size; xx++) {
            var inv;
            switch (mk) {
              case 0: inv = (xx + yy) % 2 === 0; break;
              case 1: inv = yy % 2 === 0; break;
              case 2: inv = xx % 3 === 0; break;
              case 3: inv = (xx + yy) % 3 === 0; break;
              case 4: inv = (Math.floor(xx / 3) + Math.floor(yy / 2)) % 2 === 0; break;
              case 5: inv = ((xx * yy) % 2) + ((xx * yy) % 3) === 0; break;
              case 6: inv = (((xx * yy) % 2) + ((xx * yy) % 3)) % 2 === 0; break;
              default: inv = (((xx + yy) % 2) + ((xx * yy) % 3)) % 2 === 0;
            }
            if (!fn[yy][xx] && inv) m[yy][xx] = !m[yy][xx];
          }
        }
      }
      var best = 0, bestP = Infinity;
      for (var mk = 0; mk < 8; mk++) {
        mask(mk); formatBits(mk);
        var pn = penalti(m, size);
        if (pn < bestP) { bestP = pn; best = mk; }
        mask(mk); // batalkan
      }
      mask(best); formatBits(best);
      return m;
    }

    /* Menggambar sebagai SVG (zona tenang 4 modul) */
    function svg(teks) {
      var m = buat(teks);
      if (!m) return null;
      var n = m.length, q = 4, d = "";
      for (var y = 0; y < n; y++)
        for (var x = 0; x < n; x++)
          if (m[y][x]) d += "M" + (x + q) + "," + (y + q) + "h1v1h-1z";
      var ns = "http://www.w3.org/2000/svg";
      var s = document.createElementNS(ns, "svg");
      s.setAttribute("viewBox", "0 0 " + (n + q * 2) + " " + (n + q * 2));
      s.setAttribute("shape-rendering", "crispEdges");
      s.setAttribute("role", "img");
      s.setAttribute("aria-label", "QR code pesanan");
      var bg = document.createElementNS(ns, "rect");
      bg.setAttribute("width", n + q * 2);
      bg.setAttribute("height", n + q * 2);
      bg.setAttribute("fill", "#ffffff");
      var p = document.createElementNS(ns, "path");
      p.setAttribute("d", d);
      p.setAttribute("fill", "#000000");
      s.appendChild(bg);
      s.appendChild(p);
      return s;
    }

    return { buat: buat, svg: svg };
  })();

  /* ---------- Bill pembelian ---------- */
  var billModal = $("#billModal");
  var billItems = $("#billItems");
  var btnCetak = $("#btnCetak");

  function dua(n) {
    return n < 10 ? "0" + n : String(n);
  }

  /* ---------- Ulasan & rating (muncul di bill setelah bayar) ---------- */
  var ULASAN_KEY = "perpus-ulasan"; // dibaca halaman admin: kotak rating di Dashboard & menu Ulasan

  var ulasanModal = $("#ulasanModal");
  var ulmStars = $("#ulmStars");
  var ulmTeks = $("#ulmTeks");
  var ulmKirim = $("#ulmKirim");
  var antrianUlasan = []; // buku yang baru dikembalikan dan menunggu ulasan
  var ulasanAktif = null;
  var ulmNilai = 0;

  function tampilBintang() {
    $$(".ul-star", ulmStars).forEach(function (b, i) {
      b.classList.toggle("nyala", i < ulmNilai);
      b.setAttribute("aria-pressed", i + 1 === ulmNilai ? "true" : "false");
    });
  }

  for (var bi = 1; bi <= 5; bi++) {
    (function (n) {
      var b = el("button", "ul-star", "\u2605");
      b.type = "button";
      b.setAttribute("aria-label", n + " dari 5 bintang");
      b.addEventListener("click", function () {
        ulmNilai = n;
        ulmKirim.disabled = false;
        tampilBintang();
      });
      ulmStars.appendChild(b);
    })(bi);
  }

  function bukaUlasanBerikut() {
    ulasanAktif = antrianUlasan.shift() || null;
    if (!ulasanAktif) {
      ulasanModal.hidden = true;
      return;
    }
    ulmNilai = 0;
    ulmTeks.value = "";
    ulmKirim.disabled = true;
    tampilBintang();
    $("#ulmJudul").textContent = ulasanAktif.judul;
    $("#ulmPenulis").textContent = ulasanAktif.penulis || "";
    var cv = $("#ulmCover");
    cv.src = ulasanAktif.cover || "";
    cv.alt = "Sampul " + ulasanAktif.judul;
    ulasanModal.hidden = false;
  }

  // Dipanggil otomatis setiap kali sebuah buku selesai dikembalikan
  function mintaUlasan(buku) {
    antrianUlasan.push(buku);
    if (ulasanModal.hidden) bukaUlasanBerikut();
  }

  ulmKirim.addEventListener("click", function () {
    if (!ulasanAktif || !ulmNilai) return;
    var semua = muat(ULASAN_KEY, []);
    semua.unshift({
      uid: "u" + Date.now() + Math.floor(Math.random() * 1000),
      id: ulasanAktif.id,
      judul: ulasanAktif.judul,
      penulis: ulasanAktif.penulis || "",
      cover: ulasanAktif.cover,
      rating: ulmNilai,
      teks: ulmTeks.value.trim(),
      dari: AKUN.mahasiswa.nama, // ulasan dari halaman mahasiswa selalu atas nama mahasiswa
      waktu: Date.now(),
      dibaca: false
    });
    simpan(ULASAN_KEY, semua.slice(0, 200));
    bukaUlasanBerikut();
  });

  $("#ulmNanti").addEventListener("click", bukaUlasanBerikut);

  function tampilBill(daftar, total, waktu, metode, subtotal, diskon, pajak) {
    var d = new Date(waktu);
    $("#billNo").textContent = "BL-" + d.getFullYear() + dua(d.getMonth() + 1) + dua(d.getDate()) +
      "-" + dua(d.getHours()) + dua(d.getMinutes()) + dua(d.getSeconds());
    $("#billTgl").textContent = tgl(waktu);
    $("#billNama").textContent = AKUN.mahasiswa.nama; // pembeli di halaman ini selalu mahasiswa, apa pun akun yang tersimpan di browser
    $("#billBayar").textContent = metode || "Cash";

    var jmlBuku = 0;
    daftar.forEach(function (it) { jmlBuku += it.jumlah; });
    var qr = QR.svg(
      "No. pesanan: " + $("#billNo").textContent + "\n" +
      "Tanggal: " + $("#billTgl").textContent + "\n" +
      "Pembeli: " + $("#billNama").textContent + "\n" +
      "Jumlah buku: " + jmlBuku + "\n" +
      "Pembayaran: " + (metode || "Cash") + "\n" +
      (diskon ? "Diskon (" + DISKON_PERSEN + "%): " + rupiah(diskon) + "\n" + "Pajak (" + PAJAK_PERSEN + "%): " + rupiah(pajak || 0) + "\n" : "") +
      "Total: " + rupiah(total)
    );
    var qrBox = $("#billQr");
    qrBox.innerHTML = "";
    if (qr) qrBox.appendChild(qr);

    billItems.innerHTML = "";
    daftar.forEach(function (it) {
      var tr = document.createElement("tr");
      [it.judul, String(it.jumlah), rupiah(it.harga), rupiah(it.harga * it.jumlah)].forEach(function (t, i) {
        var td = el("td", i === 0 ? "" : "num");
        if (i === 2 && it.diskon) td.appendChild(el("s", "p-normal", rupiah(it.hargaNormal)));
        td.appendChild(document.createTextNode(t));
        tr.appendChild(td);
      });
      billItems.appendChild(tr);
    });
    $("#billDiskon").hidden = !diskon;
    $("#billSubtotal").textContent = rupiah(subtotal || total);
    $("#billDiskonLabel").textContent = "Diskon (" + DISKON_PERSEN + "%)";
    $("#billPajakLabel").textContent = "Pajak (" + PAJAK_PERSEN + "%)";
    $("#billPajakNum").textContent = rupiah(pajak || 0);
    $("#billDiskonNum").textContent = "\u2212" + rupiah(diskon || 0);
    $("#billTotal").textContent = rupiah(total);

    billModal.hidden = false;
    btnCetak.focus();
  }

  function tutupBill() {
    billModal.hidden = true;
  }

  btnCetak.addEventListener("click", function () {
    window.print();
  });
  $("#btnTutupBill").addEventListener("click", tutupBill);
  billModal.addEventListener("click", function (e) {
    if (e.target === billModal) tutupBill(); // klik area gelap di luar bill
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !billModal.hidden) tutupBill();
  });

  renderProduk();
  renderKeranjang();
  renderMiniCart();

  /* =====================================================
      CHAT DENGAN ADMIN + TELEPON & VIDEO CALL
     ===================================================== */
  var SAYA = "anggota";
  var LAWAN = "admin";
  var NAMA_LAWAN = "Admin";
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
    tambahNotif(teks, judul, "#chat", jenis, "lonceng");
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
      chatLog.appendChild(el("div", "chat-empty", "Belum ada pesan. Tulis pesan pertama Anda untuk admin perpustakaan."));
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

  // Perubahan dari halaman admin (tab lain): perbarui chat dan beri tahu pesan baru lewat lonceng
  window.addEventListener("storage", function (e) {
    if ([CHAT_KEY, CHAT_BACA_SAYA, CHAT_BACA_LAWAN, CHAT_TERIMA_LAWAN].indexOf(e.key) === -1) return;
    cekChatBaru();
    renderChat();
  });

  /* ---------- Mulai ---------- */
  filterRows();
})();

/* ===== Lencana angka di menu samping: hilang seketika saat fitur dibuka =====
   Angka yang ditampilkan = jumlah yang BELUM dilihat. Saat menu/halaman fitur
   dibuka, semua yang ada ditandai sudah dilihat; yang datang sesudahnya muncul lagi. */
(function () {
  var KUNCI = "perpus-navlihat-mhs";
  var PETA = {"navChat": "#chat", "navCount": "#belanja"};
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

/* ===== Lencana di menu mahasiswa untuk Katalog, Pinjaman Saya, Denda, dan Riwayat =====
   Muncul saat ada notifikasi baru (dari admin atau sistem) yang tujuannya menu itu,
   dan hilang seketika saat menu tersebut dibuka. */
(function () {
  var NOTIF_KEY = "perpus-notif";
  var KUNCI = "perpus-navlihat-mhs-waktu";
  var MENU = ["#katalog", "#pinjaman", "#denda", "#riwayat"];
  var lihat = {};
  try { lihat = JSON.parse(localStorage.getItem(KUNCI)) || {}; } catch (e) {}

  var badge = {};
  MENU.forEach(function (h) {
    var a = document.querySelector('aside nav a[href="' + h + '"]');
    if (!a) return;
    var b = document.createElement("b");
    b.className = "nav-count";
    b.hidden = true;
    a.appendChild(b);
    badge[h] = b;
    if (lihat[h] === undefined) lihat[h] = Date.now(); // pertama kali: yang lama dianggap sudah dilihat
  });

  function simpanLihat() {
    try { localStorage.setItem(KUNCI, JSON.stringify(lihat)); } catch (e) {}
  }

  var hashLalu = "";
  function segarkan() {
    var daftar = [];
    try { daftar = JSON.parse(localStorage.getItem(NOTIF_KEY)) || []; } catch (e) {}
    var ubah = false;
    MENU.forEach(function (h) {
      var b = badge[h];
      if (!b) return;
      // Riwayat: penolakan yang datang saat halaman sedang terbuka tetap memunculkan badge;
      // badge dianggap dibaca saat halaman dibuka atau saat ditinggalkan.
      var buka = location.hash === h;
      if (h === "#riwayat") {
        if ((buka && hashLalu !== h) || (!buka && hashLalu === h)) { lihat[h] = Date.now(); ubah = true; }
      } else if (buka) { lihat[h] = Date.now(); ubah = true; }
      var n = daftar.filter(function (x) { return x.tujuan === h && x.waktu > lihat[h]; }).length;
      b.hidden = n === 0;
      b.textContent = n > 99 ? "99+" : String(n);
    });
    hashLalu = location.hash;
    if (ubah) simpanLihat();
  }

  window.addEventListener("hashchange", segarkan);
  window.addEventListener("storage", segarkan);
  setInterval(segarkan, 1000); // notifikasi dari tab yang sama tidak memicu event storage
  segarkan();
})();


/* =====================================================================
   Detail buku (tombol titik tiga di pojok kartu katalog, tampilan HP)
   Keterangan tambahan bisa diisi per buku lewat atribut pada baris katalog:
     data-tentang="Penjelasan singkat tentang penulis"
     data-sinopsis="Ringkasan isi buku"
   ===================================================================== */
(function () {
  "use strict";
  var baris = Array.prototype.slice.call(document.querySelectorAll(".row.cat"));
  if (!baris.length) return;

  var NS = "http://www.w3.org/2000/svg";
  var sheet = document.createElement("div");
  sheet.className = "bk-sheet";
  sheet.hidden = true;
  sheet.innerHTML =
    '<div class="bk-back" data-tutup></div>' +
    '<div class="bk-panel" role="dialog" aria-modal="true" aria-labelledby="bkJudul">' +
      '<div class="bk-head">' +
        '<img class="bk-cover" alt="">' +
        '<div class="bk-info">' +
          '<b id="bkJudul"></b>' +
          '<span class="bk-penulis"></span>' +
          '<div class="bk-meta"></div>' +
        '</div>' +
        '<button type="button" class="bk-x" data-tutup aria-label="Tutup">&times;</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(sheet);

  var q = function (s) { return sheet.querySelector(s); };
  var terakhir = null;

  function isi(el, teks) {
    var ada = !!teks;
    el.textContent = ada ? teks : "Keterangan belum tersedia.";
    el.classList.toggle("kosong", !ada);
  }

  function statusBaris(r) {
    var pills = r.querySelectorAll(".st .pill");
    for (var i = 0; i < pills.length; i++) {
      if (pills[i].offsetParent !== null) return pills[i].textContent.trim();
    }
    return "";
  }

  function buka(r, tombol) {
    var img = r.querySelector("img.cover");
    var judul = r.querySelector(".t b");
    var penulis = r.querySelector(".au");
    var fm = r.querySelector(".fm .sr");
    var cover = q(".bk-cover");
    if (img) { cover.src = img.src; cover.hidden = false; } else { cover.hidden = true; }
    q("#bkJudul").textContent = judul ? judul.textContent.trim() : "";
    q(".bk-penulis").textContent = penulis ? penulis.textContent.trim() : "";

    var meta = q(".bk-meta");
    meta.innerHTML = "";
    function chip(t, kelas) {
      if (!t) return;
      var s = document.createElement("span");
      s.className = "bk-chip" + (kelas ? " " + kelas : "");
      s.textContent = t;
      meta.appendChild(s);
    }
    chip(fm ? fm.textContent.trim() : "");
    var rt = r.getAttribute("data-rating");
    if (rt) chip("\u2605 " + rt + "/5", "bk-rt");
    chip(statusBaris(r));


    terakhir = tombol;
    sheet.hidden = false;
    document.documentElement.classList.add("bk-terbuka");
    q(".bk-x").focus();
  }

  function tutup() {
    if (sheet.hidden) return;
    sheet.hidden = true;
    document.documentElement.classList.remove("bk-terbuka");
    if (terakhir) terakhir.focus();
  }

  sheet.addEventListener("click", function (e) {
    if (e.target.closest("[data-tutup]")) tutup();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") tutup();
  });
})();