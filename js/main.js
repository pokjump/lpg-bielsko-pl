var pageCleanups = [];
var syncHeaderAfterNav = null;

function registerPageCleanup(fn) {
  if (typeof fn === "function") pageCleanups.push(fn);
}

function cleanupPageContent() {
  while (pageCleanups.length) {
    var fn = pageCleanups.pop();
    try {
      fn();
    } catch (e) {
      console.error(e);
    }
  }
}

function initPageContent() {
  cleanupPageContent();
  [
    initRevealAnimations,
    initCountUp,
    initHeroScanner,
    initWorkshopFilm,
    initAboutVideos,
    loadAllEmbeds
  ].forEach(function (init) {
    try {
      init();
    } catch (e) {
      console.error(e);
    }
  });
}

function initApp() {
  [
    initHeader,
    initServicesDropdown,
    initPageContent,
    initRouter,
    function () {
      var yearEl = document.getElementById("currentYear");
      if (yearEl) yearEl.textContent = "2011 - " + new Date().getFullYear();
    }
  ].forEach(function (init) {
    try {
      init();
    } catch (e) {
      console.error(e);
    }
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initApp);
} else {
  initApp();
}

function initHeader() {
  var header = document.getElementById("siteHeader");
  var burgerBtn = document.getElementById("burgerBtn");
  var mobileMenu = document.getElementById("mobileMenu");
  var logoLink = document.getElementById("logoLink");

  var lastY = window.scrollY;
  function handleScroll() {
    var y = window.scrollY;
    header.classList.toggle("is-scrolled", y > 20);
    var goingDown = y > lastY + 4;
    var goingUp = y < lastY - 4;
    if (goingDown && y > 240 && !mobileOpen && !header.matches(":focus-within")) {
      header.classList.add("is-hidden");
    } else if (goingUp || y <= 240) {
      header.classList.remove("is-hidden");
    }
    if (goingDown || goingUp) lastY = y;
  }
  window.addEventListener("scroll", handleScroll, { passive: true });
  handleScroll();

  var mobileOpen = false;
  var servicesGroup = mobileMenu.querySelector(".site-header__mobile-group");
  var servicesToggle = mobileMenu.querySelector(".site-header__mobile-toggle");

  function setServicesOpen(open) {
    if (!servicesGroup) return;
    servicesGroup.classList.toggle("is-open", open);
    servicesToggle.setAttribute("aria-expanded", String(open));
  }

  if (servicesToggle) {
    servicesToggle.addEventListener("click", function () {
      setServicesOpen(!servicesGroup.classList.contains("is-open"));
    });
  }

  function setMobileOpen(open) {
    mobileOpen = open;
    if (open) {
      var rect = burgerBtn.getBoundingClientRect();
      mobileMenu.style.setProperty("--menu-x", Math.round(rect.left + rect.width / 2) + "px");
      mobileMenu.style.setProperty("--menu-y", Math.round(rect.top + rect.height / 2) + "px");
      mobileMenu.scrollTop = 0;
      header.classList.remove("is-hidden");
    } else {
      setServicesOpen(false);
    }
    burgerBtn.classList.toggle("is-open", open);
    burgerBtn.setAttribute("aria-expanded", String(open));
    mobileMenu.classList.toggle("is-open", open);
    document.documentElement.classList.toggle("has-mobile-menu-open", open);
    document.body.classList.toggle("has-mobile-menu-open", open);
  }

  burgerBtn.addEventListener("click", function () {
    setMobileOpen(!mobileOpen);
  });

  document.querySelectorAll("a.site-header__mobile-link, .site-header__mobile-sublink, .site-header__mobile-call").forEach(function (link) {
    link.addEventListener("click", function () {
      setMobileOpen(false);
    });
  });

  var desktopQuery = window.matchMedia("(min-width: 768px)");
  function handleBreakpointChange(e) {
    if (e.matches) setMobileOpen(false);
  }
  if (desktopQuery.addEventListener) {
    desktopQuery.addEventListener("change", handleBreakpointChange);
  } else {
    desktopQuery.addListener(handleBreakpointChange);
  }

  logoLink.addEventListener("click", function (e) {
    if (logoLink.getAttribute("href") !== "#top") return;
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  syncHeaderAfterNav = function () {
    setMobileOpen(false);
    lastY = window.scrollY;
    header.classList.remove("is-hidden");
    header.classList.toggle("is-scrolled", lastY > 20);
  };
}

function initServicesDropdown() {
  var dropdown = document.querySelector(".site-header__dropdown");
  if (!dropdown) return;
  var toggle = dropdown.querySelector(".site-header__dropdown-toggle");
  if (!toggle) return;

  toggle.addEventListener("click", function () {
    dropdown.classList.add("is-closed");
    toggle.blur();
  });

  dropdown.querySelectorAll(".site-header__dropdown-link").forEach(function (link) {
    link.addEventListener("click", function () {
      dropdown.classList.add("is-closed");
      link.blur();
    });
  });

  dropdown.addEventListener("mouseleave", function () {
    dropdown.classList.remove("is-closed");
  });
}

function initRevealAnimations() {
  var targets = document.querySelectorAll(".reveal, .reveal-x-left, .about__logo");
  if (!targets.length) return;

  if (!("IntersectionObserver" in window)) {
    targets.forEach(function (el) { el.classList.add("in-view"); });
    return;
  }

  var observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          observer.unobserve(entry.target);
        }
      });
    },
    { root: null, rootMargin: "-100px 0px", threshold: 0.01 }
  );

  targets.forEach(function (el) { observer.observe(el); });
  registerPageCleanup(function () { observer.disconnect(); });
}

