'use strict';

/* Pembersih data: memastikan semua nilai yang masuk ke database
   berupa teks yang aman dan tidak berlebihan panjangnya. */

var LIMITS = {
  short: 200,
  medium: 600,
  long: 4000,
  list: 40
};

function str(value, max) {
  if (value == null) return '';
  var text = String(value).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  return text.slice(0, max || LIMITS.medium);
}

function line(value, max) {
  return str(value, max || LIMITS.short).replace(/\n+/g, ' ').trim();
}

/* Path foto boleh berupa nama file di folder situs, folder uploads/,
   atau URL http(s) penuh. Selain itu dikosongkan. */
function photo(value) {
  var text = str(value, 300).trim();
  if (!text) return '';
  if (/^https?:\/\/[^\s]+$/i.test(text)) return text;
  if (text.indexOf('..') !== -1) return '';
  if (!/^[A-Za-z0-9._\/-]+$/.test(text)) return '';
  return text.replace(/^\/+/, '');
}

function url(value) {
  var text = str(value, 600).trim();
  if (!text) return '';
  if (/^https?:\/\/[^\s]+$/i.test(text)) return text;
  if (text.indexOf('..') !== -1) return '';
  if (/^[A-Za-z0-9._\/?=&%+:#-]+$/.test(text)) return text;
  return '';
}

function phone(value) {
  return str(value, 30).replace(/[^0-9]/g, '');
}

var ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?([+-]\d{2}:\d{2}|Z)$/;

function isoDate(value) {
  var text = str(value, 40).trim();
  if (!text) return '';
  if (ISO_RE.test(text)) return text;
  var parsed = new Date(text);
  if (isNaN(parsed.getTime())) return '';
  return parsed.toISOString();
}

function obj(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

function arr(value) {
  return Array.isArray(value) ? value : [];
}

function normalizePerson(input, fallbackLabel) {
  var p = obj(input);
  return {
    nick: line(p.nick, 80),
    full: line(p.full, 160),
    parents: str(p.parents, 400).trim(),
    photo: photo(p.photo),
    instagram: line(p.instagram, 80).replace(/^@/, '')
  };
}

function normalizeDoc(input) {
  var d = obj(input);
  var meta = obj(d.meta);
  var cover = obj(d.cover);
  var quote = obj(d.quote);
  var couple = obj(d.couple);
  var countdown = obj(d.countdown);
  var gift = obj(d.gift);
  var address = obj(gift.address);
  var rsvp = obj(d.rsvp);
  var closing = obj(d.closing);

  return {
    meta: {
      title: line(meta.title, 160),
      description: str(meta.description, 400).trim()
    },
    cover: {
      eyebrow: line(cover.eyebrow, 80),
      brideNick: line(cover.brideNick, 60),
      groomNick: line(cover.groomNick, 60),
      dateText: line(cover.dateText, 120),
      photo: photo(cover.photo),
      openLabel: line(cover.openLabel, 60)
    },
    quote: {
      text: str(quote.text, 800).trim(),
      source: line(quote.source, 120)
    },
    couple: {
      bride: normalizePerson(couple.bride),
      groom: normalizePerson(couple.groom)
    },
    countdown: {
      target: isoDate(countdown.target),
      label: line(countdown.label, 120)
    },
    events: arr(d.events).slice(0, 10).map(function (item) {
      var e = obj(item);
      return {
        name: line(e.name, 80),
        dateText: line(e.dateText, 120),
        timeText: line(e.timeText, 80),
        place: line(e.place, 160),
        address: str(e.address, 400).trim(),
        mapsUrl: url(e.mapsUrl),
        calendarStart: isoDate(e.calendarStart),
        calendarEnd: isoDate(e.calendarEnd)
      };
    }),
    story: arr(d.story).slice(0, 20).map(function (item) {
      var s = obj(item);
      return {
        date: line(s.date, 40),
        title: line(s.title, 120),
        text: str(s.text, 1200).trim()
      };
    }),
    gallery: arr(d.gallery).slice(0, LIMITS.list).map(function (item) {
      var g = obj(item);
      return {
        src: photo(g.src),
        caption: line(g.caption, 160)
      };
    }),
    gift: {
      note: str(gift.note, 800).trim(),
      accounts: arr(gift.accounts).slice(0, 10).map(function (item) {
        var a = obj(item);
        return {
          bank: line(a.bank, 80),
          number: line(a.number, 60),
          holder: line(a.holder, 120)
        };
      }),
      address: {
        label: line(address.label, 120),
        text: str(address.text, 400).trim()
      }
    },
    rsvp: {
      whatsapp: phone(rsvp.whatsapp),
      note: str(rsvp.note, 800).trim(),
      messageTemplate: str(rsvp.messageTemplate, 600).trim()
    },
    closing: {
      text: str(closing.text, 800).trim(),
      thanks: line(closing.thanks, 120),
      signature: line(closing.signature, 120)
    }
  };
}

module.exports = { normalizeDoc: normalizeDoc, photo: photo };
