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

  // Only render safe elements from the published Discord feed.
  const clean=(v,max)=>typeof v==="string"?v.trim().slice(0,max):"";
  const isoDate=(v)=>{const d=new Date(v);return !Number.isNaN(d.getTime())?d:null};
  const formatDate=(v)=>{const d=isoDate(v);return d?d.toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"}):""};
  const safeImage=(v)=>typeof v==="string"&&/^announcement-assets\/[0-9]{16,22}\.(?:png|jpg|jpeg|webp|gif)$/i.test(v)?v:"";
  const el=(tag,cls,value)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(value!==undefined)e.textContent=value;return e;};
  // Render Discord Markdown as DOM elements, never as HTML.
  function safeLink(value){
    try{const url=new URL(value);return ["https:","http:"].includes(url.protocol)&&!url.username&&!url.password?url.href:"";}catch{return "";}
  }
  function appendInline(parent,source,depth=0){
    if(depth>8){parent.append(document.createTextNode(source));return;}
    const tokens=/\\([\\`*_~|#\[\]()<>{}])|`([^`\n]+)`|\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)|<(https?:\/\/[^\s>]+)>|(https?:\/\/[^\s<>]+)|\*\*\*([^\n]+?)\*\*\*|\*\*([^\n]+?)\*\*|__([^\n]+?)__|~~([^\n]+?)~~|\|\|([^\n]+?)\|\||\*([^*\n]+?)\*|_([^_\n]+?)_/gi;
    let pos=0,m;
    while((m=tokens.exec(source))){
      if(m.index>pos)parent.append(document.createTextNode(source.slice(pos,m.index)));
      const [raw,escaped,code,label,target,angle,plain,both,bold,under,strike,spoiler,italic,underscore]=m;
      if(escaped)parent.append(document.createTextNode(escaped));
      else if(code)parent.append(el("code","discord-code",code));
      else if(target||angle||plain){
        let url=target||angle||plain,suffix="";
        if(plain){const end=url.match(/[.,!?;:]+$/);if(end){suffix=end[0];url=url.slice(0,-suffix.length);}}
        const href=safeLink(url);
        if(href){const a=el("a","discord-link");a.href=href;a.target="_blank";a.rel="noopener noreferrer";if(label)appendInline(a,label,depth+1);else a.textContent=url;parent.append(a);if(suffix)parent.append(document.createTextNode(suffix));}
        else parent.append(document.createTextNode(raw));
      }else if(spoiler){
        const button=el("button","discord-spoiler");button.type="button";button.setAttribute("aria-label","Reveal spoiler");button.setAttribute("aria-pressed","false");
        button.textContent=spoiler;button.addEventListener("click",()=>{const revealed=button.getAttribute("aria-pressed")!=="true";button.setAttribute("aria-pressed",String(revealed));button.setAttribute("aria-label",revealed?"Hide spoiler":"Reveal spoiler");});parent.append(button);
      }else if(both){const strong=el("strong"),em=el("em");appendInline(em,both,depth+1);strong.append(em);parent.append(strong);}
      else{const tag=bold?"strong":under?"u":strike?"s":"em";const part=el(tag);appendInline(part,bold||under||strike||italic||underscore||raw,depth+1);parent.append(part);}
      pos=tokens.lastIndex;
    }
    if(pos<source.length)parent.append(document.createTextNode(source.slice(pos)));
  }
  function markdown(source){
    const out=el("div","discord-markdown"),lines=source.replace(/\r\n?/g,"\n").split("\n");
    let paragraph=[],list=null,quote=null;
    const flush=()=>{if(paragraph.length){const p=el("p");appendInline(p,paragraph.join("\n"));out.append(p);paragraph=[];}list=null;quote=null;};
    for(let i=0;i<lines.length;i++){
      const line=lines[i];let m;
      if(/^\s*```/.test(line)){
        flush();const code=[];for(i++;i<lines.length&&!/^\s*```/.test(lines[i]);i++)code.push(lines[i]);
        const pre=el("pre","discord-code-block");pre.append(el("code","",code.join("\n")));out.append(pre);continue;
      }
      if(!line.trim()){flush();continue;}
      if((m=line.match(/^(#{1,3})\s+(.+)$/))){flush();const h=el("h"+(m[1].length+3),"discord-heading");appendInline(h,m[2]);out.append(h);continue;}
      if((m=line.match(/^\s*(?:([-+*])|(\d+)[.)])\s+(.+)$/))){
        const kind=m[2]?"ol":"ul";
        if(paragraph.length)flush();quote=null;
        if(!list||list.tagName.toLowerCase()!==kind){list=el(kind,"discord-list");if(m[2])list.start=Number(m[2]);out.append(list);}
        const li=el("li");appendInline(li,m[3]);list.append(li);continue;
      }
      if((m=line.match(/^\s*(>>>|>)\s?(.*)$/))){
        if(paragraph.length)flush();list=null;
        if(!quote){quote=el("blockquote","discord-quote");out.append(quote);}
        if(quote.childNodes.length)quote.append(document.createTextNode("\n"));appendInline(quote,m[2]);
        if(m[1]===">>>"){if(i+1<lines.length){quote.append(document.createTextNode("\n"));appendInline(quote,lines.slice(i+1).join("\n"));}break;}continue;
      }
      if((m=line.match(/^-#\s+(.*)$/))){flush();const sub=el("p","discord-subtext");appendInline(sub,m[1]);out.append(sub);continue;}
      list=null;quote=null;paragraph.push(line);
    }
    flush();return out;
  }
  function plainSummary(source,max){
    const rendered=markdown(source);rendered.querySelectorAll(".discord-spoiler").forEach(node=>node.replaceWith(document.createTextNode("[spoiler]")));
    const plain=Array.from(rendered.children,node=>node.textContent).join(" ").replace(/\s+/g," ").trim();
    return plain.length>max?plain.slice(0,max).trim()+"…":plain;
  }
  function richTitle(element,value){element.replaceChildren();appendInline(element,value);}
  function renderFeed(items){
    const posts=items.filter(p=>p&&/^[0-9]{16,22}$/.test(String(p.id))&&clean(p.title,160)).slice(0,8);
    if(!posts.length)return;
    const front=posts[0];
    set("[data-feature-category]","From Discord");set("[data-feature-date]",formatDate(front.publishedAt));set("[data-feature-author]","By "+(clean(front.author,80)||"WildLeaf team"));
    richTitle($("[data-feature-title]"),clean(front.title,160));
    const frontSummary=plainSummary(clean(front.body,5000),230);
    set("[data-feature-summary]",frontSummary||"Check out the latest update from WildLeaf.");
    $("[data-feature-link]").href="#announcement-"+front.id;
    set("[data-feed-label]","Synced from the Discord announcements channel");
    const art=$("[data-season-art]"),heroImg=$("[data-feature-image]"),image=safeImage(front.image);
    if(image){heroImg.addEventListener("error",()=>{heroImg.hidden=true;art.hidden=false},{once:true});heroImg.src="./"+image;heroImg.hidden=false;art.hidden=true;}
    const feed=$("[data-news-feed]");
    feed.replaceChildren();
    posts.forEach((post,i)=>{
      const imgPath=safeImage(post.image),title=clean(post.title,160),body=clean(post.body,5000);
      const card=el("article","news-card"+(imgPath?" with-photo":""));card.id="announcement-"+post.id;
      if(imgPath){const im=el("img","news-card-image");im.alt="Screenshot shared with the "+title+" announcement";im.loading="lazy";im.addEventListener("error",()=>{im.remove();card.classList.remove("with-photo");},{once:true});im.src="./"+imgPath;card.append(im);}
      const inner=el("div","news-card-content"),meta=el("div","news-meta");
      meta.append(el("span","category","Discord update"),el("time","",formatDate(post.publishedAt)),el("span","news-author","By "+(clean(post.author,80)||"WildLeaf team")));
      const heading=el("h3");richTitle(heading,title);inner.append(meta,heading);
      if(body.length>650){const details=el("details",""),sum=el("summary","","Read full update");inner.append(el("p","",plainSummary(body,220)));details.append(sum,markdown(body));inner.append(details);}
      else if(body)inner.append(markdown(body));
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