function animateCountUp(el) {
  var target = parseFloat(el.getAttribute("data-count"));
  var decimals = parseInt(el.getAttribute("data-decimals") || "0", 10);
  var duration = parseInt(el.getAttribute("data-duration") || "2800", 10);
  var finalText = el.getAttribute("data-final-text");
  var fadeAt = el.hasAttribute("data-fade-at") ? parseFloat(el.getAttribute("data-fade-at")) : null;
  var start = null;
  var fading = false;
  var swapped = false;
  var lastText = null;

  function startFade() {
    fading = true;
    el.style.opacity = "0";
    setTimeout(function () {
      swapped = true;
      el.textContent = finalText;
      el.style.opacity = "1";
    }, 300);
  }

  function step(timestamp) {
    if (swapped) return;
    if (start === null) start = timestamp;
    var progress = Math.min((timestamp - start) / duration, 1);
    var eased = 1 - Math.pow(1 - progress, 3);
    var value = target * eased;

    var next = value.toFixed(decimals);
    if (next !== lastText) {
      el.textContent = next;
      lastText = next;
    }

    if (!fading && finalText && fadeAt !== null && value >= fadeAt) {
      startFade();
    }

    if (progress < 1) {
      requestAnimationFrame(step);
    } else if (finalText && !fading) {
      startFade();
    }
  }
  requestAnimationFrame(step);
}

function resolveCountSince() {
  var currentYear = new Date().getFullYear();
  document.querySelectorAll(".count-up[data-count-since]").forEach(function (el) {
    var since = parseInt(el.getAttribute("data-count-since"), 10);
    el.setAttribute("data-count", String(currentYear - since));
  });
}

function animateCountUpGroup(container) {
  container.querySelectorAll(".count-up").forEach(animateCountUp);
}

function initCountUp() {
  resolveCountSince();

  var groups = document.querySelectorAll(".about__stats, .reviews__heading");
  if (!groups.length) return;

  if (!("IntersectionObserver" in window)) {
    groups.forEach(animateCountUpGroup);
    return;
  }

  var observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          observer.unobserve(entry.target);
          animateCountUpGroup(entry.target);
        }
      });
    },
    { root: null, rootMargin: "-80px 0px", threshold: 0.2 }
  );

  groups.forEach(function (g) { observer.observe(g); });
  registerPageCleanup(function () { observer.disconnect(); });
}

function getEasterTime(year) {
  var a = year % 19;
  var b = Math.floor(year / 100);
  var c = year % 100;
  var d = Math.floor(b / 4);
  var e = b % 4;
  var f = Math.floor((b + 8) / 25);
  var g = Math.floor((b - f + 1) / 3);
  var h = (19 * a + b - d - g + 15) % 30;
  var i = Math.floor(c / 4);
  var k = c % 4;
  var l = (32 + 2 * e + 2 * i - h - k) % 7;
  var m = Math.floor((a + 11 * h + 22 * l) / 451);
  var month = Math.floor((h + l - 7 * m + 114) / 31);
  var day = ((h + l - 7 * m + 114) % 31) + 1;
  return Date.UTC(year, month - 1, day);
}

