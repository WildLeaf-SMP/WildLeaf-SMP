(() => {
  "use strict";
  const cfg = window.WILDLEAF_CONFIG || {};
  const $ = (s) => document.querySelector(s);
  const set = (s,v) => { const el=$(s); if(el) el.textContent=v; };
  set("[data-year]",new Date().getFullYear());
  const preview=new URLSearchParams(location.search).get("theme");
  const choice=["spring","valentine"].includes(preview)?preview:cfg.seasonalTheme;
  const theme=choice==="valentine"||(choice!=="spring"&&new Date().getMonth()===1)?"valentine":"spring";
  document.documentElement.dataset.theme=theme;
  if(theme==="valentine"){
    set("[data-season-label]","Season 1 · Valentine’s");set("[data-season-banner]","Valentine’s");
    set("[data-season-name]","Season One: Valentine’s");set("[data-season-description]","February brings a Valentine's-themed twist to our first season.");
    set("[data-season-status]","Valentine’s");$('meta[name="theme-color"]').content="#3f2934";
  }
  if(cfg.founderDisplayName)set("[data-founder-name]",cfg.founderDisplayName);

  const menu=$(".nav-links"),toggle=$(".menu-toggle");
  const close=()=>{menu.dataset.open="false";toggle.setAttribute("aria-expanded","false");toggle.setAttribute("aria-label","Open navigation")};
  toggle.addEventListener("click",()=>{const open=toggle.getAttribute("aria-expanded")!=="true";menu.dataset.open=String(open);toggle.setAttribute("aria-expanded",String(open));toggle.setAttribute("aria-label",open?"Close navigation":"Open navigation")});
  menu.querySelectorAll("a").forEach(a=>a.addEventListener("click",close));
  const address=typeof cfg.serverAddress==="string"?cfg.serverAddress.trim():"";
  const planned=typeof cfg.plannedAddress==="string"?cfg.plannedAddress.trim():"";
  const copy=$("[data-copy-address]"),status=$("[data-status]");
  set("[data-server-address]",address||planned||"Coming soon");
  if(address){
    set("[data-address-label]","Server IP");set("[data-status-text]",cfg.enableLiveStatus?"Checking status…":"Java server");
    set("[data-copy-message]","Click Copy IP to connect.");set("[data-play-note]","Here's how to join WildLeaf:");
    copy.disabled=false;
    copy.addEventListener("click",async()=>{try{
      await navigator.clipboard.writeText(address);copy.textContent="Copied!";set("[data-copy-message]","Server address copied!");
      setTimeout(()=>{copy.textContent="Copy IP";set("[data-copy-message]","Click Copy IP to connect.");},2400);
    }catch{set("[data-copy-message]","Copy the address above to join.");}});
  }
  let invite="";
  try{const u=new URL(cfg.discordInvite||"");if(u.protocol==="https:"&&(u.hostname==="discord.gg"||(u.hostname==="discord.com"&&u.pathname.startsWith("/invite/"))))invite=u.href;}catch{}
  document.querySelectorAll("[data-discord-link],[data-discord-nav],[data-discord-strip],[data-discord-footer]").forEach(a=>{
    if(invite){a.href=invite;a.target="_blank";a.rel="noopener noreferrer";a.removeAttribute("aria-disabled");}
    else if(a.hasAttribute("data-discord-link")){a.removeAttribute("href");a.setAttribute("aria-disabled","true");a.setAttribute("tabindex","-1");set("[data-discord-text]","Invite coming soon");}
    else{a.href="#discord";a.removeAttribute("target");}
  });
  async function getStatus(){
    if(!address||!cfg.enableLiveStatus)return;
    try{const res=await fetch("https://api.mcstatus.io/v2/status/java/"+encodeURIComponent(address),{signal:AbortSignal.timeout(8000),cache:"no-store"});
      if(!res.ok)throw new Error("Status failed");const data=await res.json();
      if(data.online===true){status.dataset.state="online";set("[data-status-text]",typeof data.players?.online==="number"?data.players.online+" players online":"Online");}
      else if(data.online===false){status.dataset.state="offline";set("[data-status-text]","Offline");}
      else throw new Error("Unknown status");
    }catch{status.dataset.state="unknown";set("[data-status-text]","Status unavailable");}
  }

  // Only display plain text from the published feed; never inject Discord HTML.
  const clean=(v,max)=>typeof v==="string"?v.trim().slice(0,max):"";
  const isoDate=(v)=>{const d=new Date(v);return !Number.isNaN(d.getTime())?d:null};
  const formatDate=(v)=>{const d=isoDate(v);return d?d.toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"}):""};
  const safeImage=(v)=>typeof v==="string"&&/^announcement-assets\/[0-9]{16,22}\.(?:png|jpg|jpeg|webp|gif)$/i.test(v)?v:"";
  const el=(tag,cls,value)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(value!==undefined)e.textContent=value;return e;};
  function renderFeed(items){
    const posts=items.filter(p=>p&&/^[0-9]{16,22}$/.test(String(p.id))&&clean(p.title,160)).slice(0,8);
    if(!posts.length)return;
    const front=posts[0];
    set("[data-feature-category]","From Discord");set("[data-feature-date]",formatDate(front.publishedAt));
    set("[data-feature-title]",clean(front.title,160));
    const frontSummary=clean(front.body,230);
    set("[data-feature-summary]",frontSummary?frontSummary+(clean(front.body,5000).length>230?"…":""):"Check out the latest update from WildLeaf.");
    $("[data-feature-link]").href="#announcement-"+front.id;
    set("[data-feed-label]","Synced from the Discord announcements channel");
    const art=$("[data-season-art]"),heroImg=$("[data-feature-image]"),image=safeImage(front.image);
    if(image){heroImg.addEventListener("error",()=>{heroImg.hidden=true;art.hidden=false},{once:true});heroImg.src="./"+image;heroImg.hidden=false;art.hidden=true;}
    const feed=$("[data-news-feed]");
    feed.replaceChildren();
    posts.forEach((post,i)=>{
      const imgPath=safeImage(post.image),title=clean(post.title,160),body=clean(post.body,5000),summary=body.length>220?body.slice(0,220).trim()+"…":body;
      const card=el("article","news-card"+(imgPath?" with-photo":""));card.id="announcement-"+post.id;
      if(imgPath){const im=el("img","news-card-image");im.alt="Screenshot shared with the "+title+" announcement";im.loading="lazy";im.addEventListener("error",()=>{im.remove();card.classList.remove("with-photo");},{once:true});im.src="./"+imgPath;card.append(im);}
      const inner=el("div","news-card-content"),meta=el("div","news-meta");
      meta.append(el("span","category","Discord update"),el("time","",formatDate(post.publishedAt)));
      inner.append(meta,el("h3","",title));
      if(summary)inner.append(el("p","",summary));
      if(body.length>220){const details=el("details",""),sum=el("summary","","Read full update");details.append(sum,el("p","",body));inner.append(details);}
      card.append(inner);feed.append(card);
    });
  }
  async function loadAnnouncements(){
    if(!/^https?:$/.test(location.protocol))return;
    try{
      const result=await fetch("./announcements.json",{cache:"no-cache",signal:AbortSignal.timeout(5000)});
      if(!result.ok)return;
      const data=await result.json();
      if(Array.isArray(data.announcements))renderFeed(data.announcements);
    }catch{/* The initial news remains visible if syncing is unavailable. */}
  }
  getStatus();loadAnnouncements();
})();
