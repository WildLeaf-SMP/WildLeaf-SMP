(() => {
  "use strict";
  const cfg = window.WILDLEAF_CONFIG || {};
  const $ = s => document.querySelector(s);
  const text = (s, v) => { const node = $(s); if (node) node.textContent = v; };
  text("[data-year]", new Date().getFullYear());
  const preview = new URLSearchParams(location.search).get("theme");
  const choice = ["spring", "valentine"].includes(preview) ? preview : cfg.seasonalTheme;
  const theme = choice === "valentine" || (choice !== "spring" && new Date().getMonth() === 1) ? "valentine" : "spring";
  document.documentElement.dataset.theme = theme;
  if (theme === "valentine") {
    text("[data-season-label]", "Season 1 · Valentine’s");
    text("[data-season-kicker]", "February theme");
    text("[data-season-name]", "Season One: Valentine’s");
    text("[data-season-banner]", "Valentine’s");
    text("[data-season-description]", "We're bringing a Valentine's look to WildLeaf this February, as a special twist on our spring season.");
    text("[data-season-status]", "Valentine’s");
    $('meta[name="theme-color"]').content = "#5b3644";
  }
  if (cfg.founderDisplayName) text("[data-founder-name]", cfg.founderDisplayName);
  const toggle = $(".menu-toggle"), menu = $("#nav-links");
  function closeMenu() {
    menu.dataset.open = "false";
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Open navigation");
  }
  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") !== "true";
    menu.dataset.open = String(open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  });
  menu.querySelectorAll("a").forEach(a => a.addEventListener("click", closeMenu));

  const address = typeof cfg.serverAddress === "string" ? cfg.serverAddress.trim() : "";
  const planned = typeof cfg.plannedAddress === "string" ? cfg.plannedAddress.trim() : "";
  const copy = $("[data-copy-address]"), status = $("[data-status]");
  text("[data-server-address]", address || planned || "Coming soon");
  if (address) {
    text("[data-address-label]", "Server IP");
    text("[data-status-text]", cfg.enableLiveStatus ? "Checking status…" : "Java server");
    text("[data-copy-message]", "Click Copy IP to connect.");
    text("[data-play-note]", "Here's how to join WildLeaf:");
    copy.disabled = false;
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(address);
        copy.textContent = "Copied!";
        text("[data-copy-message]", "Server address copied!");
        setTimeout(() => { copy.textContent = "Copy IP"; text("[data-copy-message]", "Click Copy IP to connect."); }, 2400);
      } catch {
        text("[data-copy-message]", "Copy the address above to join.");
      }
    });
  }

  const discord = $("[data-discord-link]");
  let invite = "";
  try {
    const url = new URL(cfg.discordInvite || "");
    if (url.protocol === "https:" && (url.hostname === "discord.gg" || (url.hostname === "discord.com" && url.pathname.startsWith("/invite/")))) invite = url.href;
  } catch { /* Not configured yet. */ }
  if (invite) {
    discord.href = invite;
    discord.target = "_blank";
    discord.rel = "noopener noreferrer";
    discord.removeAttribute("aria-disabled");
    text("[data-discord-text]", "Join our Discord");
  } else discord.setAttribute("tabindex","-1");

  async function getStatus() {
    if (!address || !cfg.enableLiveStatus) return;
    try {
      const res = await fetch("https://api.mcstatus.io/v2/status/java/" + encodeURIComponent(address), {signal: AbortSignal.timeout(8000), cache:"no-store"});
      if (!res.ok) throw new Error("Status check failed");
      const data = await res.json();
      if (data.online === true) {
        status.dataset.state = "online";
        text("[data-status-text]", typeof data.players?.online === "number" ? data.players.online + " players online" : "Online");
      } else if (data.online === false) {
        status.dataset.state = "offline";
        text("[data-status-text]", "Offline");
      } else throw new Error("Unknown status");
    } catch {
      status.dataset.state = "unknown";
      text("[data-status-text]", "Status unavailable");
    }
  }
  getStatus();
})();
