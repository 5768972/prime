/* =========================================================
   프라임어린이집 공식 홈페이지 — 인터랙션 스크립트
   - 헤더 스크롤 상태 / 모바일 메뉴
   - 연령별 프로그램 탭
   - 갤러리 필터 · 라이트박스
   - 스크롤 등장 효과
   ========================================================= */
(function () {
  "use strict";

  var docEl = document.documentElement;

  /* ---------- 유틸 ---------- */
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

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

    function openLightbox(item, trigger, group) {
      visible = group || items.filter(function (it) { return !it.classList.contains("is-hidden"); });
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

    // 연령별 프로그램(만 0세 탭)의 사진도 같은 라이트박스로 크게 보기
    var agePhotos = $all(".age-photo");
    agePhotos.forEach(function (item) {
      item.addEventListener("click", function () { openLightbox(item, item, agePhotos); });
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
