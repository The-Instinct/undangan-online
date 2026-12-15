/* ============================================================
   SKRIP HALAMAN ADMIN
   ------------------------------------------------------------
   Hanya untuk kenyamanan: menambah/menghapus baris, pratinjau
   foto sebelum diunggah, tombol bikin link Maps, dan peringatan
   kalau ada perubahan belum disimpan. Tanpa JavaScript pun
   form tetap bisa dikirim.
   ============================================================ */

(function () {
  "use strict";

  var form = document.getElementById("editor-form");
  if (!form) return;

  var status = document.getElementById("save-status");
  var dirty = false;
  var counters = {};

  function setStatus(text, isDirty) {
    if (!status) return;
    status.textContent = text;
    status.className = "savebar__status" + (isDirty ? " savebar__status--dirty" : "");
  }

  function markDirty() {
    if (dirty) return;
    dirty = true;
    setStatus("Ada perubahan belum disimpan", true);
  }

  /* ---------------- Baris berulang ---------------- */

  function nextIndex(group) {
    counters[group] = (counters[group] || 0) + 1;
    return 1000 + counters[group];
  }

  function renumber(group) {
    var rows = form.querySelectorAll('[data-group="' + group + '"] .item');
    Array.prototype.forEach.call(rows, function (row, position) {
      var no = row.querySelector(".item__no");
      if (no) no.textContent = "Nomor " + (position + 1);
    });
  }

  form.addEventListener("click", function (event) {
    var add = event.target.closest("[data-add]");
    if (add) {
      event.preventDefault();
      var group = add.getAttribute("data-add");
      var template = document.getElementById("tpl-" + group);
      var list = document.getElementById("rows-" + group);
      if (!template || !list) return;

      var index = nextIndex(group);
      var html = template.innerHTML.replace(/__i__/g, String(index));
      var holder = document.createElement("div");
      holder.innerHTML = html.trim();
      var node = holder.firstElementChild;
      list.appendChild(node);
      renumber(group);
      markDirty();
      var firstInput = node.querySelector("input, textarea, select");
      if (firstInput) firstInput.focus();
      return;
    }

    var remove = event.target.closest("[data-remove]");
    if (remove) {
      event.preventDefault();
      var row = remove.closest(".item");
      if (!row) return;
      var parentGroup = row.getAttribute("data-group");
      row.parentNode.removeChild(row);
      if (parentGroup) renumber(parentGroup);
      markDirty();
    }
  });

  /* ---------------- Pratinjau foto ---------------- */

  form.addEventListener("change", function (event) {
    var input = event.target;
    if (!input.matches || !input.matches('input[type="file"]')) return;
    var box = input.closest(".photo");
    if (!box) return;
    var preview = box.querySelector(".photo__preview");
    if (!preview || !input.files || !input.files[0]) return;

    var file = input.files[0];
    if (!/^image\//.test(file.type)) return;

    var reader = new FileReader();
    reader.onload = function () {
      preview.innerHTML = "";
      preview.style.backgroundImage = "url(\"" + String(reader.result) + "\")";
      preview.style.backgroundSize = "cover";
      preview.style.backgroundPosition = "center";
    };
    reader.readAsDataURL(file);
    markDirty();
  });

  /* ---------------- Bikin link Google Maps ---------------- */

  form.addEventListener("click", function (event) {
    var button = event.target.closest("[data-maps]");
    if (!button) return;
    event.preventDefault();
    var row = button.closest(".item");
    if (!row) return;
    var place = row.querySelector('[name$="[place]"]');
    var address = row.querySelector('[name$="[address]"]');
    var target = row.querySelector('[name$="[mapsUrl]"]');
    if (!target) return;

    var query = [place && place.value, address && address.value]
      .filter(function (part) { return part && part.trim() !== ""; })
      .join(" ")
      .trim();

    if (!query) {
      target.focus();
      return;
    }
    target.value = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(query);
    markDirty();
  });

  /* ---------------- Perubahan & peringatan tutup halaman ---------------- */

  form.addEventListener("input", markDirty);
  form.addEventListener("change", markDirty);

  form.addEventListener("submit", function () {
    dirty = false;
    setStatus("Menyimpan...", false);
  });

  window.addEventListener("beforeunload", function (event) {
    if (!dirty) return;
    event.preventDefault();
    event.returnValue = "";
  });

  /* ---------------- Hitungan karakter ---------------- */

  Array.prototype.forEach.call(form.querySelectorAll("[data-counter]"), function (input) {
    var target = document.getElementById(input.getAttribute("data-counter"));
    if (!target) return;
    var update = function () {
      target.textContent = input.value.length + " karakter";
    };
    input.addEventListener("input", update);
    update();
  });
})();