function isPolishHoliday(date) {
  var fixed = ["1-1", "1-6", "5-1", "5-3", "8-15", "11-1", "11-11", "12-24", "12-25", "12-26"];
  if (fixed.indexOf((date.getUTCMonth() + 1) + "-" + date.getUTCDate()) !== -1) return true;

  var fromEaster = Math.round((date.getTime() - getEasterTime(date.getUTCFullYear())) / 86400000);
  return fromEaster === 1 || fromEaster === 60;
}

function isWorkday(date) {
  var day = date.getUTCDay();
  return day !== 0 && day !== 6 && !isPolishHoliday(date);
}

function getWorkshopStatus() {
  if (!window.Intl) return null;

  var parts = {};
  new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Warsaw", year: "numeric", month: "numeric", day: "numeric",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23"
  }).formatToParts(new Date()).forEach(function (p) { parts[p.type] = p.value; });

  var today = new Date(Date.UTC(parseInt(parts.year, 10), parseInt(parts.month, 10) - 1, parseInt(parts.day, 10)));
  var minutes = parseInt(parts.hour, 10) * 60 + parseInt(parts.minute, 10);
  if (isNaN(today.getTime()) || isNaN(minutes)) return null;

  var workday = isWorkday(today);
  var status = { open: false, time: parts.hour + ":" + parts.minute };
  if (workday && minutes >= 7 * 60 && minutes < 17 * 60) {
    status.open = true;
    status.label = "Otwarte";
    status.note = "Zapraszamy do 17:00";
    return status;
  }

  status.label = "Zamknięte";
  if (workday && minutes < 7 * 60) {
    status.note = "Otwieramy dziś o 7:00";
    return status;
  }

  var next = new Date(today.getTime());
  var ahead = 0;
  do {
    next.setUTCDate(next.getUTCDate() + 1);
    ahead++;
  } while (!isWorkday(next) && ahead < 14);

  var dayNames = ["w niedzielę", "w poniedziałek", "we wtorek", "w środę", "w czwartek", "w piątek", "w sobotę"];
  status.note = "Otwieramy " + (ahead === 1 ? "jutro" : dayNames[next.getUTCDay()]) + " o 7:00";
  return status;
}

function initHeroScanner() {
  var obd = document.querySelector("[data-obd]");
  if (!obd) return;

  var statusEl = obd.querySelector("[data-obd-status]");
  var noteEl = obd.querySelector("[data-obd-note]");
  var rescan = obd.querySelector("[data-obd-rescan]");
  var clockEl = obd.querySelector("[data-obd-clock]");
  var counters = obd.querySelectorAll(".count-up");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var timers = [];

  function showResult() {
    var status = getWorkshopStatus();
    if (status) {
      statusEl.textContent = status.label;
      noteEl.textContent = status.note;
      statusEl.classList.toggle("is-open", status.open);
    }
    obd.setAttribute("data-phase", "result");
    if (reduceMotion) {
      counters.forEach(function (el) { el.textContent = el.getAttribute("data-count"); });
    } else {
      animateCountUpGroup(obd);
    }
  }

  function run(skipBoot) {
    timers.forEach(clearTimeout);
    timers = [];
    var now = getWorkshopStatus();
    if (clockEl && now) clockEl.textContent = now.time;
    if (reduceMotion) {
      showResult();
      return;
    }
    var scanAt = skipBoot ? 0 : 1400;
    if (skipBoot) {
      obd.setAttribute("data-phase", "scan");
    } else {
      obd.setAttribute("data-phase", "boot");
      timers.push(setTimeout(function () { obd.setAttribute("data-phase", "scan"); }, scanAt));
    }
    timers.push(setTimeout(showResult, scanAt + 3200));
  }

  if (rescan) rescan.addEventListener("click", function () { run(true); });

  if (!("IntersectionObserver" in window)) {
    run(false);
    registerPageCleanup(function () { timers.forEach(clearTimeout); });
    return;
  }

  obd.setAttribute("data-phase", "boot");
  var observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          observer.unobserve(entry.target);
          run(false);
        }
      });
    },
    { root: null, rootMargin: "0px", threshold: 0.3 }
  );
  observer.observe(obd);
  registerPageCleanup(function () {
    timers.forEach(clearTimeout);
    observer.disconnect();
  });
}

