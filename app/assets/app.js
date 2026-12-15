/* Salinan dari app.js di root repo.
   Kalau mesin undangan diubah di root, salin ulang file ini ke app/assets/.
   Aplikasi PHP memakai file ini supaya folder app/ bisa berdiri sendiri. */

/* ============================================================
   MESIN UNDANGAN
   ------------------------------------------------------------
   File ini menyusun halaman dari isi content.js.
   Kamu tidak perlu mengubah file ini untuk mengganti isi.
   ============================================================ */

(function () {
  "use strict";

  var D = window.UNDANGAN || {};
  var $ = function (sel, root) { return (root || document).querySelector(sel); };

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function has(value) {
    if (value == null) return false;
    if (Array.isArray(value)) return value.length > 0;
    return String(value).trim() !== "";
  }

  function photo(src) {
    return esc(src || "");
  }

  function rule(light) {
    return '<span class="rule' + (light ? " rule--light" : "") + '" aria-hidden="true"><span></span></span>';
  }

  function sectionHead(eyebrow, title) {
    return (
      '<div class="section__head reveal">' +
        '<p class="eyebrow">' + esc(eyebrow) + "</p>" +
        '<h2 class="section__title">' + esc(title) + "</h2>" +
        rule() +
      "</div>"
    );
  }

  /* ---------------- Kepala halaman ---------------- */

  function applyMeta() {
    var meta = D.meta || {};
    if (has(meta.title)) {
      document.title = meta.title;
      var ogTitle = $("#og-title");
      if (ogTitle) ogTitle.setAttribute("content", meta.title);
    }
    if (has(meta.description)) {
      var desc = $("#page-description");
      if (desc) desc.setAttribute("content", meta.description);
      var ogDesc = $("#og-description");
      if (ogDesc) ogDesc.setAttribute("content", meta.description);
    }
  }

  /* ---------------- Layar pembuka ---------------- */

  function renderGate() {
    var cover = D.cover || {};
    var gate = $("#gate");

    if (has(cover.photo)) {
      gate.style.setProperty("--cover-image", 'url("' + photo(cover.photo) + '")');
    }
    $("#gate-eyebrow").textContent = cover.eyebrow || "The Wedding Of";
    $("#gate-names").innerHTML =
      esc(cover.brideNick || "") + " &amp; " + esc(cover.groomNick || "");
    $("#gate-date").textContent = cover.dateText || "";
    $("#open-label").textContent = cover.openLabel || "Buka Undangan";

    var guest = new URLSearchParams(window.location.search).get("to");
    if (has(guest)) {
      var line = document.createElement("p");
      line.className = "gate__to";
      line.innerHTML = "Kepada<br><strong>" + esc(guest) + "</strong>";
      var button = $("#open-button");
      button.parentNode.insertBefore(line, button);
    }
  }

  /* ---------------- Bagian-bagian ---------------- */

  function openingSection() {
    var q = D.quote || {};
    if (!has(q.text)) return "";
    return (
      '<section class="section opening" id="pembuka">' +
        '<div class="section__inner reveal">' +
          '<p class="lead">&ldquo;' + esc(q.text) + '&rdquo;</p>' +
          (has(q.source) ? '<p class="opening__source">' + esc(q.source) + "</p>" : "") +
        "</div>" +
      "</section>"
    );
  }

  function personCard(person, label) {
    if (!person) return "";
    var html =
      '<article class="person reveal">' +
        '<div class="person__photo">' +
          (has(person.photo) ? '<img src="' + photo(person.photo) + '" alt="Foto ' + esc(person.nick || label) + '" loading="lazy" />' : "") +
        "</div>" +
        '<p class="eyebrow">' + esc(label) + "</p>" +
        '<h3 class="person__nick">' + esc(person.nick || "") + "</h3>" +
        (has(person.full) ? '<p class="person__full">' + esc(person.full) + "</p>" : "") +
        (has(person.parents) ? '<p class="person__parents">' + esc(person.parents) + "</p>" : "");

    if (has(person.instagram)) {
      var handle = String(person.instagram).replace(/^@/, "");
      html +=
        '<a class="person__ig" href="https://instagram.com/' + esc(handle) + '" target="_blank" rel="noopener">@' +
        esc(handle) + "</a>";
    }

    return html + "</article>";
  }

  function coupleSection() {
    var c = D.couple || {};
    if (!c.bride && !c.groom) return "";
    return (
      '<section class="section" id="mempelai">' +
        '<div class="section__inner">' +
          sectionHead("Mempelai", "Kedua Mempelai") +
          '<div class="couple">' +
            personCard(c.bride, "Mempelai Wanita") +
            '<div class="amp" aria-hidden="true">&amp;</div>' +
            personCard(c.groom, "Mempelai Pria") +
          "</div>" +
        "</div>" +
      "</section>"
    );
  }

  function countdownSection() {
    var cd = D.countdown || {};
    if (!has(cd.target)) return "";
    return (
      '<section class="section countdown" id="hitung-mundur">' +
        '<div class="section__inner reveal">' +
          '<p class="eyebrow">' + esc(cd.label || "Menuju hari bahagia") + "</p>" +
          '<div class="countdown__grid" id="countdown-grid">' +
            cell("hari", "Hari") + cell("jam", "Jam") + cell("menit", "Menit") + cell("detik", "Detik") +
          "</div>" +
        "</div>" +
      "</section>"
    );
  }

  function cell(key, label) {
    return (
      '<div class="countdown__cell">' +
        '<span class="countdown__num" data-unit="' + key + '">00</span>' +
        '<span class="countdown__label">' + label + "</span>" +
      "</div>"
    );
  }

  function eventsSection() {
    var events = D.events || [];
    if (!events.length) return "";

    var cards = events.map(function (ev) {
      var actions = "";
      if (has(ev.mapsUrl)) {
        actions +=
          '<a class="btn btn--small" href="' + esc(ev.mapsUrl) + '" target="_blank" rel="noopener">Lihat Lokasi</a>';
      }
      if (has(ev.calendarStart) && has(ev.calendarEnd)) {
        actions +=
          '<a class="btn btn--small btn--solid" href="' + calendarLink(ev) + '" target="_blank" rel="noopener">Simpan Tanggal</a>';
      }
      return (
        '<article class="event-card reveal">' +
          '<p class="eyebrow">' + esc(ev.name || "Acara") + "</p>" +
          '<h3 class="event-card__name">' + esc(ev.dateText || "") + "</h3>" +
          (has(ev.timeText) ? '<p class="event-card__when">' + esc(ev.timeText) + "</p>" : "") +
          (has(ev.place) ? '<p class="event-card__place">' + esc(ev.place) + "</p>" : "") +
          (has(ev.address) ? '<p class="event-card__address">' + esc(ev.address) + "</p>" : "") +
          (actions ? '<div class="event-card__actions">' + actions + "</div>" : "") +
        "</article>"
      );
    }).join("");

    return (
      '<section class="section" id="acara">' +
        '<div class="section__inner">' +
          sectionHead("Rangkaian Acara", "Waktu & Tempat") +
          '<div class="events">' + cards + "</div>" +
        "</div>" +
      "</section>"
    );
  }

  function calendarLink(ev) {
    var start = toGoogleDate(ev.calendarStart);
    var end = toGoogleDate(ev.calendarEnd);
    var text = (ev.name || "Acara") + " - " + (D.cover && D.cover.brideNick ? D.cover.brideNick + " & " + D.cover.groomNick : "");
    var details = (D.meta && D.meta.description) || "";
    var location = [ev.place, ev.address].filter(has).join(", ");
    return (
      "https://calendar.google.com/calendar/render?action=TEMPLATE" +
      "&text=" + encodeURIComponent(text) +
      "&dates=" + start + "/" + end +
      "&details=" + encodeURIComponent(details) +
      "&location=" + encodeURIComponent(location)
    );
  }

  function toGoogleDate(value) {
    var d = new Date(value);
    if (isNaN(d.getTime())) return "";
    return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  }

  function storySection() {
    var items = D.story || [];
    if (!items.length) return "";
    var html = items.map(function (item) {
      return (
        '<div class="story__item reveal">' +
          (has(item.date) ? '<p class="story__date">' + esc(item.date) + "</p>" : "") +
          '<h3 class="story__title">' + esc(item.title || "") + "</h3>" +
          '<p class="story__text">' + esc(item.text || "") + "</p>" +
        "</div>"
      );
    }).join("");

    return (
      '<section class="section" id="cerita">' +
        '<div class="section__inner">' +
          sectionHead("Perjalanan Kami", "Cerita Kita") +
          '<div class="story">' + html + "</div>" +
        "</div>" +
      "</section>"
    );
  }

  function gallerySection() {
    var items = D.gallery || [];
    if (!items.length) return "";
    var html = items.map(function (item, index) {
      return (
        '<button class="gallery__item reveal" type="button" data-index="' + index + '" aria-label="Perbesar foto ' + (index + 1) + '">' +
          '<img src="' + photo(item.src) + '" alt="' + esc(item.caption || "Foto " + (index + 1)) + '" loading="lazy" />' +
        "</button>"
      );
    }).join("");

    return (
      '<section class="section" id="galeri">' +
        '<div class="section__inner">' +
          sectionHead("Galeri", "Momen Kami") +
          '<div class="gallery">' + html + "</div>" +
        "</div>" +
      "</section>"
    );
  }

  function giftSection() {
    var gift = D.gift || {};
    var accounts = gift.accounts || [];
    if (!accounts.length && !has(gift.address && gift.address.text)) return "";

    var rows = accounts.map(function (acc) {
      return (
        '<div class="gift-row">' +
          "<div>" +
            '<p class="gift-row__bank">' + esc(acc.bank || "") + "</p>" +
            '<p class="gift-row__number" data-account="' + esc(acc.number || "") + '">' + esc(acc.number || "") + "</p>" +
            '<p class="gift-row__holder">a.n. ' + esc(acc.holder || "") + "</p>" +
          "</div>" +
          '<button class="btn btn--small" type="button" data-copy="' + esc(acc.number || "") + '">Salin</button>' +
        "</div>"
      );
    }).join("");

    var address = "";
    if (gift.address && has(gift.address.text)) {
      address =
        '<div class="gift-address">' +
          "<strong>" + esc(gift.address.label || "Alamat") + "</strong>" +
          esc(gift.address.text) +
          '<div style="margin-top:12px"><button class="btn btn--small" type="button" data-copy="' + esc(gift.address.text) + '">Salin Alamat</button></div>' +
        "</div>";
    }

    return (
      '<section class="section" id="hadiah">' +
        '<div class="section__inner">' +
          sectionHead("Tanda Kasih", "Hadiah") +
          '<div class="gift-card reveal">' +
            (has(gift.note) ? '<p class="body-text">' + esc(gift.note) + "</p>" : "") +
            rows + address +
          "</div>" +
        "</div>" +
      "</section>"
    );
  }

  function rsvpText(template, status, guest) {
    var text = String(template || "Konfirmasi kehadiran: {status}");
    if (text.indexOf("{nama}") !== -1) {
      text = has(guest)
        ? text.replace("{nama}", guest)
        : text.replace(/Halo, saya \{nama\}\.\s*/, "");
    }
    return text.replace("{status}", status).replace(/\{nama\}/g, "").trim();
  }

  function rsvpSection() {
    var rsvp = D.rsvp || {};
    if (!has(rsvp.whatsapp)) return "";
    var number = String(rsvp.whatsapp).replace(/[^0-9]/g, "");
    var options = [
      { status: "Hadir", label: "Saya Akan Hadir" },
      { status: "Tidak hadir", label: "Maaf, Tidak Bisa Hadir" },
      { status: "Masih ragu", label: "Masih Belum Pasti" }
    ];
    var guest = new URLSearchParams(window.location.search).get("to");
    var buttons = options.map(function (opt, index) {
      var text = rsvpText(rsvp.messageTemplate, opt.status, guest);
      var href = "https://wa.me/" + number + "?text=" + encodeURIComponent(text);
      return (
        '<a class="btn' + (index === 0 ? " btn--solid" : "") + '" href="' + href + '" target="_blank" rel="noopener">' +
        esc(opt.label) + "</a>"
      );
    }).join("");

    return (
      '<section class="section" id="rsvp">' +
        '<div class="section__inner">' +
          sectionHead("Konfirmasi", "RSVP") +
          '<div class="reveal center">' +
            (has(rsvp.note) ? '<p class="body-text">' + esc(rsvp.note) + "</p>" : "") +
            '<div class="rsvp-actions">' + buttons + "</div>" +
          "</div>" +
        "</div>" +
      "</section>"
    );
  }

  function closingSection() {
    var c = D.closing || {};
    return (
      '<section class="closing" id="penutup">' +
        '<div class="section__inner reveal">' +
          (has(c.text) ? '<p class="lead">' + esc(c.text) + "</p>" : "") +
          (has(c.thanks) ? '<p class="closing__thanks">' + esc(c.thanks) + "</p>" : "") +
          (has(c.signature) ? '<p class="closing__sign">' + esc(c.signature) + "</p>" : "") +
          '<p class="closing__foot">' + esc((D.cover && D.cover.dateText) || "") + "</p>" +
        "</div>" +
      "</section>"
    );
  }

  /* ---------------- Navigasi ---------------- */

  function renderDock() {
    var items = [
      { id: "mempelai", label: "Mempelai" },
      { id: "acara", label: "Acara" },
      { id: "galeri", label: "Galeri" },
      { id: "hadiah", label: "Hadiah" },
      { id: "rsvp", label: "RSVP" }
    ].filter(function (item) { return document.getElementById(item.id); });

    if (!items.length) return;
    var dock = $("#dock");
    dock.innerHTML = items.map(function (item) {
      return '<a href="#' + item.id + '" data-target="' + item.id + '">' + item.label + "</a>";
    }).join("");
    dock.hidden = false;
  }

  function watchDock() {
    var links = Array.prototype.slice.call(document.querySelectorAll(".dock a"));
    if (!links.length) return;

    var targets = links.map(function (link) {
      return document.getElementById(link.getAttribute("data-target"));
    }).filter(Boolean);

    if (!("IntersectionObserver" in window)) return;

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        links.forEach(function (link) {
          link.classList.toggle("is-active", link.getAttribute("data-target") === entry.target.id);
        });
      });
    }, { rootMargin: "-45% 0px -45% 0px" });

    targets.forEach(function (target) { observer.observe(target); });
  }

  /* ---------------- Animasi ---------------- */

  function watchReveals() {
    var nodes = Array.prototype.slice.call(document.querySelectorAll(".reveal"));
    if (!("IntersectionObserver" in window)) {
      nodes.forEach(function (node) { node.classList.add("is-visible"); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    nodes.forEach(function (node) { observer.observe(node); });
  }

  /* ---------------- Hitung mundur ---------------- */

  function startCountdown() {
    var grid = $("#countdown-grid");
    if (!grid) return;
    var target = new Date((D.countdown || {}).target).getTime();
    if (isNaN(target)) { grid.parentNode.removeChild(grid); return; }

    var nodes = {
      hari: grid.querySelector('[data-unit="hari"]'),
      jam: grid.querySelector('[data-unit="jam"]'),
      menit: grid.querySelector('[data-unit="menit"]'),
      detik: grid.querySelector('[data-unit="detik"]')
    };

    function pad(n) { return n < 10 ? "0" + n : String(n); }

    function tick() {
      var diff = target - Date.now();
      if (diff <= 0) {
        nodes.hari.textContent = "00";
        nodes.jam.textContent = "00";
        nodes.menit.textContent = "00";
        nodes.detik.textContent = "00";
        clearInterval(timer);
        return;
      }
      var seconds = Math.floor(diff / 1000);
      nodes.hari.textContent = pad(Math.floor(seconds / 86400));
      nodes.jam.textContent = pad(Math.floor((seconds % 86400) / 3600));
      nodes.menit.textContent = pad(Math.floor((seconds % 3600) / 60));
      nodes.detik.textContent = pad(seconds % 60);
    }

    tick();
    var timer = setInterval(tick, 1000);
  }

  /* ---------------- Lightbox ---------------- */

  function setupLightbox() {
    var items = D.gallery || [];
    var box = $("#lightbox");
    var img = $("#lightbox-img");
    var caption = $("#lightbox-caption");
    var current = 0;

    function show(index) {
      if (!items.length) return;
      current = (index + items.length) % items.length;
      var item = items[current];
      img.src = item.src;
      img.alt = item.caption || "Foto " + (current + 1);
      caption.textContent = item.caption || "";
      box.hidden = false;
      document.body.classList.add("is-locked");
    }

    function close() {
      box.hidden = true;
      document.body.classList.remove("is-locked");
    }

    document.addEventListener("click", function (event) {
      var trigger = event.target.closest ? event.target.closest(".gallery__item") : null;
      if (trigger) show(parseInt(trigger.getAttribute("data-index"), 10) || 0);
    });

    $("#lightbox-close").addEventListener("click", close);
    $("#lightbox-prev").addEventListener("click", function () { show(current - 1); });
    $("#lightbox-next").addEventListener("click", function () { show(current + 1); });
    box.addEventListener("click", function (event) {
      if (event.target === box) close();
    });
    document.addEventListener("keydown", function (event) {
      if (box.hidden) return;
      if (event.key === "Escape") close();
      if (event.key === "ArrowLeft") show(current - 1);
      if (event.key === "ArrowRight") show(current + 1);
    });
  }

  /* ---------------- Salin teks ---------------- */

  function toast(message) {
    var node = $("#toast");
    node.textContent = message;
    node.classList.add("is-visible");
    clearTimeout(node._timer);
    node._timer = setTimeout(function () { node.classList.remove("is-visible"); }, 2200);
  }

  function copyText(value) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(value);
    }
    return new Promise(function (resolve, reject) {
      try {
        var area = document.createElement("textarea");
        area.value = value;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        document.body.removeChild(area);
        resolve();
      } catch (error) {
        reject(error);
      }
    });
  }

  function setupCopy() {
    document.addEventListener("click", function (event) {
      var button = event.target.closest ? event.target.closest("[data-copy]") : null;
      if (!button) return;
      copyText(button.getAttribute("data-copy")).then(function () {
        toast("Sudah disalin");
      }).catch(function () {
        toast("Gagal menyalin, salin manual ya");
      });
    });
  }

  /* ---------------- Buka undangan ---------------- */

  function setupGate() {
    var gate = $("#gate");
    var button = $("#open-button");

    function open() {
      gate.classList.add("is-open");
      document.body.classList.remove("is-locked");
      setTimeout(function () { gate.style.display = "none"; }, 950);
      watchReveals();
    }

    button.addEventListener("click", open);
  }

  /* ---------------- Jalankan ---------------- */

  function boot() {
    applyMeta();
    renderGate();

    var html = [
      openingSection(),
      coupleSection(),
      countdownSection(),
      eventsSection(),
      storySection(),
      gallerySection(),
      giftSection(),
      rsvpSection(),
      closingSection()
    ].join("");

    $("#app").innerHTML = html;

    renderDock();
    watchDock();
    startCountdown();
    setupLightbox();
    setupCopy();
    setupGate();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
