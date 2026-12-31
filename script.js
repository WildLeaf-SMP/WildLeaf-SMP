(() => {
  "use strict";
  const cfg = window.WILDLEAF_CONFIG || {};
  const select = s => document.querySelector(s);
  const set = (s, value) => { const node = select(s); if (node) node.textContent = value; };
  const currentYear = new Date().getFullYear();
  set("[data-year]", currentYear);
  const preview = new URLSearchParams(location.search).get("theme");
  const requested = ["spring", "valentine"].includes(preview) ? preview : cfg.seasonalTheme;
  const theme = requested === "valentine" || (requested !== "spring" && new Date().getMonth() === 1) ? "valentine" : "spring";
  document.documentElement.dataset.theme = theme;
  if (theme === "valentine") {
    set("[data-season-label]", "Season One · Valentine's");
    set("[data-season-status]", "VALENTINE'S");
    set("[data-season-kicker]", "February theme");
    set("[data-season-name]", "Love in bloom.");
    set("[data-season-description]", "A little extra warmth and a fresh seasonal look for the WildLeaf community.");
    set("[data-season-month]", "February");
    select('meta[name="theme-color"]').content = "#22171d";
  }
  if (cfg.founderDisplayName) set("[data-founder-name]", cfg.founderDisplayName);
  document.querySelectorAll(".team-avatar img").forEach(img => {
    const showFallback = () => { img.hidden = true; };
    img.addEventListener("error", showFallback);
    if (img.complete && img.naturalWidth === 0) showFallback();
  });

  const toggle = select(".menu-toggle");
  const menu = select("#navigation");
  const closeMenu = () => {
    menu.dataset.open = "false";
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Open menu");
  };
  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") !== "true";
    menu.dataset.open = String(open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  });
  menu.querySelectorAll("a").forEach(a => a.addEventListener("click", closeMenu));

  const serverAddress = typeof cfg.serverAddress === "string" ? cfg.serverAddress.trim() : "";
  const copy = select("[data-copy-address]");
  const status = select("[data-status]");
  if (serverAddress) {
    set("[data-server-address]", serverAddress);
    set("[data-server-note]", "Multiplayer → Add Server → Server Address");
    copy.disabled = false;
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(serverAddress);
        copy.textContent = "Copied!";
        set("[data-copy-message]", "Server address copied to your clipboard.");
        window.setTimeout(() => { copy.textContent = "Copy IP"; set("[data-copy-message]", ""); }, 2400);
      } catch {
        set("[data-copy-message]", "Copy the address above to join.");
      }
    });
    set("[data-status-text]", cfg.enableLiveStatus ? "Checking status…" : "Java server");
  }

  const discord = select("[data-discord-link]");
  let invite = "";
  try {
    const url = new URL(cfg.discordInvite || "");
    if (url.protocol === "https:" && (url.hostname === "discord.gg" || (url.hostname === "discord.com" && url.pathname.startsWith("/invite/")))) invite = url.href;
  } catch { /* no configured invite */ }
  if (invite) {
    discord.href = invite;
    discord.target = "_blank";
    discord.rel = "noopener noreferrer";
    discord.removeAttribute("aria-disabled");
    set("[data-discord-text]", "Join our Discord");
  } else {
    discord.removeAttribute("href");
    discord.setAttribute("tabindex", "-1");
  }

  async function getStatus() {
    if (!serverAddress || !cfg.enableLiveStatus) return;
    try {
      const res = await fetch("https://api.mcstatus.io/v2/status/java/" + encodeURIComponent(serverAddress), {signal: AbortSignal.timeout(8000), cache: "no-store"});
      if (!res.ok) throw new Error("Status check failed");
      const data = await res.json();
      if (data.online === true) {
        status.dataset.state = "online";
        set("[data-status-text]", typeof data.players?.online === "number" ? "Online · " + data.players.online + " players" : "Online");
      } else if (data.online === false) {
        status.dataset.state = "offline";
        set("[data-status-text]", "Currently offline");
      } else throw new Error("Unknown status");
    } catch {
      status.dataset.state = "unknown";
      set("[data-status-text]", "Status unavailable");
    }
  }
  getStatus();
})();