function initWorkshopFilm() {
  "use strict";
  var dialog = document.querySelector(".film-dialog");
  if (!dialog) return;

  var player = dialog.querySelector("video");
  var teaser = document.querySelector(".hero__teaser");
  var toggle = document.querySelector(".hero__toggle");
  var motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var connection = navigator.connection;
  var visible = false;
  var paused = false;
  var observer;

  function syncTeaser() {
    if (!visible || paused || dialog.open || document.hidden || motion.matches ||
        (connection && (connection.saveData || /2g/.test(connection.effectiveType)))) {
      teaser.pause();
      return;
    }
    if (!teaser.hasAttribute("src")) teaser.src = teaser.dataset.src;
    teaser.play().catch(function () {});
  }

  teaser.addEventListener("playing", function () {
    teaser.classList.add("is-ready");
    toggle.hidden = false;
  });
  toggle.addEventListener("click", function () {
    paused = !paused;
    toggle.classList.toggle("is-paused", paused);
    toggle.setAttribute("aria-label", paused ? "Wznów zwiastun" : "Wstrzymaj zwiastun");
    syncTeaser();
  });
  if ("IntersectionObserver" in window) {
    observer = new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      syncTeaser();
    });
    observer.observe(teaser);
    document.addEventListener("visibilitychange", syncTeaser);
    motion.addEventListener("change", syncTeaser);
  }

  var playButton = dialog.querySelector(".film-player__play");
  var seek = dialog.querySelector(".film-player__seek");
  var time = dialog.querySelector(".film-player__time");
  var seeking = false;

  function formatTime(seconds) {
    if (!isFinite(seconds) || seconds < 0) seconds = 0;
    var whole = Math.floor(seconds);
    var rest = whole % 60;
    return Math.floor(whole / 60) + ":" + (rest < 10 ? "0" : "") + rest;
  }

  function syncPlayer() {
    var duration = player.duration;
    var ratio = isFinite(duration) && duration > 0 ? player.currentTime / duration : 0;
    if (!seeking) seek.value = Math.round(ratio * 1000);
    seek.style.setProperty("--progress", (seek.value / 10) + "%");
    time.textContent = formatTime(player.currentTime) + " / " + formatTime(duration);
  }

  function syncPlayState() {
    var playing = !player.paused && !player.ended;
    playButton.classList.toggle("is-playing", playing);
    playButton.setAttribute("aria-label", playing ? "Wstrzymaj" : "Odtwórz");
  }

  function togglePlay() {
    if (player.paused || player.ended) player.play().catch(function () {});
    else player.pause();
  }

  playButton.addEventListener("click", togglePlay);
  player.addEventListener("click", togglePlay);
  player.addEventListener("contextmenu", function (event) {
    event.preventDefault();
  });
  ["play", "pause", "ended"].forEach(function (name) {
    player.addEventListener(name, syncPlayState);
  });
  ["timeupdate", "durationchange", "loadedmetadata", "emptied"].forEach(function (name) {
    player.addEventListener(name, syncPlayer);
  });
  seek.addEventListener("input", function () {
    seeking = true;
    if (isFinite(player.duration)) player.currentTime = seek.value / 1000 * player.duration;
    syncPlayer();
  });
  seek.addEventListener("change", function () {
    seeking = false;
  });
  dialog.addEventListener("keydown", function (event) {
    if (event.key !== " " && event.key !== "k") return;
    if (event.target.tagName === "BUTTON") return;
    event.preventDefault();
    togglePlay();
  });

  function stopFilm() {
    player.pause();
    player.removeAttribute("src");
    player.load();
    syncTeaser();
  }

  // Bez obsługi dialogu linki otwierają plik MP4 bezpośrednio.
  if (typeof dialog.showModal === "function") {
    document.querySelectorAll("[data-film-open]").forEach(function (link) {
      link.setAttribute("aria-haspopup", "dialog");
      link.addEventListener("click", function (event) {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        var portrait = window.matchMedia("(orientation: portrait)").matches;
        dialog.classList.toggle("is-portrait", portrait);
        dialog.showModal();
        teaser.pause();
        player.src = portrait ? dialog.dataset.portraitSrc : link.href;
        player.play().catch(function () {});
      });
    });
    dialog.querySelector(".film-dialog__close").addEventListener("click", function () {
      dialog.close();
    });
    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener("close", stopFilm);
  }

  registerPageCleanup(function () {
    visible = false;
    if (observer) observer.disconnect();
    document.removeEventListener("visibilitychange", syncTeaser);
    motion.removeEventListener("change", syncTeaser);
    teaser.pause();
    if (dialog.open) dialog.close();
  });
}

