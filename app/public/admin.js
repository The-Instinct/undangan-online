/* ============================================================
   HALAMAN ADMIN UNDANGAN
   ------------------------------------------------------------
   Semua isi undangan disimpan di database SQLite dan diubah
   lewat halaman ini. Tidak ada file yang perlu diedit manual.
   ============================================================ */

(function () {
  "use strict";

  var state = { doc: null, dirty: false, meta: null, saving: false };

  var TZ_LIST = [
    ["+07:00", "WIB (UTC+7)"],
    ["+08:00", "WITA (UTC+8)"],
    ["+09:00", "WIT (UTC+9)"],
    ["+00:00", "UTC"]
  ];

  /* ---------------- Utilitas ---------------- */

  function $(selector, root) {
    return (root || document).querySelector(selector);
  }

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (key) {
        var value = attrs[key];
        if (value == null || value === false) return;
        if (key === "class") node.className = value;
        else if (key === "text") node.textContent = value;
        else if (key === "value") node.value = value;
        else if (key.slice(0, 2) === "on") node.addEventListener(key.slice(2), value);
        else if (value === true) node.setAttribute(key, "");
        else node.setAttribute(key, value);
      });
    }
    (children || []).forEach(function (child) {
      if (child == null || child === false) return;
      node.append(child.nodeType ? child : document.createTextNode(String(child)));
    });
    return node;
  }

  function api(path, options) {
    var opts = options || {};
    return fetch(path, {
      method: opts.method || "GET",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: opts.body
    }).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (body) {
        if (!response.ok) throw new Error(body.error || "Gagal (" + response.status + ")");
        return body;
      });
    });
  }

  function toast(message) {
    var node = $("#toast");
    node.textContent = message;
    node.hidden = false;
    requestAnimationFrame(function () { node.classList.add("is-visible"); });
    clearTimeout(node._timer);
    node._timer = setTimeout(function () {
      node.classList.remove("is-visible");
      setTimeout(function () { node.hidden = true; }, 250);
    }, 2400);
  }

  function markDirty() {
    state.dirty = true;
    setStatus("Ada perubahan belum disimpan", "dirty");
  }

  function setStatus(text, kind) {
    var node = $("#save-status");
    node.textContent = text;
    node.className = "savebar__status" + (kind ? " savebar__status--" + kind : "");
  }

  function timeNow() {
    return new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
  }

  /* ---------------- Pembangun field ---------------- */

  function field(labelText, control, hintText) {
    return el("label", { class: "field" }, [
      el("span", { class: "field__label", text: labelText }),
      control,
      hintText ? el("p", { class: "field__hint", text: hintText }) : null
    ]);
  }

  function bind(target, key, options) {
    var opts = options || {};
    var control;
    if (opts.multiline) {
      control = el("textarea", { rows: opts.rows || 3, placeholder: opts.placeholder || "" });
    } else {
      control = el("input", {
        type: opts.type || "text",
        placeholder: opts.placeholder || "",
        inputmode: opts.inputmode || null,
        autocomplete: opts.autocomplete || "off"
      });
    }
    control.value = target[key] == null ? "" : String(target[key]);
    control.addEventListener("input", function () {
      target[key] = control.value;
      markDirty();
    });
    return control;
  }

  function fieldBound(target, key, labelText, options) {
    var opts = options || {};
    return field(labelText, bind(target, key, opts), opts.hint);
  }

  /* ---------------- Tanggal & jam ---------------- */

  function splitDateTime(value) {
    var match = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(:\d{2})?([+-]\d{2}:\d{2}|Z)$/.exec(String(value || ""));
    if (!match) return { date: "", time: "", tz: "+07:00" };
    return { date: match[1], time: match[2], tz: match[4] === "Z" ? "+00:00" : match[4] };
  }

  function joinDateTime(date, time, tz) {
    if (!date || !time) return "";
    return date + "T" + (time.length === 5 ? time + ":00" : time) + tz;
  }

  function dateTimeField(target, key, labelText, hintText) {
    var parts = splitDateTime(target[key]);
    var dateInput = el("input", { type: "date", value: parts.date });
    var timeInput = el("input", { type: "time", value: parts.time });
    var tzSelect = el("select");
    var preview = el("p", { class: "field__hint" });

    var known = TZ_LIST.some(function (pair) { return pair[0] === parts.tz; });
    var list = known ? TZ_LIST : TZ_LIST.concat([[parts.tz, "UTC" + parts.tz]]);
    list.forEach(function (pair) {
      tzSelect.append(el("option", { value: pair[0], text: pair[1], selected: pair[0] === parts.tz }));
    });

    function sync() {
      target[key] = joinDateTime(dateInput.value, timeInput.value, tzSelect.value);
      preview.textContent = target[key] ? "Tersimpan sebagai: " + target[key] : "Tanggal dan jam belum lengkap.";
      markDirty();
    }
    dateInput.addEventListener("change", sync);
    timeInput.addEventListener("change", sync);
    tzSelect.addEventListener("change", sync);
    preview.textContent = target[key] ? "Tersimpan sebagai: " + target[key] : "Tanggal dan jam belum lengkap.";

    return el("div", { class: "field" }, [
      el("span", { class: "field__label", text: labelText }),
      el("div", { class: "row row--3" }, [
        el("label", { class: "field" }, [el("span", { class: "field__hint", text: "Tanggal" }), dateInput]),
        el("label", { class: "field" }, [el("span", { class: "field__hint", text: "Jam" }), timeInput]),
        el("label", { class: "field" }, [el("span", { class: "field__hint", text: "Zona waktu" }), tzSelect])
      ]),
      hintText ? el("p", { class: "field__hint", text: hintText }) : null,
      preview
    ]);
  }

  /* ---------------- Foto ---------------- */

  function resolvePhoto(path) {
    if (!path) return "";
    if (/^https?:\/\//i.test(path)) return path;
    return "/" + String(path).replace(/^\/+/, "");
  }

  function prepareImage(file) {
    return new Promise(function (resolve, reject) {
      if (!file.type || file.type.indexOf("image/") !== 0) {
        reject(new Error("File bukan gambar."));
        return;
      }
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error("Gagal membaca file.")); };
      reader.onload = function () {
        var image = new Image();
        image.onerror = function () {
          reject(new Error("Format foto tidak bisa dibaca browser. Simpan sebagai JPG atau PNG dulu."));
        };
        image.onload = function () {
          var max = 1600;
          var scale = Math.min(1, max / Math.max(image.width, image.height));
          var canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(image.width * scale));
          canvas.height = Math.max(1, Math.round(image.height * scale));
          var context = canvas.getContext("2d");
          context.fillStyle = "#ffffff";
          context.fillRect(0, 0, canvas.width, canvas.height);
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", 0.85));
        };
        image.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function photoField(target, key, labelText) {
    var image = el("img", { class: "photo__preview", alt: "" });
    var box = el("div", { class: "photo__preview photo__preview--empty" });
    var status = el("span", { class: "photo__status" });

    function render() {
      var value = target[key];
      box.className = "photo__preview";
      box.innerHTML = "";
      if (value) {
        image.src = resolvePhoto(value);
        box.append(image);
      } else {
        box.className = "photo__preview photo__preview--empty";
        box.append(document.createTextNode("Belum ada"));
      }
    }

    var pathInput = bind(target, key, { placeholder: "photo-cover.jpg" });
    pathInput.addEventListener("input", render);

    var fileInput = el("input", { type: "file", accept: "image/*", style: "display:none" });

    fileInput.addEventListener("change", function () {
      var file = fileInput.files && fileInput.files[0];
      if (!file) return;
      status.className = "photo__status";
      status.textContent = "Menyiapkan foto...";
      prepareImage(file)
        .then(function (dataUrl) {
          status.textContent = "Mengunggah...";
          return api("/api/upload", { method: "POST", body: JSON.stringify({ dataUrl: dataUrl }) });
        })
        .then(function (result) {
          target[key] = result.path;
          pathInput.value = result.path;
          render();
          markDirty();
          status.className = "photo__status photo__status--ok";
          status.textContent = "Foto siap (" + Math.round(result.bytes / 1024) + " KB). Tekan Simpan.";
        })
        .catch(function (error) {
          status.className = "photo__status photo__status--err";
          status.textContent = error.message;
        })
        .then(function () { fileInput.value = ""; });
    });

    var pickButton = el("button", {
      class: "btn btn--small", type: "button",
      onclick: function () { fileInput.click(); }
    }, ["Pilih foto"]);

    render();

    return el("div", { class: "field" }, [
      el("span", { class: "field__label", text: labelText }),
      el("div", { class: "photo" }, [
        box,
        el("div", { class: "photo__body" }, [
          el("div", { class: "photo__actions" }, [pickButton, status]),
          pathInput,
          el("p", { class: "field__hint", text: "Foto dikecilkan otomatis ke sisi terpanjang 1600 px." })
        ])
      ]),
      fileInput
    ]);
  }

  /* ---------------- Daftar berulang ---------------- */

  function repeater(options) {
    var wrap = el("div", { class: "repeater" });

    function render() {
      wrap.innerHTML = "";
      var list = options.getList();
      if (!list.length) {
        wrap.append(el("p", { class: "empty", text: options.emptyText || "Belum ada isi." }));
      }
      list.forEach(function (item, index) {
        var card = el("div", { class: "item" });
        card.append(
          el("div", { class: "item__head" }, [
            el("span", { class: "item__no", text: options.label + " " + (index + 1) }),
            el("div", { class: "item__tools" }, [
              el("button", { class: "btn btn--small", type: "button", onclick: function () { move(index, -1); } }, ["\u2191"]),
              el("button", { class: "btn btn--small", type: "button", onclick: function () { move(index, 1); } }, ["\u2193"]),
              el("button", { class: "btn btn--small btn--danger", type: "button", onclick: function () { remove(index); } }, ["Hapus"])
            ])
          ])
        );
        card.append(options.renderItem(item, index));
        wrap.append(card);
      });
      wrap.append(
        el("button", {
          class: "btn btn--add", type: "button",
          onclick: function () {
            var list = options.getList();
            list.push(options.createEmpty());
            options.setList(list);
            markDirty();
            render();
          }
        }, ["+ " + options.addLabel])
      );
    }

    function move(index, direction) {
      var list = options.getList();
      var next = index + direction;
      if (next < 0 || next >= list.length) return;
      var moved = list.splice(index, 1)[0];
      list.splice(next, 0, moved);
      options.setList(list);
      markDirty();
      render();
    }

    function remove(index) {
      var list = options.getList();
      if (!window.confirm("Hapus " + options.label.toLowerCase() + " ini?")) return;
      list.splice(index, 1);
      options.setList(list);
      markDirty();
      render();
    }

    render();
    return wrap;
  }

  /* ---------------- Bagian-bagian ---------------- */

  function sectionCard(id, title, hint, open) {
    var body = el("div", { class: "card__body" });
    var details = el("details", { class: "card", id: id }, [
      el("summary", {}, [
        el("span", { text: title }),
        hint ? el("span", { class: "card__hint", text: hint }) : null
      ]),
      body
    ]);
    details.open = !!open;
    return { details: details, body: body };
  }

  function sectionInfo() {
    var doc = state.doc;
    var card = sectionCard("sec-info", "Info halaman", "judul tab & preview link");
    card.body.append(
      fieldBound(doc.meta, "title", "Judul tab browser", {
        placeholder: "Alya & Raka - Undangan Pernikahan",
        hint: "Tampil di tab browser dan saat link dibagikan."
      }),
      fieldBound(doc.meta, "description", "Deskripsi singkat", {
        multiline: true, rows: 2,
        placeholder: "Kami mengundang Anda untuk berbagi kebahagiaan di hari pernikahan kami."
      })
    );
    return card.details;
  }

  function sectionCover() {
    var doc = state.doc;
    var card = sectionCard("sec-cover", "Layar pembuka", "nama & foto utama", true);
    card.body.append(
      el("div", { class: "row row--2" }, [
        fieldBound(doc.cover, "brideNick", "Nama panggilan mempelai wanita", { placeholder: "Alya" }),
        fieldBound(doc.cover, "groomNick", "Nama panggilan mempelai pria", { placeholder: "Raka" })
      ]),
      fieldBound(doc.cover, "eyebrow", "Tulisan kecil di atas nama", { placeholder: "The Wedding Of" }),
      fieldBound(doc.cover, "dateText", "Tanggal di layar pembuka", { placeholder: "Sabtu, 20 Maret 2027" }),
      fieldBound(doc.cover, "openLabel", "Tulisan tombol", { placeholder: "Buka Undangan" }),
      photoField(doc.cover, "photo", "Foto latar layar pembuka")
    );
    return card.details;
  }

  function sectionQuote() {
    var doc = state.doc;
    var card = sectionCard("sec-quote", "Kutipan pembuka", "ayat atau kata pembuka");
    card.body.append(
      fieldBound(doc.quote, "text", "Isi kutipan", { multiline: true, rows: 4 }),
      fieldBound(doc.quote, "source", "Sumber kutipan", { placeholder: "Q.S. Ar-Rum: 21" })
    );
    return card.details;
  }

  function personGroup(person, title) {
    return el("div", { class: "group" }, [
      el("p", { class: "group__title", text: title }),
      el("div", { class: "row row--2" }, [
        fieldBound(person, "nick", "Nama panggilan"),
        fieldBound(person, "full", "Nama lengkap & gelar")
      ]),
      fieldBound(person, "parents", "Orang tua", { multiline: true, rows: 2 }),
      fieldBound(person, "instagram", "Instagram (tanpa @)", { placeholder: "kosongkan kalau tidak perlu" }),
      photoField(person, "photo", "Foto")
    ]);
  }

  function sectionCouple() {
    var doc = state.doc;
    var card = sectionCard("sec-couple", "Mempelai", "nama lengkap, orang tua, foto");
    card.body.append(
      personGroup(doc.couple.bride, "Mempelai wanita"),
      personGroup(doc.couple.groom, "Mempelai pria")
    );
    return card.details;
  }

  function sectionCountdown() {
    var doc = state.doc;
    var card = sectionCard("sec-countdown", "Hitung mundur", "waktu acara utama");
    card.body.append(
      dateTimeField(doc.countdown, "target", "Hitung mundur menuju", "Biasanya jam mulai akad atau resepsi."),
      fieldBound(doc.countdown, "label", "Tulisan di atas angka", { placeholder: "Menuju hari bahagia" })
    );
    return card.details;
  }

  function eventItem(event) {
    var wrap = el("div", { class: "field" });
    var mapsInput = bind(event, "mapsUrl", { type: "url", placeholder: "https://maps.app.goo.gl/..." });

    var mapsButton = el("button", {
      class: "btn btn--small", type: "button",
      onclick: function () {
        var query = [event.place, event.address].filter(Boolean).join(" ").trim();
        if (!query) { toast("Isi nama tempat atau alamat dulu."); return; }
        event.mapsUrl = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(query);
        mapsInput.value = event.mapsUrl;
        markDirty();
        toast("Link lokasi dibuat.");
      }
    }, ["Buat dari tempat & alamat"]);

    wrap.append(
      el("div", { class: "row row--2" }, [
        fieldBound(event, "name", "Nama acara", { placeholder: "Akad Nikah" }),
        fieldBound(event, "dateText", "Tanggal (teks)", { placeholder: "Sabtu, 20 Maret 2027" })
      ]),
      fieldBound(event, "timeText", "Jam (teks)", { placeholder: "08.00 - 10.00 WIB" }),
      fieldBound(event, "place", "Nama tempat", { placeholder: "Masjid Al-Ikhlas" }),
      fieldBound(event, "address", "Alamat lengkap", { multiline: true, rows: 2 }),
      el("div", { class: "field" }, [
        el("span", { class: "field__label", text: "Link lokasi (Google Maps)" }),
        mapsInput,
        el("div", { class: "photo__actions" }, [mapsButton])
      ]),
      dateTimeField(event, "calendarStart", "Mulai (untuk Simpan Tanggal)"),
      dateTimeField(event, "calendarEnd", "Selesai (untuk Simpan Tanggal)")
    );
    return wrap;
  }

  function sectionEvents() {
    var card = sectionCard("sec-events", "Acara", "akad, resepsi, dan lainnya");
    card.body.append(
      repeater({
        getList: function () { return state.doc.events; },
        setList: function (list) { state.doc.events = list; },
        label: "Acara",
        addLabel: "Tambah acara",
        emptyText: "Belum ada acara.",
        createEmpty: function () {
          return { name: "", dateText: "", timeText: "", place: "", address: "", mapsUrl: "", calendarStart: "", calendarEnd: "" };
        },
        renderItem: eventItem
      })
    );
    return card.details;
  }

  function sectionStory() {
    var card = sectionCard("sec-story", "Cerita kita", "perjalanan hubungan");
    card.body.append(
      repeater({
        getList: function () { return state.doc.story; },
        setList: function (list) { state.doc.story = list; },
        label: "Cerita",
        addLabel: "Tambah cerita",
        emptyText: "Belum ada cerita. Bagian ini tidak tampil kalau kosong.",
        createEmpty: function () { return { date: "", title: "", text: "" }; },
        renderItem: function (item) {
          return el("div", { class: "field" }, [
            el("div", { class: "row row--2" }, [
              fieldBound(item, "date", "Tahun / tanggal", { placeholder: "2019" }),
              fieldBound(item, "title", "Judul", { placeholder: "Pertama Bertemu" })
            ]),
            fieldBound(item, "text", "Cerita", { multiline: true, rows: 3 })
          ]);
        }
      })
    );
    return card.details;
  }

  function sectionGallery() {
    var card = sectionCard("sec-gallery", "Galeri foto", "maksimal 40 foto");
    card.body.append(
      repeater({
        getList: function () { return state.doc.gallery; },
        setList: function (list) { state.doc.gallery = list; },
        label: "Foto",
        addLabel: "Tambah foto",
        emptyText: "Belum ada foto.",
        createEmpty: function () { return { src: "", caption: "" }; },
        renderItem: function (item, index) {
          return el("div", { class: "field" }, [
            photoField(item, "src", "Berkas foto"),
            fieldBound(item, "caption", "Keterangan foto", { placeholder: "Momen pertama" })
          ]);
        }
      })
    );
    return card.details;
  }

  function sectionGift() {
    var doc = state.doc;
    var card = sectionCard("sec-gift", "Hadiah", "rekening & alamat");
    card.body.append(
      fieldBound(doc.gift, "note", "Kalimat pembuka", { multiline: true, rows: 3 }),
      el("div", { class: "group" }, [
        el("p", { class: "group__title", text: "Rekening" }),
        repeater({
          getList: function () { return state.doc.gift.accounts; },
          setList: function (list) { state.doc.gift.accounts = list; },
          label: "Rekening",
          addLabel: "Tambah rekening",
          emptyText: "Belum ada rekening.",
          createEmpty: function () { return { bank: "", number: "", holder: "" }; },
          renderItem: function (account) {
            return el("div", { class: "field" }, [
              el("div", { class: "row row--2" }, [
                fieldBound(account, "bank", "Bank / e-wallet", { placeholder: "BCA" }),
                fieldBound(account, "number", "Nomor rekening", { inputmode: "numeric" })
              ]),
              fieldBound(account, "holder", "Atas nama", { placeholder: "Alya Rahmadani" })
            ]);
          }
        })
      ]),
      el("div", { class: "group" }, [
        el("p", { class: "group__title", text: "Alamat kirim hadiah" }),
        fieldBound(doc.gift.address, "label", "Judul", { placeholder: "Kirim hadiah ke alamat" }),
        fieldBound(doc.gift.address, "text", "Alamat", { multiline: true, rows: 2 })
      ])
    );
    return card.details;
  }

  function sectionRsvp() {
    var doc = state.doc;
    var card = sectionCard("sec-rsvp", "RSVP", "konfirmasi lewat WhatsApp");
    card.body.append(
      fieldBound(doc.rsvp, "whatsapp", "Nomor WhatsApp", {
        inputmode: "numeric",
        placeholder: "6281234567890",
        hint: "Format internasional tanpa tanda plus: 62 di depan, tanpa angka 0."
      }),
      fieldBound(doc.rsvp, "note", "Kalimat pengantar", { multiline: true, rows: 3 }),
      fieldBound(doc.rsvp, "messageTemplate", "Isi pesan WhatsApp", {
        multiline: true, rows: 3,
        hint: "Pakai {nama} untuk nama tamu dan {status} untuk pilihan kehadiran."
      })
    );
    return card.details;
  }

  function sectionClosing() {
    var doc = state.doc;
    var card = sectionCard("sec-closing", "Penutup", "kalimat terakhir");
    card.body.append(
      fieldBound(doc.closing, "text", "Kalimat penutup", { multiline: true, rows: 3 }),
      el("div", { class: "row row--2" }, [
        fieldBound(doc.closing, "thanks", "Ucapan terima kasih", { placeholder: "Terima kasih" }),
        fieldBound(doc.closing, "signature", "Nama di tanda tangan", { placeholder: "Alya & Raka" })
      ])
    );
    return card.details;
  }

  function sectionPublish() {
    var card = sectionCard("sec-publish", "Terbitkan & pratinjau", "content.js & link tamu");
    var result = el("p", { class: "field__hint" });

    var writeButton = el("button", {
      class: "btn btn--small", type: "button",
      onclick: function () {
        writeButton.disabled = true;
        result.textContent = "Menulis content.js...";
        api("/api/export", { method: "POST" })
          .then(function (response) {
            result.textContent = "content.js ditulis ke " + response.path + " (" + response.bytes + " byte).";
            toast("content.js diperbarui.");
          })
          .catch(function (error) { result.textContent = error.message; })
          .then(function () { writeButton.disabled = false; });
      }
    }, ["Tulis content.js ke folder situs"]);

    var downloadLink = el("a", { class: "btn btn--small", href: "/api/export" }, ["Unduh content.js"]);

    var guestInput = el("input", { type: "text", placeholder: "Nama tamu" });
    var previewLink = el("a", { class: "btn btn--small", href: "/", target: "_blank", rel: "noopener" }, ["Buka undangan"]);
    guestInput.addEventListener("input", function () {
      var name = guestInput.value.trim();
      previewLink.href = name ? "/?to=" + encodeURIComponent(name) : "/";
    });

    card.body.append(
      el("p", {
        class: "note",
        text: "Situs yang dibuka lewat aplikasi ini selalu memakai isi terbaru dari database. Tombol di bawah menulis ulang file content.js supaya situs statis (GitHub Pages) ikut berubah setelah kamu commit dan push."
      }),
      el("div", { class: "publish-actions" }, [writeButton, downloadLink]),
      result,
      el("div", { class: "group" }, [
        el("p", { class: "group__title", text: "Pratinjau dengan nama tamu" }),
        el("div", { class: "row row--2" }, [guestInput, previewLink]),
        el("p", { class: "field__hint", text: "Nama tamu muncul di layar pembuka dan di pesan WhatsApp RSVP." })
      ])
    );
    return card.details;
  }

  /* ---------------- Render ---------------- */

  function renderSections() {
    var host = $("#sections");
    host.innerHTML = "";
    [
      sectionCover,
      sectionInfo,
      sectionCouple,
      sectionCountdown,
      sectionEvents,
      sectionStory,
      sectionGallery,
      sectionGift,
      sectionRsvp,
      sectionQuote,
      sectionClosing,
      sectionPublish
    ].forEach(function (build) {
      host.append(build());
    });
  }

  function renderPaths(meta) {
    var host = $("#paths");
    host.innerHTML = "";
    var rows = [
      ["Folder situs", meta.siteDir],
      ["File database", meta.dbFile],
      ["Folder foto", meta.uploadDir]
    ];
    rows.forEach(function (row) {
      host.append(el("div", {}, [
        el("span", { text: row[0] + ": " }),
        el("code", { text: row[1] })
      ]));
    });
    if (meta.stats && meta.stats.updatedAt) {
      host.append(el("div", {}, [
        "Terakhir disimpan: " + new Date(meta.stats.updatedAt).toLocaleString("id-ID")
      ]));
    }
  }

  /* ---------------- Simpan / batalkan ---------------- */

  function save() {
    if (state.saving) return;
    state.saving = true;
    $("#save-button").disabled = true;
    setStatus("Menyimpan...");

    api("/api/data", { method: "POST", body: JSON.stringify({ doc: state.doc }) })
      .then(function (response) {
        state.doc = response.doc;
        state.dirty = false;
        state.meta = Object.assign({}, state.meta, { stats: response.stats });
        renderPaths(state.meta);
        setStatus("Tersimpan " + timeNow(), "saved");
        toast("Perubahan tersimpan.");
      })
      .catch(function (error) {
        setStatus("Gagal menyimpan: " + error.message, "dirty");
        toast(error.message);
      })
      .then(function () {
        state.saving = false;
        $("#save-button").disabled = false;
      });
  }

  function reload() {
    return api("/api/data").then(function (response) {
      state.doc = response.doc;
      state.dirty = false;
      renderSections();
      setStatus("Isi dimuat ulang", "saved");
    });
  }

  function revert() {
    if (state.dirty && !window.confirm("Batalkan semua perubahan yang belum disimpan?")) return;
    reload().catch(function (error) { toast(error.message); });
  }

  /* ---------------- Masuk / keluar ---------------- */

  function showApp() {
    $("#login-view").hidden = true;
    $("#app-view").hidden = false;
  }

  function showLogin() {
    $("#app-view").hidden = true;
    $("#login-view").hidden = false;
    var input = $("#password");
    input.value = "";
    input.focus();
  }

  function loadAll() {
    return api("/api/session").then(function (session) {
      if (!session.authed) {
        showLogin();
        return;
      }
      state.meta = session;
      return api("/api/data").then(function (response) {
        state.doc = response.doc;
        state.meta = Object.assign({}, session, { stats: response.stats });
        showApp();
        renderSections();
        renderPaths(state.meta);
        setStatus("Belum ada perubahan");
      });
    });
  }

  function setupLogin() {
    var form = $("#login-form");
    var button = $("#login-button");
    var error = $("#login-error");

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      button.disabled = true;
      error.hidden = true;
      api("/api/login", {
        method: "POST",
        body: JSON.stringify({ password: $("#password").value })
      })
        .then(function () { return loadAll(); })
        .catch(function (failure) {
          error.textContent = failure.message;
          error.hidden = false;
          button.disabled = false;
        })
        .then(function () { button.disabled = false; });
    });
  }

  function setupShell() {
    $("#save-button").addEventListener("click", save);
    $("#revert-button").addEventListener("click", revert);
    $("#logout-button").addEventListener("click", function () {
      if (state.dirty && !window.confirm("Ada perubahan belum disimpan. Keluar tetap?")) return;
      api("/api/logout", { method: "POST" }).then(function () {
        state.dirty = false;
        showLogin();
      });
    });

    window.addEventListener("beforeunload", function (event) {
      if (!state.dirty) return;
      event.preventDefault();
      event.returnValue = "";
    });

    document.addEventListener("keydown", function (event) {
      if ((event.ctrlKey || event.metaKey) && event.key === "s") {
        event.preventDefault();
        if (!state.doc) return;
        save();
      }
    });
  }

  setupLogin();
  setupShell();
  loadAll().catch(function (error) {
    toast(error.message);
    showLogin();
  });
})();
