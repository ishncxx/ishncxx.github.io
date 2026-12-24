/*! boot-intro.js: GRUB menu + boot log + tty login intro. No dependencies. */
(function () {
  "use strict";

  var USER_CFG = window.BOOT_CONFIG || {};
  var DEFAULTS = {
    user: "mirage",
    host: "site",
    command: "./launch.sh",
    grubEntries: ["ishncxx-os", "Advanced options for ishncxx-os", "UEFI Firmware Settings"],
    grubMs: 450,            // how long the GRUB menu shows
    logMs: 1300,            // boot log phase, stalls included
    logLines: 450,          // density of the flood
    maxLines: 90,           // lines kept on screen (performance)
    typeMs: 22,             // typing speed in the tty (lower = faster)
    pauseCount: 3,          // how many times the log stalls on a "slow process"
    pauseChoices: [40, 60, 90, 140],
    oncePerSession: false,  // true = only on the first visit per tab
    respectReducedMotion: true,
    timeScale: 1,           // 1 = about 3s total, 2 = about 6s, 0.5 = about 1.5s
    font: 'ui-monospace, "JetBrains Mono", Menlo, Consolas, monospace',
    colors: { bg: "#0d0d10", fg: "#edf2f4", muted: "#8d99ae", green: "#5ad18a", soft: "#f4acb7" },
    functions: ["init()", "loadConfig()", "render()", "mountRouter()", "hydrate()", "bindEvents()", "loadAssets()", "setupTheme()", "startAnimations()"],
    kernel: [
      "random: crng init done", "acpi: PCI Root Bridge [PCI0]", "usb 1-1: new high-speed USB device",
      "NET: Registered PF_INET protocol family", "EXT4-fs (nvme0n1p2): mounted filesystem",
      "snd_hda_intel: bound to audio controller", "input: AT Translated Set 2 keyboard",
      "Bluetooth: HCI device registered", "Freeing unused kernel image memory"
    ],
    services: [
      "Network Manager", "Audio Server", "Display Manager", "Theme Daemon",
      "Login Service", "Time Synchronization", "Bluetooth Service"
    ],
    slow: ["Network Manager Wait Online", "Display Manager", "Package Cache Update", "Bluetooth Service"]
  };
  var C = Object.assign({}, DEFAULTS, USER_CFG);
  var COL = Object.assign({}, DEFAULTS.colors, USER_CFG.colors);
    var S = Number(C.timeScale) > 0 ? Number(C.timeScale) : 1;
  C.grubMs *= S;
  C.logMs *= S;
  C.typeMs *= S;
  C.logLines = Math.round(C.logLines * S);                  // keeps the flood just as dense
  C.pauseCount = Math.max(1, Math.round(C.pauseCount * S)); // longer boot = more stalls
  C.pauseChoices = C.pauseChoices.map(function (p) { return p * S; });

  var forced = new URLSearchParams(location.search).has("boot"); // ?boot always replays
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var SEEN_KEY = "boot-intro-seen";

  function seen() { try { return sessionStorage.getItem(SEEN_KEY); } catch (e) { return null; } }
  function markSeen() { try { sessionStorage.setItem(SEEN_KEY, "1"); } catch (e) {} }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function frame() { return new Promise(function (r) { requestAnimationFrame(r); }); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function releasePage() {
    var p = document.getElementById("boot-preload");
    if (p) p.remove();
  }
  function announceDone() {
    document.documentElement.classList.add("boot-done");
    window.dispatchEvent(new CustomEvent("boot:done"));
  }

  var CSS =
    "#boot-intro{position:fixed;inset:0;z-index:2147483000;visibility:visible;overflow:hidden;" +
    "padding:1.25rem;background:" + COL.bg + ";color:" + COL.fg + ";font-family:" + C.font + ";" +
    "font-size:clamp(11px,1.4vw,15px);line-height:1.4;transition:opacity .3s}" +
    "#boot-intro *{box-sizing:border-box}" +
    "#boot-intro-screen{height:100%;display:flex;flex-direction:column;justify-content:flex-end;white-space:pre-wrap}" +
    "#boot-intro-screen.tty{justify-content:flex-start}" +
    "#boot-intro-screen.grub{justify-content:center;align-items:center;gap:1.5rem}" +
    "#boot-intro-skip{position:absolute;top:1rem;right:1rem;z-index:1;background:none;" +
    "border:1px solid " + COL.muted + ";color:" + COL.muted + ";font:inherit;padding:.35rem .8rem;cursor:pointer}" +
    "#boot-intro-skip:hover{color:" + COL.green + ";border-color:" + COL.green + "}" +
    "#boot-intro .ok,#boot-intro .ps1{color:" + COL.green + "}" +
    "#boot-intro .warn{color:" + COL.muted + "}" +
    "#boot-intro .grub-box{border:1px solid " + COL.green + ";width:min(560px,90vw);padding:.5rem 0}" +
    "#boot-intro .grub-title{text-align:center;padding-bottom:.5rem}" +
    "#boot-intro .grub-box ul{list-style:none;margin:0;padding:0}" +
    "#boot-intro .grub-box li{padding:.15rem 1rem}" +
    "#boot-intro .grub-box li.sel{background:" + COL.green + ";color:" + COL.bg + "}" +
    "#boot-intro .grub-help{width:min(560px,90vw);color:" + COL.muted + "}" +
    "#boot-intro .caret::after{content:'\\2588';margin-left:2px;animation:boot-blink 1s steps(1) infinite}" +
    "@keyframes boot-blink{50%{opacity:0}}";

  async function start() {
    if (!forced && ((C.respectReducedMotion && reduced) || (C.oncePerSession && seen()))) {
      releasePage();
      announceDone();
      return;
    }

    var style = document.createElement("style");
    style.textContent = CSS;
    document.head.appendChild(style);

    var root = document.documentElement;
    var prevOverflow = root.style.overflow;
    root.style.overflow = "hidden";

    var boot = document.createElement("div");
    boot.id = "boot-intro";
    boot.innerHTML =
      '<button id="boot-intro-skip" type="button">skip [Esc]</button>' +
      '<div id="boot-intro-screen"></div>';
    document.body.appendChild(boot);
    releasePage(); // the overlay now covers everything, so the page can be revealed behind it
    var screen = boot.querySelector("#boot-intro-screen");

    var cancelled = false;
    function onKey(e) { if (e.key === "Escape") finish(); }
    function finish() {
      if (cancelled) return;
      cancelled = true;
      markSeen();
      window.removeEventListener("keydown", onKey);
      announceDone();
      root.style.overflow = prevOverflow;
      boot.style.opacity = "0";
      boot.style.pointerEvents = "none";
      setTimeout(function () { boot.remove(); style.remove(); }, 350);
    }
    boot.querySelector("#boot-intro-skip").addEventListener("click", finish);
    window.addEventListener("keydown", onKey);

    function addHTML(html) { var d = document.createElement("div"); d.innerHTML = html; screen.appendChild(d); return d; }
    function add(text) { var d = document.createElement("div"); d.textContent = text; screen.appendChild(d); return d; }
    function setCaret(el) {
      screen.querySelectorAll(".caret").forEach(function (e) { e.classList.remove("caret"); });
      el.classList.add("caret");
    }
    async function type(el, text, speed) {
      setCaret(el);
      for (var i = 0; i < text.length; i++) {
        if (cancelled) return;
        el.textContent += text[i];
        await sleep(speed + Math.random() * speed * 0.5);
      }
    }

    // ---- phase 1: GRUB ----
    async function grub() {
      screen.className = "grub";
      screen.innerHTML =
        '<div class="grub-box"><div class="grub-title">GNU GRUB  version 2.12</div><ul>' +
        C.grubEntries.map(function (e, i) { return '<li class="' + (i === 0 ? "sel" : "") + '">' + esc(e) + "</li>"; }).join("") +
        "</ul></div>" +
        '<div class="grub-help">Use the \u2191 and \u2193 keys to select which entry is highlighted.<br>' +
        "Press enter to boot the selected OS.<br><br>" +
        "The highlighted entry will be executed automatically in 1s.</div>";
      await sleep(C.grubMs);
    }

    // ---- phase 2: boot log ----
    async function bootLog() {
      screen.className = "log";
      screen.innerHTML = "";

      function addRandomLine(t) {
        var stamp = t.toFixed(6).padStart(10);
        var r = Math.random();
        if (r < 0.35) add("[ " + stamp + " ] " + pick(C.kernel));
        else if (r < 0.65) addHTML('[  <span class="ok">OK</span>  ] Started ' + esc(pick(C.services)) + ".");
        else addHTML("[ " + stamp + " ] " + esc(C.host) + ": " + esc(pick(C.functions)) + ' ... <span class="ok">done</span>');
        while (screen.childElementCount > C.maxLines) screen.firstChild.remove();
      }

      var pauses = new Map();
      var wanted = Math.min(C.pauseCount, Math.max(0, C.logLines - 20));
      while (pauses.size < wanted) {
        pauses.set(10 + Math.floor(Math.random() * (C.logLines - 20)), pick(C.pauseChoices));
      }
      var pauseTotal = 0;
      pauses.forEach(function (v) { pauseTotal += v; });
      var floodMs = Math.max(500, C.logMs - pauseTotal);

      var done = 0, t = 0, flood = 0, last = performance.now();
      while (done < C.logLines) {
        if (cancelled) return;
        await frame();
        var now = performance.now();
        flood += now - last;
        last = now;
        var target = Math.min(C.logLines, Math.floor((C.logLines * flood) / floodMs));
        while (done < target) {
          if (pauses.has(done)) {
            var ms = pauses.get(done);
            pauses.delete(done);
            var name = pick(C.slow);
            var el = addHTML('[ <span class="warn">***</span> ] Starting ' + esc(name) + "...");
            await sleep(ms);
            if (cancelled) return;
            el.innerHTML = '[  <span class="ok">OK</span>  ] Started ' + esc(name) + ".";
            last = performance.now();
            break;
          }
          t += Math.random() * 0.03;
          addRandomLine(t);
          done++;
        }
      }
    }

    // ---- phase 3: tty ----
    async function tty() {
      screen.className = "tty";
      screen.innerHTML = "";
      add(C.host + " (tty1)");
      add("");
      var login = add(C.host + " login: ");
      await sleep(100 * S);   // before typing the username
      await type(login, C.user, C.typeMs);
      if (cancelled) return;
      await sleep(80 * S);    // after the username
      var pw = add("Password: ");
      setCaret(pw);
      await sleep(120 * S);   // the "password" pause
      if (cancelled) return;
      add("Last login: " + new Date().toString().slice(0, 24) + " on tty1");
      var line = addHTML('<span class="ps1">[' + esc(C.user) + "@" + esc(C.host) + ' ~]$</span> <span class="cmd"></span>');
      var cmd = line.querySelector(".cmd");
      await sleep(80 * S);    // before typing the command
      await type(cmd, C.command, C.typeMs);
      if (cancelled) return;
      await sleep(100 * S);   // after the command
    }

    await grub();
    if (!cancelled) await bootLog();
    if (!cancelled) await tty();
    finish();
  }

  if (document.body) start();
  else document.addEventListener("DOMContentLoaded", start);
})();