function initAboutVideos() {
  var overhead = document.getElementById("videoOverhead");
  var inside = document.getElementById("videoInside");
  var section = document.getElementById("o-nas");
  if (!overhead || !inside || !section) return;

  var active = "overhead";
  var started = false;

  function showOverhead() {
    active = "overhead";
    overhead.classList.add("is-active");
    inside.classList.remove("is-active");
    overhead.currentTime = 0;
    overhead.play().catch(function () {});
  }

  function showInside() {
    active = "inside";
    inside.classList.add("is-active");
    overhead.classList.remove("is-active");
    inside.currentTime = 0;
    inside.play().catch(function () {});
  }

  overhead.addEventListener("ended", showInside);
  inside.addEventListener("ended", showOverhead);

  if (!("IntersectionObserver" in window)) {
    overhead.play().catch(function () {});
    return;
  }

  var observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          if (!started) {
            started = true;
            overhead.play().catch(function () {});
          } else {
            (active === "overhead" ? overhead : inside).play().catch(function () {});
          }
        } else {
          overhead.pause();
          inside.pause();
        }
      });
    },
    { root: null, rootMargin: "200px 0px", threshold: 0 }
  );

  observer.observe(section);
  registerPageCleanup(function () {
    observer.disconnect();
    overhead.pause();
    inside.pause();
  });
}

function hasEmbedConsent() {
  try {
    return window.localStorage.getItem("cookie-consent-embeds") === "granted";
  } catch (e) {
    return false;
  }
}

function loadEmbed(container) {
  if (!container || container.dataset.embedLoaded === "true") return;
  var iframe = document.createElement("iframe");
  iframe.src = container.getAttribute("data-embed-src");
  iframe.title = container.getAttribute("data-embed-title") || "";
  iframe.loading = "lazy";
  iframe.allowFullscreen = true;
  var allow = container.getAttribute("data-embed-allow");
  if (allow) iframe.setAttribute("allow", allow);
  var referrer = container.getAttribute("data-embed-referrer");
  if (referrer) iframe.referrerPolicy = referrer;
  container.dataset.embedLoaded = "true";
  container.innerHTML = "";
  container.appendChild(iframe);
}

function renderEmbedPlaceholder(container) {
  if (!container || container.dataset.embedLoaded === "true") return;
  var isMap = container.getAttribute("data-embed-kind") === "map";
  var text = isMap
    ? "Mapa Google - załaduj, aby zobaczyć lokalizację. Ładowanie spowoduje zapisanie plików cookies Google."
    : "Film z YouTube - załaduj, aby zobaczyć montaż w naszym warsztacie. Ładowanie spowoduje zapisanie plików cookies Google.";
  var btnLabel = isMap ? "Załaduj mapę" : "Załaduj film";

  var wrap = document.createElement("div");
  wrap.className = "embed-placeholder";

  var p = document.createElement("p");
  p.className = "embed-placeholder__text";
  p.textContent = text;

  var btn = document.createElement("button");
  btn.type = "button";
  btn.className = "btn btn--outline";
  btn.textContent = btnLabel;
  btn.addEventListener("click", function () {
    loadEmbed(container);
  });

  wrap.appendChild(p);
  wrap.appendChild(btn);
  container.innerHTML = "";
  container.appendChild(wrap);
}

function loadAllEmbeds() {
  var containers = document.querySelectorAll("[data-embed-src]");
  if (!containers.length) return;

  var cancelled = false;
  var idleHandle = null;
  var timeoutHandle = null;

  function apply() {
    if (cancelled) return;
    containers.forEach(function (container) {
      if (hasEmbedConsent()) {
        loadEmbed(container);
      } else {
        renderEmbedPlaceholder(container);
      }
    });
  }

  if ("requestIdleCallback" in window) {
    idleHandle = requestIdleCallback(apply, { timeout: 3000 });
  } else {
    timeoutHandle = setTimeout(apply, 1200);
  }

  function onConsentAccepted() {
    containers.forEach(loadEmbed);
  }
  window.addEventListener("cookieConsentEmbedsAccepted", onConsentAccepted);

  registerPageCleanup(function () {
    cancelled = true;
    if (idleHandle !== null && "cancelIdleCallback" in window) cancelIdleCallback(idleHandle);
    if (timeoutHandle !== null) clearTimeout(timeoutHandle);
    window.removeEventListener("cookieConsentEmbedsAccepted", onConsentAccepted);
  });
}

