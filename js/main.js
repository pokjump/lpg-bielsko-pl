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
    initXmas,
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

function isXmasSeason(date) {
  var m = date.getMonth();
  var d = date.getDate();
  return (m === 11 && d >= 1) || (m === 0 && d <= 6);
}

function xmasRandom(seed) {
  var s = seed >>> 0;
  return function () {
    s = (s + 0x6d2b79f5) >>> 0;
    var t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function xmasNum(n) {
  return n.toFixed(1);
}

function initXmas() {
  if (!isXmasSeason(new Date())) return;
  var header = document.getElementById("siteHeader");
  if (header && !header.querySelector(".xmas-lights")) {
    initXmasLights(header);
    initXmasCaps(header);
  }
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  initXmasSnow();
}

function initXmasLights(header) {
  var svgNS = "http://www.w3.org/2000/svg";
  var colors = ["red", "gold", "green", "blue", "warm"];
  var strip = document.createElement("div");
  strip.className = "xmas-lights";
  strip.setAttribute("aria-hidden", "true");
  header.insertBefore(strip, header.firstChild);

  var builtWidth = 0;
  function build() {
    var width = strip.clientWidth || window.innerWidth;
    if (width === builtWidth) return;
    builtWidth = width;
    strip.textContent = "";

    var rand = xmasRandom(7);
    var span = width < 768 ? 86 : 116;
    var top = 1.5;
    var segments = Math.ceil(width / span) + 1;
    var x0 = -span / 2;
    var d = "M" + xmasNum(x0) + " " + top;
    var bulbs = [];

    for (var i = 0; i < segments; i++) {
      var x1 = x0 + span;
      var sag = 8 + rand() * 4;
      var cx = (x0 + x1) / 2;
      var cy = top + sag * 2;
      d += " Q" + xmasNum(cx) + " " + xmasNum(cy) + " " + xmasNum(x1) + " " + top;
      [0.3, 0.72].forEach(function (base) {
        var t = base + (rand() - 0.5) * 0.08;
        var u = 1 - t;
        bulbs.push({
          x: u * u * x0 + 2 * u * t * cx + t * t * x1,
          y: u * u * top + 2 * u * t * cy + t * t * top,
          a: Math.atan2(2 * u * (cy - top) + 2 * t * (top - cy), 2 * u * (cx - x0) + 2 * t * (x1 - cx)) * 180 / Math.PI
        });
      });
      x0 = x1;
    }

    var svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("class", "xmas-lights__wire");
    svg.setAttribute("width", String(width));
    svg.setAttribute("height", "32");
    svg.setAttribute("viewBox", "0 0 " + width + " 32");
    svg.setAttribute("focusable", "false");
    ["xmas-lights__cord", "xmas-lights__twist"].forEach(function (cls) {
      var path = document.createElementNS(svgNS, "path");
      path.setAttribute("class", cls);
      path.setAttribute("d", d);
      svg.appendChild(path);
    });
    strip.appendChild(svg);

    var offset = Math.floor(rand() * colors.length);
    bulbs.forEach(function (b, idx) {
      if (b.x < -12 || b.x > width + 12) return;
      var bulb = document.createElement("span");
      bulb.className = "xmas-lights__bulb xmas-lights__bulb--" + colors[(idx + offset) % colors.length];
      bulb.style.left = xmasNum(b.x) + "px";
      bulb.style.top = xmasNum(b.y - 1) + "px";
      bulb.style.transform = "rotate(" + xmasNum(b.a * 0.8) + "deg)";
      var swing = document.createElement("span");
      swing.className = "xmas-lights__swing";
      swing.style.animationDuration = xmasNum(3.6 + rand() * 2.8) + "s";
      swing.style.animationDelay = "-" + xmasNum(rand() * 6) + "s";
      var glass = document.createElement("span");
      glass.className = "xmas-lights__glass";
      glass.style.setProperty("--twinkle", xmasNum(2.8 + rand() * 3.4) + "s");
      glass.style.setProperty("--twinkle-delay", "-" + xmasNum(rand() * 6) + "s");
      swing.appendChild(glass);
      bulb.appendChild(swing);
      strip.appendChild(bulb);
    });
  }

  build();
  window.addEventListener("resize", build, { passive: true });
}

function xmasCapPath(w, rand) {
  var base = 6;
  var n = Math.max(4, Math.round(w / 11));
  var pts = [];
  for (var i = 0; i <= n; i++) {
    var taper = Math.pow(Math.sin(Math.PI * i / n), 0.6);
    pts.push([w * i / n, base - taper * (1.8 + rand() * 2.8)]);
  }
  var d = "M0 " + base;
  d += " L" + xmasNum((pts[0][0] + pts[1][0]) / 2) + " " + xmasNum((pts[0][1] + pts[1][1]) / 2);
  for (var j = 1; j < n; j++) {
    d += " Q" + xmasNum(pts[j][0]) + " " + xmasNum(pts[j][1]) + " " + xmasNum((pts[j][0] + pts[j + 1][0]) / 2) + " " + xmasNum((pts[j][1] + pts[j + 1][1]) / 2);
  }
  d += " L" + xmasNum(w) + " " + base;

  var x = w;
  d += " L" + xmasNum(w) + " " + (base + 0.5);
  while (x > 0) {
    var nx = Math.max(0, x - (10 + rand() * 14));
    var ny = base + 0.5 + Math.pow(Math.sin(Math.PI * nx / w), 0.6) * (0.8 + rand() * 1.4);
    var mx = xmasNum((x + nx) / 2);
    if (nx > 12 && nx < w - 12 && rand() < 0.3) {
      var drop = 3.5 + rand() * 4.5;
      var hw = 1.6 + rand() * 1.4;
      d += " Q" + mx + " " + xmasNum(ny + 0.8) + " " + xmasNum(nx + hw) + " " + xmasNum(ny);
      d += " C" + xmasNum(nx + hw) + " " + xmasNum(ny + drop) + " " + xmasNum(nx - hw) + " " + xmasNum(ny + drop) + " " + xmasNum(nx - hw) + " " + xmasNum(ny);
      x = nx - hw;
    } else {
      d += " Q" + mx + " " + xmasNum(ny + 0.8) + " " + xmasNum(nx) + " " + xmasNum(ny);
      x = nx;
    }
  }
  return d + " Z";
}

function initXmasCaps(header) {
  var svgNS = "http://www.w3.org/2000/svg";
  var caps = [];
  var targets = header.querySelectorAll(".site-header__nav, .site-header__cta, .site-header__actions");
  Array.prototype.forEach.call(targets, function (el, i) {
    el.classList.add("has-xmas-cap");
    var svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("class", "xmas-cap");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.setAttribute("preserveAspectRatio", "none");
    var path = document.createElementNS(svgNS, "path");
    svg.appendChild(path);
    el.appendChild(svg);
    caps.push({ svg: svg, path: path, seed: 11 + i * 17, width: 0 });
  });

  function build() {
    caps.forEach(function (cap) {
      var w = cap.svg.getBoundingClientRect().width;
      if (!w || Math.abs(w - cap.width) < 1) return;
      cap.width = w;
      cap.svg.setAttribute("viewBox", "0 0 " + xmasNum(w) + " 16");
      cap.path.setAttribute("d", xmasCapPath(w, xmasRandom(cap.seed)));
    });
  }

  build();
  window.addEventListener("resize", build, { passive: true });
}

function initXmasSnow() {
  var canvas = document.createElement("canvas");
  canvas.className = "xmas-snow";
  canvas.setAttribute("aria-hidden", "true");
  var ctx = canvas.getContext("2d");
  if (!ctx) return;
  document.body.appendChild(canvas);

  var color = getComputedStyle(document.documentElement).getPropertyValue("--xmas-snow").trim() || "#ffffff";
  var sprite = document.createElement("canvas");
  sprite.width = 64;
  sprite.height = 64;
  var sctx = sprite.getContext("2d");
  var grad = sctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(0, 0, 0, 1)");
  grad.addColorStop(0.42, "rgba(0, 0, 0, 0.95)");
  grad.addColorStop(0.7, "rgba(0, 0, 0, 0.3)");
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, 64, 64);
  sctx.globalCompositeOperation = "source-in";
  sctx.fillStyle = color;
  sctx.fillRect(0, 0, 64, 64);

  var flakes = [];
  var bokeh = [];
  var width = 0;
  var height = 0;
  var rafId = null;
  var last = 0;
  var started = 0;
  var time = 0;
  var scrollShift = 0;
  var lastScroll = window.scrollY;
  var pointer = { x: -9999, y: -9999 };
  var repel = 90;

  function makeFlake(fromTop) {
    var z = Math.pow(Math.random(), 1.35);
    return {
      x: Math.random() * width,
      y: fromTop ? -12 - Math.random() * 40 : Math.random() * height,
      z: z,
      size: 5 + z * 8 + z * z * 6,
      a: 0.45 + z * 0.45,
      vx: 0,
      vy: 11 + z * 40,
      sway: 5 + z * 18,
      phase: Math.random() * Math.PI * 2,
      freq: 0.25 + Math.random() * 0.55
    };
  }

  function makeBokeh(fromTop) {
    return {
      x: Math.random() * width,
      y: fromTop ? -40 : Math.random() * height,
      z: 1.4,
      size: 22 + Math.random() * 16,
      a: 0.06 + Math.random() * 0.05,
      vx: 0,
      vy: 55 + Math.random() * 20,
      sway: 24 + Math.random() * 16,
      phase: Math.random() * Math.PI * 2,
      freq: 0.2 + Math.random() * 0.2
    };
  }

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var target = Math.round(Math.min(120, Math.max(28, width * height / 14000)));
    while (flakes.length < target) flakes.push(makeFlake(false));
    flakes.length = target;
    var bokehTarget = width >= 1024 ? 3 : 0;
    while (bokeh.length < bokehTarget) bokeh.push(makeBokeh(false));
    bokeh.length = bokehTarget;
  }

  function step(list, i, dt, wind, shift, fade, respawn) {
    var f = list[i];
    f.phase += f.freq * dt;
    var dx = f.x - pointer.x;
    var dy = f.y - pointer.y;
    var d2 = dx * dx + dy * dy;
    if (d2 < repel * repel && d2 > 1) {
      var dist = Math.sqrt(d2);
      var force = (1 - dist / repel) * 320 * (0.4 + f.z);
      f.vx += dx / dist * force * dt;
      f.y += dy / dist * force * dt * 0.15;
    }
    f.vx *= Math.exp(-2.4 * dt);
    f.x += (wind * (0.35 + f.z) + f.vx) * dt;
    f.y += f.vy * dt - shift * (0.06 + f.z * 0.22);
    if (f.y > height + f.size) {
      list[i] = respawn(true);
      return;
    }
    if (f.y < -60) f.y += height + 80;
    if (f.x < -f.size) f.x += width + f.size * 2;
    else if (f.x > width + f.size) f.x -= width + f.size * 2;
    ctx.globalAlpha = f.a * fade;
    var s = f.size;
    ctx.drawImage(sprite, f.x + Math.sin(f.phase) * f.sway - s / 2, f.y - s / 2, s, s);
  }

  function frame(now) {
    if (!started) started = now;
    var dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    time += dt;
    var fade = Math.min(1, (now - started) / 2500);
    var wind = 9 * Math.sin(time * 0.13) + 5 * Math.sin(time * 0.41 + 1.7) + 3 * Math.sin(time * 0.9 + 0.4);
    var shift = Math.max(-200, Math.min(200, scrollShift));
    scrollShift = 0;
    ctx.clearRect(0, 0, width, height);
    for (var i = 0; i < flakes.length; i++) step(flakes, i, dt, wind, shift, fade, makeFlake);
    for (var j = 0; j < bokeh.length; j++) step(bokeh, j, dt, wind, shift, fade, makeBokeh);
    ctx.globalAlpha = 1;
    rafId = window.requestAnimationFrame(frame);
  }

  function start() {
    if (rafId === null) {
      last = 0;
      rafId = window.requestAnimationFrame(frame);
    }
  }

  function stop() {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  resize();
  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("scroll", function () {
    var y = window.scrollY;
    scrollShift += y - lastScroll;
    lastScroll = y;
  }, { passive: true });
  document.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse") return;
    pointer.x = e.clientX;
    pointer.y = e.clientY;
  }, { passive: true });
  document.documentElement.addEventListener("mouseleave", function () {
    pointer.x = -9999;
    pointer.y = -9999;
  });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stop();
    else start();
  });
  start();
}
