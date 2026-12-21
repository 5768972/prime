/* =========================================================
   프라임어린이집 공식 홈페이지 — 인터랙션 스크립트
   - 헤더 스크롤 상태 / 모바일 메뉴
   - 연령별 프로그램 탭
   - 주간 식단표 렌더링 (menu-data.js)
   - 갤러리 필터 · 라이트박스
   - 스크롤 등장 효과
   ========================================================= */
(function () {
  "use strict";

  var docEl = document.documentElement;

  /* ---------- 유틸 ---------- */
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /* ---------- 헤더 스크롤 상태 ---------- */
  var header = $("#siteHeader");
  function updateHeader() {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 12);
  }
  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });

  /* ---------- 모바일 메뉴 ---------- */
  var navToggle = $("#navToggle");
  var mainNav = $("#mainNav");
  function setNav(open) {
    if (!navToggle || !mainNav) return;
    mainNav.classList.toggle("is-open", open);
    navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    navToggle.setAttribute("aria-label", open ? "메뉴 닫기" : "메뉴 열기");
  }
  if (navToggle && mainNav) {
    navToggle.addEventListener("click", function () {
      setNav(!mainNav.classList.contains("is-open"));
    });
    $all("a", mainNav).forEach(function (link) {
      link.addEventListener("click", function () { setNav(false); });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && mainNav.classList.contains("is-open")) {
        setNav(false);
        navToggle.focus();
      }
    });
    document.addEventListener("click", function (e) {
      if (!mainNav.classList.contains("is-open")) return;
      if (!mainNav.contains(e.target) && !navToggle.contains(e.target)) setNav(false);
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 1140) setNav(false);
    });
  }

  /* ---------- 연령별 프로그램 탭 ---------- */
  var ageTabs = $all(".age-tab");
  var agePanels = $all(".age-panel");

  function activateAge(tab) {
    if (!tab) return;
    ageTabs.forEach(function (t) {
      var on = t === tab;
      t.classList.toggle("is-active", on);
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
    });
    agePanels.forEach(function (p) {
      var on = p.getAttribute("data-panel") === tab.getAttribute("data-tab");
      p.classList.toggle("is-active", on);
      if (on) { p.removeAttribute("hidden"); } else { p.setAttribute("hidden", ""); }
    });
  }

  ageTabs.forEach(function (tab, idx) {
    tab.tabIndex = tab.classList.contains("is-active") ? 0 : -1;
    tab.addEventListener("click", function () { activateAge(tab); });
    tab.addEventListener("keydown", function (e) {
      var next = null;
      if (e.key === "ArrowRight") next = ageTabs[(idx + 1) % ageTabs.length];
      if (e.key === "ArrowLeft") next = ageTabs[(idx - 1 + ageTabs.length) % ageTabs.length];
      if (e.key === "Home") next = ageTabs[0];
      if (e.key === "End") next = ageTabs[ageTabs.length - 1];
      if (next) { e.preventDefault(); next.focus(); activateAge(next); }
    });
  });

  /* ---------- 2026년 12월 식단표 ---------- */
  (function initMenu() {
    var menu = window.PRIME_WEEKLY_MENU;
    var daysEl = $("#menuDays");
    var dayTabsEl = $("#menuDayTabs");
    var weekTabsEl = $("#menuWeekTabs");
    var ageTabsEl = $("#menuAgeTabs");
    var titleEl = $("#menuWeekTitle");
    var badgeEl = $("#menuWeekBadge");
    var personEl = $("#menuNutritionist");
    var notesEl = $("#menuBoardNotes");
    if (!menu || !daysEl || !dayTabsEl || !weekTabsEl || !ageTabsEl || !Array.isArray(menu.weeks) || !menu.weeks.length) return;

    var ages = Array.isArray(menu.ageTabs) && menu.ageTabs.length ? menu.ageTabs : [
      { id: "infant", label: "영아", sub: "" },
      { id: "child", label: "유아", sub: "" }
    ];
    var weekIndex = 0;
    for (var wi = 0; wi < menu.weeks.length; wi++) {
      if (menu.weeks[wi].id === menu.defaultWeekId) { weekIndex = wi; break; }
    }
    var ageId = menu.defaultAge || ages[0].id;
    var dayIndex = 0;

    function setActiveTab(container, selector, isActive) {
      $all(selector, container).forEach(function (tab, i) {
        var on = isActive(tab, i);
        tab.classList.toggle("is-active", on);
        tab.setAttribute("aria-selected", on ? "true" : "false");
        tab.tabIndex = on ? 0 : -1;
      });
    }

    function enableArrowKeys(container, selector) {
      container.addEventListener("keydown", function (e) {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft" && e.key !== "Home" && e.key !== "End") return;
        var tabs = $all(selector, container);
        var cur = tabs.indexOf(document.activeElement);
        if (cur < 0) return;
        var next = cur;
        if (e.key === "ArrowRight") next = (cur + 1) % tabs.length;
        if (e.key === "ArrowLeft") next = (cur - 1 + tabs.length) % tabs.length;
        if (e.key === "Home") next = 0;
        if (e.key === "End") next = tabs.length - 1;
        e.preventDefault();
        tabs[next].focus();
        tabs[next].click();
      });
    }

    function buildTabs() {
      weekTabsEl.innerHTML = "";
      menu.weeks.forEach(function (w, i) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "menu-week-tab";
        btn.setAttribute("role", "tab");
        btn.setAttribute("aria-controls", "menuDays");
        btn.setAttribute("data-week", String(i));
        btn.innerHTML = '<span class="menu-tab-main">' + esc(w.shortLabel) + '</span>' +
          (w.tabNote ? '<span class="menu-tab-sub">' + esc(w.tabNote) + '</span>' : '');
        btn.addEventListener("click", function () {
          if (weekIndex === i) return;
          weekIndex = i;
          dayIndex = 0;
          render();
        });
        weekTabsEl.appendChild(btn);
      });

      ageTabsEl.innerHTML = "";
      ages.forEach(function (a) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "menu-age-tab";
        btn.setAttribute("role", "tab");
        btn.setAttribute("aria-controls", "menuDays");
        btn.setAttribute("data-age", a.id);
        btn.innerHTML = '<span class="menu-tab-main">' + esc(a.label) + '</span>' +
          (a.sub ? '<span class="menu-tab-sub">' + esc(a.sub) + '</span>' : '');
        btn.addEventListener("click", function () {
          if (ageId === a.id) return;
          ageId = a.id;
          render();
        });
        ageTabsEl.appendChild(btn);
      });
    }

    function differsAsideFromPlainKimchi(a, b) {
      if (!a || !b) return false;
      var la = a.lunch || [];
      var lb = b.lunch || [];
      if (la.length !== lb.length) return true;
      for (var i = 0; i < la.length; i++) {
        if (la[i] === lb[i]) continue;
        var isLast = i === la.length - 1;
        var plainKimchiPair = (la[i] === "백배추김치" && lb[i] === "배추김치") ||
          (la[i] === "배추김치" && lb[i] === "백배추김치");
        if (!isLast || !plainKimchiPair) return true;
      }
      return false;
    }

    function diffLabelFor(d) {
      if (!d.infant || !d.child) return "";
      var parts = [];
      if (d.infant.snackAm !== d.child.snackAm) parts.push("오전 간식");
      if (differsAsideFromPlainKimchi(d.infant, d.child)) parts.push("점심");
      if (d.infant.snackPm !== d.child.snackPm) parts.push("오후 간식");
      return parts.join("·");
    }

    function renderNotes() {
      if (personEl) personEl.textContent = menu.nutritionist || "";
      if (!notesEl) return;
      var html = "";
      if (Array.isArray(menu.nutritionNotes) && menu.nutritionNotes.length) {
        html += '<div class="menu-nutrition-notes">' + menu.nutritionNotes.map(function (note) {
          return '<p><svg class="icon" aria-hidden="true"><use href="#i-check"/></svg><span>' + esc(note) + '</span></p>';
        }).join("") + '</div>';
      }
      if (menu.changeNote) {
        html += '<p class="menu-change-note">' + esc(menu.changeNote) + '</p>';
      }
      if (menu.allergens || menu.intake) {
        html += '<details class="menu-allergen-details"><summary>알레르기 유발 물질 및 섭취량 기준 보기</summary><div class="menu-allergen-body">';
        if (menu.allergens) html += '<p>' + esc(menu.allergens) + '</p>';
        if (menu.intake) html += '<p>' + esc(menu.intake) + '</p>';
        html += '</div></details>';
      }
      notesEl.innerHTML = html;
    }

    function activateDay(index) {
      dayIndex = index;
      $all(".menu-tab", dayTabsEl).forEach(function (t, i) {
        var on = i === index;
        t.classList.toggle("is-active", on);
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
      });
      $all(".menu-day", daysEl).forEach(function (p, i) {
        p.classList.toggle("is-active", i === index);
      });
    }

    function render() {
      var week = menu.weeks[weekIndex];
      if (!week) return;
      if (dayIndex >= week.days.length) dayIndex = 0;

      setActiveTab(weekTabsEl, ".menu-week-tab", function (tab, i) { return i === weekIndex; });
      setActiveTab(ageTabsEl, ".menu-age-tab", function (tab) { return tab.getAttribute("data-age") === ageId; });

      if (titleEl) titleEl.textContent = week.title || menu.title || "식단표";
      if (badgeEl) {
        badgeEl.hidden = !week.badge;
        badgeEl.textContent = week.badge || "";
      }

      dayTabsEl.innerHTML = "";
      daysEl.innerHTML = "";
      daysEl.style.setProperty("--menu-cols", String(Math.min(week.days.length, 5)));

      week.days.forEach(function (d, i) {
        var shortDate = String(d.date || "").replace(/^12월\s*/, "");
        var tab = document.createElement("button");
        tab.type = "button";
        tab.className = "menu-tab" + (i === dayIndex ? " is-active" : "");
        tab.id = "menuTab" + i;
        tab.setAttribute("role", "tab");
        tab.setAttribute("aria-controls", "menuDay" + i);
        tab.setAttribute("aria-selected", i === dayIndex ? "true" : "false");
        tab.tabIndex = i === dayIndex ? 0 : -1;
        tab.innerHTML = '<span class="menu-tab-day">' + esc(d.day) + '요일</span>' +
          '<span class="menu-tab-date">' + esc(shortDate) + '</span>';
        tab.addEventListener("click", function () { activateDay(i); });
        dayTabsEl.appendChild(tab);

        var head = '<header class="menu-day-head">' +
          '<div class="menu-day-date">' +
            '<span class="menu-day-name">' + esc(shortDate) + '</span>' +
            '<span class="menu-day-wd">' + esc(d.day) + '요일</span>' +
          '</div>' +
          '<span class="menu-day-en">' + esc(d.dayEn) + '</span>' +
        '</header>';

        var badges = "";
        if (d.event) badges += '<span class="menu-event-badge">' + esc(d.event) + '</span>';
        var diffLabel = d.holiday ? "" : diffLabelFor(d);
        if (diffLabel) badges += '<span class="menu-diff-badge">영아·유아 차이 · ' + esc(diffLabel) + '</span>';
        if (badges) head += '<div class="menu-day-badges">' + badges + '</div>';

        var article = document.createElement("article");
        article.className = "menu-day" + (d.holiday ? " menu-day-holiday" : "") + (i === dayIndex ? " is-active" : "");
        article.id = "menuDay" + i;
        article.setAttribute("role", "tabpanel");
        article.setAttribute("aria-labelledby", "menuTab" + i);

        if (d.holiday) {
          article.innerHTML = head +
            '<div class="menu-holiday">' +
              '<span class="menu-holiday-icon"><svg class="icon" aria-hidden="true"><use href="#i-star"/></svg></span>' +
              '<strong>' + esc(d.holiday) + '</strong>' +
              (d.holidayNote ? '<p>' + esc(d.holidayNote) + '</p>' : '') +
            '</div>';
        } else {
          var profile = d[ageId] || d.infant || d.child || {};
          var lunchItems = (profile.lunch || []).map(function (item) {
            return '<li>' + esc(item) + '</li>';
          }).join("");
          article.innerHTML = head +
            '<div class="meal meal-am">' +
              '<span class="meal-label">오전 간식</span>' +
              '<p class="meal-text">' + esc(profile.snackAm) + '</p>' +
            '</div>' +
            '<div class="meal meal-lunch">' +
              '<span class="meal-label">점심</span>' +
              '<ul class="lunch-list">' + lunchItems + '</ul>' +
            '</div>' +
            '<div class="meal meal-pm">' +
              '<span class="meal-label">오후 간식</span>' +
              '<p class="meal-text">' + esc(profile.snackPm) + '</p>' +
            '</div>';
        }
        daysEl.appendChild(article);
      });
    }

    buildTabs();
    renderNotes();
    render();

    enableArrowKeys(weekTabsEl, ".menu-week-tab");
    enableArrowKeys(ageTabsEl, ".menu-age-tab");
    enableArrowKeys(dayTabsEl, ".menu-tab");
  })();

  /* ---------- 갤러리 필터 + 라이트박스 ---------- */
  (function initGallery() {
    var items = $all(".gallery-item");
    var filters = $all(".filter");
    var grid = $("#galleryGrid");
    var lightbox = $("#lightbox");
    var lbImage = $("#lbImage");
    var lbCaption = $("#lbCaption");
    var lbClose = $("#lbClose");
    var lbPrev = $("#lbPrev");
    var lbNext = $("#lbNext");
    if (!items.length || !grid) return;

    var visible = items.slice();
    var current = -1;
    var lastTrigger = null;

    function applyFilter(filter) {
      items.forEach(function (it) {
        var show = filter === "all" || it.getAttribute("data-cat") === filter;
        it.classList.toggle("is-hidden", !show);
      });
      visible = items.filter(function (it) { return !it.classList.contains("is-hidden"); });
    }

    filters.forEach(function (btn) {
      btn.addEventListener("click", function () {
        filters.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-selected", on ? "true" : "false");
        });
        applyFilter(btn.getAttribute("data-filter"));
      });
    });

    function showCurrent() {
      var it = visible[current];
      if (!it) return;
      var img = it.querySelector("img");
      lbImage.src = img.getAttribute("src");
      lbImage.alt = img.getAttribute("alt") || "";
      lbCaption.textContent = it.getAttribute("data-caption") || img.getAttribute("alt") || "";
    }

    function openLightbox(item, trigger) {
      visible = items.filter(function (it) { return !it.classList.contains("is-hidden"); });
      current = visible.indexOf(item);
      if (current < 0) return;
      lastTrigger = trigger || item;
      showCurrent();
      lightbox.hidden = false;
      document.body.style.overflow = "hidden";
      lbClose.focus();
    }

    function closeLightbox() {
      lightbox.hidden = true;
      document.body.style.overflow = "";
      if (lastTrigger) lastTrigger.focus();
    }

    function step(dir) {
      if (visible.length < 2) return;
      current = (current + dir + visible.length) % visible.length;
      showCurrent();
    }

    items.forEach(function (item) {
      item.addEventListener("click", function () { openLightbox(item, item); });
    });

    if (lightbox) {
      lbClose.addEventListener("click", closeLightbox);
      lbPrev.addEventListener("click", function () { step(-1); });
      lbNext.addEventListener("click", function () { step(1); });
      lightbox.addEventListener("click", function (e) {
        if (e.target === lightbox) closeLightbox();
      });
      document.addEventListener("keydown", function (e) {
        if (lightbox.hidden) return;
        if (e.key === "Escape") closeLightbox();
        if (e.key === "ArrowLeft") step(-1);
        if (e.key === "ArrowRight") step(1);
      });
    }
  })();

  /* ---------- 스크롤 등장 효과 ---------- */
  (function initReveal() {
    var els = $all(".reveal");
    if (!els.length) return;
    if (!("IntersectionObserver" in window)) {
      els.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.06, rootMargin: "0px 0px -4% 0px" });
    els.forEach(function (el) { io.observe(el); });
  })();

})();