function initRouter() {
  if (!window.fetch || !window.history || !window.history.pushState || !window.DOMParser || !window.URL) return;

  var pageCache = {};
  var loadedScripts = {};
  var navSeq = 0;

  document.querySelectorAll("script[src]").forEach(function (s) {
    var raw = s.getAttribute("src") || "";
    if (raw.indexOf("js/") === 0 || raw.indexOf("/js/") === 0) {
      loadedScripts[raw.replace(/^\//, "").split("?")[0]] = true;
    }
  });

  function normalizePath(pathname) {
    var p = pathname || "/";
    p = p.replace(/\/index\.html$/i, "/");
    p = p.replace(/\.html$/i, "");
    if (p.length > 1 && p.charAt(p.length - 1) === "/") {
      p = p.slice(0, -1);
    }
    return p || "/";
  }

  var currentPath = normalizePath(window.location.pathname);

  function isInternalPageLink(link) {
    if (!link) return null;
    var href = link.getAttribute("href");
    if (!href) return null;
    if (link.target && link.target !== "_self") return null;
    if (link.hasAttribute("download")) return null;
    if ((link.getAttribute("rel") || "").indexOf("external") !== -1) return null;
    if (/^(mailto:|tel:|javascript:)/i.test(href)) return null;

    var url;
    try {
      url = new URL(link.href, window.location.href);
    } catch (e) {
      return null;
    }
    if (url.origin !== window.location.origin) return null;

    var extMatch = url.pathname.match(/\.([a-z0-9]+)$/i);
    if (extMatch && extMatch[1].toLowerCase() !== "html") return null;

    return url;
  }

  function fetchPageHtml(pathname) {
    if (pageCache[pathname]) return pageCache[pathname];

    var promise = fetch(pathname, { credentials: "same-origin" })
      .then(function (res) {
        var ct = res.headers.get("content-type") || "";
        if (!res.ok || ct.indexOf("text/html") === -1) {
          throw new Error("Non-HTML response");
        }
        return res.text();
      })
      .catch(function (err) {
        delete pageCache[pathname];
        throw err;
      });

    pageCache[pathname] = promise;
    return promise;
  }

  function canPrefetch() {
    var conn = navigator.connection;
    if (!conn) return true;
    if (conn.saveData) return false;
    if (conn.effectiveType && /2g/.test(conn.effectiveType)) return false;
    return true;
  }

  function maybePrefetch(target) {
    if (!canPrefetch() || !target || typeof target.closest !== "function") return;
    var link = target.closest("a[href]");
    var url = isInternalPageLink(link);
    if (!url) return;
    var targetPath = normalizePath(url.pathname);
    if (targetPath === currentPath) return;
    fetchPageHtml(targetPath).catch(function () {});
  }

  function preloadPageScripts(doc) {
    var pending = [];
    doc.querySelectorAll("script[src]").forEach(function (s) {
      var raw = s.getAttribute("src") || "";
      if (raw.indexOf("js/") !== 0 && raw.indexOf("/js/") !== 0) return;
      var normalized = raw.replace(/^\//, "");
      var base = normalized.split("?")[0];
      if (loadedScripts[base]) return;

      loadedScripts[base] = true;
      pending.push(new Promise(function (resolve) {
        var el = document.createElement("script");
        el.src = "/" + normalized;
        el.onload = resolve;
        el.onerror = resolve;
        document.body.appendChild(el);
      }));
    });
    return Promise.all(pending);
  }

  function runPageSpecificInits() {
    if (typeof window.initLightbox === "function") window.initLightbox();
    if (typeof window.initLpgCalc === "function") window.initLpgCalc();
    if (typeof window.initPolicyToc === "function") window.initPolicyToc();
  }

  function syncMeta(doc) {
    if (doc.title) document.title = doc.title;

    var newDesc = doc.querySelector('meta[name="description"]');
    var curDesc = document.querySelector('meta[name="description"]');
    if (newDesc && curDesc) curDesc.setAttribute("content", newDesc.getAttribute("content") || "");

    var newCanon = doc.querySelector('link[rel="canonical"]');
    var curCanon = document.querySelector('link[rel="canonical"]');
    if (newCanon && curCanon) curCanon.setAttribute("href", newCanon.getAttribute("href") || "");
  }

  function applyPage(doc, url, targetPath, pushHistory) {
    var newMain = doc.querySelector("main");
    var oldMain = document.querySelector("main");
    if (!newMain || !oldMain) throw new Error("Missing main element");

    cleanupPageContent();
    if (typeof window.cleanupLightbox === "function") window.cleanupLightbox();
    if (typeof window.cleanupPolicyToc === "function") window.cleanupPolicyToc();

    syncMeta(doc);

    var logoLink = document.getElementById("logoLink");
    if (logoLink) logoLink.setAttribute("href", targetPath === "/" ? "#top" : "/");

    if (pushHistory) {
      window.history.pushState({ path: targetPath }, "", url.pathname + url.search + url.hash);
    }
    currentPath = targetPath;

    var importedMain = document.importNode(newMain, true);
    oldMain.parentNode.replaceChild(importedMain, oldMain);

    var newLightbox = doc.getElementById("lightbox");
    if (newLightbox && !document.getElementById("lightbox")) {
      document.body.appendChild(document.importNode(newLightbox, true));
    }

    document.documentElement.style.scrollBehavior = "auto";
    if (url.hash) {
      var hashId = "";
      try {
        hashId = decodeURIComponent(url.hash.slice(1));
      } catch (e) {
        hashId = url.hash.slice(1);
      }
      var anchorTarget = hashId ? document.getElementById(hashId) : null;
      if (anchorTarget) {
        anchorTarget.scrollIntoView();
      } else {
        window.scrollTo(0, 0);
      }
    } else {
      window.scrollTo(0, 0);
    }
    document.documentElement.style.scrollBehavior = "";

    if (typeof syncHeaderAfterNav === "function") syncHeaderAfterNav();

    initPageContent();
    runPageSpecificInits();

    return importedMain;
  }

  function navigateTo(url, pushHistory) {
    var targetPath = normalizePath(url.pathname);
    var seq = ++navSeq;
    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    fetchPageHtml(targetPath)
      .then(function (html) {
        if (seq !== navSeq) return;
        var doc = new DOMParser().parseFromString(html, "text/html");
        if (!doc.querySelector("main")) throw new Error("Missing main element");

        return preloadPageScripts(doc).then(function () {
          if (seq !== navSeq) return;

          if (!reduceMotion && typeof document.startViewTransition === "function") {
            var vt = document.startViewTransition(function () {
              applyPage(doc, url, targetPath, pushHistory);
            });
            if (vt && vt.ready && vt.ready.catch) vt.ready.catch(function () {});
            if (vt && vt.finished && vt.finished.catch) vt.finished.catch(function () {});
            return;
          }

          if (reduceMotion) {
            applyPage(doc, url, targetPath, pushHistory);
            return;
          }

          var oldMain = document.querySelector("main");
          if (oldMain) oldMain.classList.add("is-page-leaving");
          setTimeout(function () {
            if (seq !== navSeq) return;
            var nextMain = applyPage(doc, url, targetPath, pushHistory);
            nextMain.classList.add("is-page-entering");
            nextMain.offsetHeight;
            nextMain.classList.remove("is-page-entering");
            nextMain.classList.add("is-page-entered");
            setTimeout(function () {
              nextMain.classList.remove("is-page-entered");
            }, 260);
          }, 160);
        });
      })
      .catch(function () {
        if (seq === navSeq) {
          window.location.href = url.href;
        }
      });
  }

  document.addEventListener("pointerover", function (e) {
    if (e.pointerType === "mouse") maybePrefetch(e.target);
  });
  document.addEventListener("focusin", function (e) {
    maybePrefetch(e.target);
  });
  document.addEventListener("touchstart", function (e) {
    maybePrefetch(e.target);
  }, { passive: true });

  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (!e.target || typeof e.target.closest !== "function") return;

    var link = e.target.closest("a[href]");
    var url = isInternalPageLink(link);
    if (!url) return;

    var targetPath = normalizePath(url.pathname);
    if (targetPath === currentPath) {
      if (!url.hash) {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
      return;
    }

    e.preventDefault();
    navigateTo(url, true);
  });

  window.addEventListener("popstate", function () {
    var targetPath = normalizePath(window.location.pathname);
    if (targetPath === currentPath) return;
    navigateTo(new URL(window.location.href), false);
  });
}


