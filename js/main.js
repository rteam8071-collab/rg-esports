/* =====================================================================
   RG ESPORTS — LOGICA DEL SITO
   ---------------------------------------------------------------------
   Questo file legge i dati da js/players.js e genera automaticamente
   card, classifiche, contatori e profili.
   Per modificare i giocatori NON serve toccare questo file:
   modifica soltanto js/players.js.
   ===================================================================== */
(function () {
  "use strict";

  /* ---------- Squadre --------------------------------------------- */
  var TEAMS = {
    roster: {
      key: "roster",
      name: "RG Roster",
      page: "roster.html",
      source: typeof rgRoster !== "undefined" ? rgRoster : []
    },
    academy: {
      key: "academy",
      name: "RG Academy",
      page: "academy.html",
      source: typeof rgAcademy !== "undefined" ? rgAcademy : []
    }
  };

  var BRAWLER_DIR = "assets/brawlers/";
  var RANK_FALLBACK = "Non specificato";

  /* ---------- Utility --------------------------------------------- */
  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // 140333 -> "140.333" (formato italiano, sempre con il punto delle migliaia)
  function formatNumber(n) {
    if (typeof n !== "number" || !isFinite(n)) return "—";
    return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }

  // "El Primo" -> "el-primo", "R-T" -> "r-t", "Mr. P" -> "mr-p"
  function slugify(text) {
    return String(text || "")
      .normalize("NFD").replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  // Coppe: accetta numeri (85000) o testi ("61k", "85.000")
  function parseTrophies(value) {
    if (typeof value === "number") {
      return { value: value, label: formatNumber(value), approx: false };
    }
    var raw = String(value == null ? "" : value).trim();
    var compact = raw.toLowerCase().replace(/\s+/g, "");
    var match = compact.match(/^(\d+(?:[.,]\d+)?)k$/);
    if (match) {
      return { value: parseFloat(match[1].replace(",", ".")) * 1000, label: raw, approx: true };
    }
    var digits = compact.replace(/[.,]/g, "");
    if (/^\d+$/.test(digits)) {
      var n = parseInt(digits, 10);
      return { value: n, label: formatNumber(n), approx: false };
    }
    return { value: 0, label: raw || "—", approx: true };
  }

  function toNumber(value) {
    if (typeof value === "number") return value;
    var n = parseInt(String(value || "").replace(/[^\d]/g, ""), 10);
    return isNaN(n) ? 0 : n;
  }

  function tierOf(rank) {
    if (!rank) return "none";
    var first = slugify(rank).split("-")[0];
    return ["bronzo", "argento", "oro", "diamante", "mitico", "leggendario", "masters", "pro"].indexOf(first) >= 0 ? first : "other";
  }

  // Classifica "a competizione": a pari valore, stessa posizione
  function rankBy(players, key) {
    var sorted = players.slice().sort(function (a, b) { return b[key] - a[key]; });
    var positions = {};
    sorted.forEach(function (p, i) {
      var prev = sorted[i - 1];
      positions[p.id] = prev && prev[key] === p[key] ? positions[prev.id] : i + 1;
    });
    return positions;
  }

  function pad(n) { return n < 10 ? "0" + n : String(n); }

  /* ---------- Normalizzazione dati -------------------------------- */
  Object.keys(TEAMS).forEach(function (key) {
    var team = TEAMS[key];
    team.players = team.source.map(function (p, index) {
      var trophies = parseTrophies(p.trophies);
      var brawler = String(p.brawler || "").trim();
      return {
        id: key + "-" + index,
        team: team,
        nickname: String(p.nickname || "Senza nome"),
        trophies: trophies.value,
        trophiesLabel: trophies.label,
        trophiesApprox: trophies.approx,
        eloPeak: toNumber(p.eloPeak),
        eloRank: p.eloRank ? String(p.eloRank) : null,
        rankLabel: p.eloRank ? String(p.eloRank) : RANK_FALLBACK,
        tier: tierOf(p.eloRank),
        brawler: brawler || "—",
        image: p.image || (brawler ? BRAWLER_DIR + slugify(brawler) + ".png" : "")
      };
    });
    team.trophyRank = rankBy(team.players, "trophies");
    team.eloRankPos = rankBy(team.players, "eloPeak");
    team.byId = {};
    team.players.forEach(function (p) { team.byId[p.id] = p; });
  });

  function allPlayers() {
    return TEAMS.roster.players.concat(TEAMS.academy.players);
  }

  /* ---------- Icone ----------------------------------------------- */
  var ICON_TROPHY = '<svg class="icon icon--trophy" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v2h3v3a4 4 0 0 1-4 4h-.3A5 5 0 0 1 13 14.9V18h3v3H8v-3h3v-3.1A5 5 0 0 1 8.3 12H8a4 4 0 0 1-4-4V5h3V3Zm0 4H6v1a2 2 0 0 0 1 1.7V7Zm10 0v2.7A2 2 0 0 0 18 8V7h-1Z"/></svg>';
  var ICON_ELO = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17.6 9 11.5l4 4 6.3-7.1L21 10V4h-6l1.9 1.9-4 4.6-4-4-7.3 7.3L3 17.6Z"/></svg>';

  /* ---------- Immagini brawler + fallback ------------------------- */
  function brawlerMedia(p, extraClass) {
    var initials = escapeHtml((p.brawler || "?").replace(/[^A-Za-z0-9]/g, "").slice(0, 2).toUpperCase() || "?");
    var fallback = '<span class="brawler-fallback" aria-hidden="true">' + initials + "</span>";
    if (!p.image) return '<div class="media ' + (extraClass || "") + ' is-fallback">' + fallback + "</div>";
    return '<div class="media ' + (extraClass || "") + '">' +
      '<img class="brawler-img" src="' + escapeHtml(p.image) + '" alt="Brawler ' + escapeHtml(p.brawler) + '" loading="lazy" decoding="async" width="170" height="170">' +
      fallback + "</div>";
  }

  // Se un'immagine non esiste, mostra il segnaposto invece dell'icona rotta
  document.addEventListener("error", function (e) {
    var img = e.target;
    if (img && img.classList && img.classList.contains("brawler-img")) {
      var media = img.closest(".media");
      if (media) media.classList.add("is-fallback");
      img.remove();
    }
  }, true);

  function tierBadge(p) {
    return '<span class="tier" data-tier="' + p.tier + '">' + escapeHtml(p.rankLabel) + "</span>";
  }

  function trophiesText(p) {
    return escapeHtml(p.trophiesLabel);
  }

  /* ---------- Statistiche squadra --------------------------------- */
  function teamStats(team) {
    var players = team.players;
    if (!players.length) return null;
    var total = 0, elo = 0, approx = false;
    var bestElo = players[0], bestTrophies = players[0];
    players.forEach(function (p) {
      total += p.trophies;
      elo += p.eloPeak;
      if (p.trophiesApprox) approx = true;
      if (p.eloPeak > bestElo.eloPeak) bestElo = p;
      if (p.trophies > bestTrophies.trophies) bestTrophies = p;
    });
    return {
      count: players.length,
      totalTrophies: (approx ? "≈ " : "") + formatNumber(total),
      approx: approx,
      avgElo: formatNumber(elo / players.length),
      bestElo: bestElo,
      bestTrophies: bestTrophies
    };
  }

  function renderTeamStats(el, team) {
    var s = teamStats(team);
    if (!s) { el.innerHTML = ""; return; }
    el.innerHTML =
      stat("Coppe totali", s.totalTrophies, s.approx ? "include un valore approssimato" : "somma del team") +
      stat("Elo Peak medio", s.avgElo, "media del team") +
      stat("Più coppe", trophiesText(s.bestTrophies), escapeHtml(s.bestTrophies.nickname)) +
      stat("Elo Peak più alto", formatNumber(s.bestElo.eloPeak), escapeHtml(s.bestElo.nickname));
  }

  function stat(label, value, sub) {
    return '<div class="stat"><span class="stat__label">' + label + '</span><span class="stat__value">' + value +
      '</span><span class="stat__sub">' + sub + "</span></div>";
  }

  function fillCounters() {
    var counts = {
      "roster-count": TEAMS.roster.players.length,
      "academy-count": TEAMS.academy.players.length,
      "all-count": allPlayers().length
    };
    document.querySelectorAll("[data-stat]").forEach(function (el) {
      var key = el.getAttribute("data-stat");
      if (key in counts) el.textContent = counts[key];
    });
    document.querySelectorAll("[data-team-stats]").forEach(function (el) {
      var team = TEAMS[el.getAttribute("data-team-stats")];
      if (team) renderTeamStats(el, team);
    });
  }

  /* ---------- Navbar ---------------------------------------------- */
  function initNav() {
    var page = document.body.getAttribute("data-page");
    var nav = document.querySelector(".nav");
    var toggle = document.querySelector(".nav__toggle");
    var menu = document.getElementById("nav-menu");

    function setActive() {
      var current = page;
      if (page === "home" && location.hash === "#community") current = "community";
      document.querySelectorAll("[data-nav]").forEach(function (a) {
        var on = a.getAttribute("data-nav") === current;
        a.classList.toggle("is-active", on);
        if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
      });
    }
    setActive();
    window.addEventListener("hashchange", setActive);

    function closeMenu() {
      document.body.classList.remove("menu-open");
      if (toggle) { toggle.setAttribute("aria-expanded", "false"); toggle.setAttribute("aria-label", "Apri menu"); }
    }
    if (toggle && menu) {
      toggle.addEventListener("click", function () {
        var open = !document.body.classList.contains("menu-open");
        document.body.classList.toggle("menu-open", open);
        toggle.setAttribute("aria-expanded", String(open));
        toggle.setAttribute("aria-label", open ? "Chiudi menu" : "Apri menu");
      });
      menu.addEventListener("click", function (e) { if (e.target.closest("a")) closeMenu(); });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMenu(); });
      window.addEventListener("resize", function () { if (window.innerWidth > 860) closeMenu(); });
    }

    function onScroll() { if (nav) nav.classList.toggle("is-scrolled", window.scrollY > 8); }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ---------- Animazioni di comparsa ------------------------------ */
  function initReveal(root) {
    var items = (root || document).querySelectorAll(".reveal:not(.is-visible)");
    if (!("IntersectionObserver" in window)) {
      items.forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ---------- HOME ------------------------------------------------ */
  function initHome() {
    // Podio: primi 3 per coppe di ciascun team
    document.querySelectorAll("[data-podium]").forEach(function (el) {
      var team = TEAMS[el.getAttribute("data-podium")];
      if (!team) return;
      var top = team.players.slice().sort(function (a, b) { return b.trophies - a.trophies; }).slice(0, 3);
      el.innerHTML = '<p class="podium__title">Top 3 per coppe</p><ol class="podium__list">' +
        top.map(function (p) {
          return '<li class="podium__item">' +
            '<a href="' + team.page + '#p=' + encodeURIComponent(p.id) + '">' +
            '<span class="podium__pos">' + pad(team.trophyRank[p.id]) + "</span>" +
            brawlerMedia(p, "media--sm") +
            '<span class="podium__info"><span class="podium__name">' + escapeHtml(p.nickname) + "</span>" +
            '<span class="podium__meta">' + ICON_TROPHY + trophiesText(p) + ' <span class="sep">·</span> Elo ' + formatNumber(p.eloPeak) + "</span></span>" +
            tierBadge(p) +
            "</a></li>";
        }).join("") + "</ol>";
    });

    // Scorrimento con tutti i nickname
    var ticker = document.getElementById("ticker");
    if (ticker) {
      var names = allPlayers().map(function (p) { return "<span>" + escapeHtml(p.nickname) + "</span>"; }).join("");
      ticker.innerHTML = '<div class="ticker__group">' + names + '</div><div class="ticker__group">' + names + "</div>";
    }
  }

  /* ---------- PAGINA TEAM (Roster / Academy) ---------------------- */
  function initTeamPage(team) {
    var grid = document.getElementById("player-grid");
    var search = document.getElementById("search");
    var clear = document.getElementById("search-clear");
    var sortSel = document.getElementById("sort");
    var count = document.getElementById("result-count");
    var empty = document.getElementById("empty-state");
    var emptyQuery = document.getElementById("empty-query");
    var emptyReset = document.getElementById("empty-reset");
    var boardBody = document.getElementById("board-body");
    var boardNote = document.getElementById("board-note");
    var tabs = document.querySelectorAll("[data-board]");

    var state = { query: "", sort: "trophies-desc", board: "trophies", visible: [] };

    var SORTS = {
      "trophies-desc": function (a, b) { return b.trophies - a.trophies || b.eloPeak - a.eloPeak; },
      "trophies-asc": function (a, b) { return a.trophies - b.trophies || a.eloPeak - b.eloPeak; },
      "elo-desc": function (a, b) { return b.eloPeak - a.eloPeak || b.trophies - a.trophies; },
      "elo-asc": function (a, b) { return a.eloPeak - b.eloPeak || a.trophies - b.trophies; },
      "name-asc": function (a, b) { return a.nickname.localeCompare(b.nickname, "it", { sensitivity: "base" }); }
    };

    function normalize(text) {
      return String(text).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
    }

    function filtered() {
      var q = normalize(state.query);
      var list = team.players.filter(function (p) {
        return !q || normalize(p.nickname).indexOf(q) !== -1;
      });
      return list.sort(SORTS[state.sort] || SORTS["trophies-desc"]);
    }

    function cardHtml(p, i) {
      var byElo = state.sort.indexOf("elo") === 0;
      var pos = byElo ? team.eloRankPos[p.id] : team.trophyRank[p.id];
      return '<article class="card" role="button" tabindex="0" data-id="' + p.id + '" style="--i:' + Math.min(i, 20) + '" aria-label="Apri il profilo di ' + escapeHtml(p.nickname) + '">' +
        '<span class="card__pos" title="Posizione in classifica ' + (byElo ? "Elo Peak" : "coppe") + '">#' + pad(pos) + "</span>" +
        brawlerMedia(p, "card__media") +
        '<div class="card__body">' +
        '<h3 class="card__name">' + escapeHtml(p.nickname) + "</h3>" +
        '<p class="card__brawler">' + escapeHtml(p.brawler) + "</p>" +
        '<dl class="card__stats">' +
        '<div><dt>Coppe</dt><dd>' + ICON_TROPHY + trophiesText(p) + "</dd></div>" +
        '<div><dt>Elo Peak</dt><dd>' + formatNumber(p.eloPeak) + "</dd></div>" +
        "</dl>" +
        tierBadge(p) +
        "</div></article>";
    }

    function renderGrid() {
      var list = filtered();
      state.visible = list;
      grid.innerHTML = list.map(cardHtml).join("");
      var total = team.players.length;
      count.innerHTML = list.length === total
        ? "<strong>" + total + "</strong> giocatori"
        : "<strong>" + list.length + "</strong> di " + total + " giocatori";
      empty.hidden = list.length !== 0;
      if (!list.length) emptyQuery.textContent = state.query;
      clear.hidden = !state.query;
    }

    function renderBoard() {
      var key = state.board === "elo" ? "eloPeak" : "trophies";
      var positions = state.board === "elo" ? team.eloRankPos : team.trophyRank;
      var list = team.players.slice().sort(state.board === "elo" ? SORTS["elo-desc"] : SORTS["trophies-desc"]);
      boardBody.innerHTML = list.map(function (p) {
        var pos = positions[p.id];
        return '<tr data-id="' + p.id + '" tabindex="0" class="' + (pos <= 3 ? "is-top" : "") + '">' +
          '<td class="board__pos">' + pad(pos) + "</td>" +
          '<td><span class="board__player">' + brawlerMedia(p, "media--xs") + '<span class="board__name">' + escapeHtml(p.nickname) + "</span></span></td>" +
          '<td class="hide-sm muted">' + escapeHtml(p.brawler) + "</td>" +
          '<td class="num' + (key === "trophies" ? " is-key" : "") + '">' + trophiesText(p) + "</td>" +
          '<td class="num' + (key === "eloPeak" ? " is-key" : "") + '">' + formatNumber(p.eloPeak) + "</td>" +
          '<td class="hide-sm">' + tierBadge(p) + "</td>" +
          "</tr>";
      }).join("");
      var approx = team.players.filter(function (p) { return p.trophiesApprox; });
      if (approx.length && state.board === "trophies") {
        boardNote.hidden = false;
        boardNote.textContent = "* Coppe indicate in forma abbreviata (" +
          approx.map(function (p) { return p.nickname + ": " + p.trophiesLabel; }).join(", ") +
          "): la posizione è calcolata sul valore approssimato.";
      } else {
        boardNote.hidden = true;
      }
    }

    /* Profilo dettagliato */
    var dialog = document.getElementById("profile");
    var content = document.getElementById("profile-content");
    var currentList = [];
    var currentIndex = -1;

    function bar(label, value, max) {
      var pct = max > 0 ? Math.max(4, Math.round((value / max) * 100)) : 0;
      return '<div class="bar"><span class="bar__label">' + label + '</span><span class="bar__track"><span class="bar__fill" style="--w:' + pct + '%"></span></span></div>';
    }

    function openProfile(id, list) {
      var p = team.byId[id];
      if (!p || !dialog) return;
      currentList = list && list.length ? list : team.players;
      currentIndex = currentList.indexOf(p);
      var maxTrophies = Math.max.apply(null, team.players.map(function (x) { return x.trophies; }));
      var maxElo = Math.max.apply(null, team.players.map(function (x) { return x.eloPeak; }));
      var total = team.players.length;
      content.innerHTML =
        '<button type="button" class="profile__close" data-close aria-label="Chiudi profilo">×</button>' +
        '<div class="profile__media-wrap">' + brawlerMedia(p, "profile__media") +
        '<span class="profile__team">' + escapeHtml(team.name) + "</span></div>" +
        '<div class="profile__body">' +
        '<p class="eyebrow">Profilo giocatore</p>' +
        '<h2 class="profile__name" id="profile-name">' + escapeHtml(p.nickname) + "</h2>" +
        '<p class="profile__brawler">Brawler personale: <strong>' + escapeHtml(p.brawler) + "</strong></p>" +
        '<dl class="profile__stats">' +
        '<div><dt>Coppe</dt><dd>' + ICON_TROPHY + trophiesText(p) + "</dd></div>" +
        '<div><dt>Elo Peak</dt><dd>' + ICON_ELO + formatNumber(p.eloPeak) + "</dd></div>" +
        '<div><dt>Rank competitivo</dt><dd>' + tierBadge(p) + "</dd></div>" +
        '<div><dt>Classifica coppe</dt><dd>#' + team.trophyRank[p.id] + ' <small>/ ' + total + "</small></dd></div>" +
        '<div><dt>Classifica Elo</dt><dd>#' + team.eloRankPos[p.id] + ' <small>/ ' + total + "</small></dd></div>" +
        "</dl>" +
        '<div class="profile__bars">' +
        bar("Coppe rispetto al n°1 del team", p.trophies, maxTrophies) +
        bar("Elo Peak rispetto al n°1 del team", p.eloPeak, maxElo) +
        "</div>" +
        (p.trophiesApprox ? '<p class="profile__note">Coppe indicate in forma abbreviata (dato originale: ' + escapeHtml(p.trophiesLabel) + ").</p>" : "") +
        '<div class="profile__nav">' +
        '<button type="button" class="btn btn--ghost btn--sm" data-step="-1"' + (currentList.length < 2 ? " disabled" : "") + '>← Precedente</button>' +
        '<span class="profile__count">' + (currentIndex + 1) + " / " + currentList.length + "</span>" +
        '<button type="button" class="btn btn--ghost btn--sm" data-step="1"' + (currentList.length < 2 ? " disabled" : "") + '>Successivo →</button>' +
        "</div></div>";
      if (!dialog.open) {
        if (typeof dialog.showModal === "function") dialog.showModal(); else dialog.setAttribute("open", "");
        document.body.classList.add("modal-open");
      }
    }

    function closeProfile() {
      if (!dialog) return;
      if (typeof dialog.close === "function" && dialog.open) dialog.close(); else dialog.removeAttribute("open");
      document.body.classList.remove("modal-open");
      if (location.hash.indexOf("#p=") === 0) history.replaceState(null, "", location.pathname + location.search);
    }

    function step(dir) {
      if (!currentList.length) return;
      currentIndex = (currentIndex + dir + currentList.length) % currentList.length;
      openProfile(currentList[currentIndex].id, currentList);
    }

    if (dialog) {
      dialog.addEventListener("click", function (e) {
        if (e.target === dialog || e.target.closest("[data-close]")) closeProfile();
        var s = e.target.closest("[data-step]");
        if (s) step(parseInt(s.getAttribute("data-step"), 10));
      });
      dialog.addEventListener("close", function () { document.body.classList.remove("modal-open"); });
      dialog.addEventListener("cancel", function (e) { e.preventDefault(); closeProfile(); });
      dialog.addEventListener("keydown", function (e) {
        if (e.key === "ArrowRight") step(1);
        if (e.key === "ArrowLeft") step(-1);
      });
    }

    /* Eventi */
    function activate(e, list) {
      var el = e.target.closest("[data-id]");
      if (el) openProfile(el.getAttribute("data-id"), list());
    }
    grid.addEventListener("click", function (e) { activate(e, function () { return state.visible; }); });
    grid.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); activate(e, function () { return state.visible; }); }
    });
    function boardList() {
      return team.players.slice().sort(state.board === "elo" ? SORTS["elo-desc"] : SORTS["trophies-desc"]);
    }
    boardBody.addEventListener("click", function (e) { activate(e, boardList); });
    boardBody.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); activate(e, boardList); }
    });

    search.addEventListener("input", function () { state.query = search.value; renderGrid(); });
    clear.addEventListener("click", function () { search.value = ""; state.query = ""; renderGrid(); search.focus(); });
    emptyReset.addEventListener("click", function () { search.value = ""; state.query = ""; renderGrid(); });
    sortSel.addEventListener("change", function () { state.sort = sortSel.value; renderGrid(); });
    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        state.board = tab.getAttribute("data-board");
        tabs.forEach(function (t) {
          var on = t === tab;
          t.classList.toggle("is-active", on);
          t.setAttribute("aria-selected", String(on));
        });
        renderBoard();
      });
    });

    // Mantieni i valori se il browser li ripristina (tasto indietro)
    state.query = search.value || "";
    if (SORTS[sortSel.value]) state.sort = sortSel.value;

    renderGrid();
    renderBoard();

    // Apertura diretta di un profilo dalla home (link #p=roster-3)
    var m = location.hash.match(/^#p=(.+)$/);
    if (m) openProfile(decodeURIComponent(m[1]), team.players.slice().sort(SORTS["trophies-desc"]));
  }

  /* ---------- Avvio ----------------------------------------------- */
  function init() {
    document.documentElement.classList.add("js");
    initNav();
    fillCounters();
    var page = document.body.getAttribute("data-page");
    if (page === "home") initHome();
    var team = TEAMS[document.body.getAttribute("data-team")];
    if (team) initTeamPage(team);
    initReveal();

    if (window.console && console.info) {
      console.info("[RG Esports] Roster: " + TEAMS.roster.players.length +
        " · Academy: " + TEAMS.academy.players.length +
        " · Totale: " + allPlayers().length);
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();