{
const $=id=>document.getElementById(id);
const eur=n=>"€"+(Number(n)%1?Number(n).toFixed(2):Number(n).toLocaleString("en"));
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};

// ---- carousels ----
document.querySelectorAll("[data-car]").forEach(nav=>{
  const car=$(nav.dataset.car);
  const step=d=>{const c=car.querySelector(".tour");const w=c?c.getBoundingClientRect().width+18:300;car.scrollBy({left:d*w,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"})};
  nav.querySelector(".prev").addEventListener("click",()=>step(-1));
  nav.querySelector(".next").addEventListener("click",()=>step(1));
  car.addEventListener("keydown",e=>{if(e.key==="ArrowLeft")step(-1);if(e.key==="ArrowRight")step(1)});
});

// ---- round chooser on the home page (tools/wheel.py) ----
const wheel=$("wheel");
if(wheel){
  const sl=[...wheel.querySelectorAll(".wsl")],lb=[...wheel.querySelectorAll(".wlb")],pn=[...document.querySelectorAll(".wpn")],hub=$("wHub"),nd=$("wNd"),sec=$("choose");
  let cur=0,rot=0,byPointer=false,wasOn=false,touch=false,drag=null,swallow=false;
  const turn=a=>{rot+=((a-rot)%360+540)%360-180;nd.style.transform="rotate("+rot+"deg)"};
  const pick=(i,needle)=>{
    if(needle!==false)turn(+sl[i].dataset.a);
    if(i===cur)return;cur=i;
    [sl,lb,pn].forEach(l=>l.forEach((x,k)=>x.classList.toggle("on",k===i)));
    const s=sl[i],d=s.dataset;sec.style.backgroundColor=d.col;hub.style.color=d.col;
    $("wNum").textContent=d.num;$("wNoun").textContent=d.noun;
    // copy the link the way this page writes it (normal site: href, single-file version: data-go)
    hub.setAttribute("href",s.getAttribute("href"));if(s.dataset.go)hub.dataset.go=s.dataset.go;
  };
  sl.forEach((s,i)=>{
    s.addEventListener("pointerdown",e=>{byPointer=true;touch=e.pointerType!=="mouse";wasOn=i===cur});
    s.addEventListener("pointerenter",e=>{if(e.pointerType==="mouse"&&!drag)pick(i)});
    // a finger first chooses, a second tap on the same slice opens it; a mouse chooses by pointing, so its click opens
    s.addEventListener("click",e=>{if(byPointer&&touch&&!wasOn){e.preventDefault();e.stopPropagation()}byPointer=false;pick(i)});
    s.addEventListener("focus",()=>{if(!byPointer){pick(i);lb[i].classList.add("kb")}});
    s.addEventListener("blur",()=>{lb[i].classList.remove("kb")});
    s.addEventListener("dragstart",e=>e.preventDefault());
  });
  // the white middle turns like a dial
  hub.addEventListener("dragstart",e=>e.preventDefault());
  hub.addEventListener("pointerdown",e=>{drag={x:e.clientX,y:e.clientY,on:false};try{hub.setPointerCapture(e.pointerId)}catch(x){}});
  hub.addEventListener("pointermove",e=>{
    if(!drag)return;if(!drag.on&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<8)return;
    drag.on=true;nd.classList.add("drag");
    const b=wheel.getBoundingClientRect(),a=Math.atan2(e.clientY-b.top-b.height/2,e.clientX-b.left-b.width/2)*180/Math.PI+90;
    turn(a);pick(Math.round(((a%360+360)%360)/(360/sl.length))%sl.length,false);
  });
  const end=()=>{if(drag&&drag.on){swallow=true;setTimeout(()=>{swallow=false},60);nd.classList.remove("drag");turn(+sl[cur].dataset.a)}drag=null};
  hub.addEventListener("pointerup",end);hub.addEventListener("pointercancel",end);
  hub.addEventListener("click",e=>{if(swallow){e.preventDefault();e.stopPropagation();swallow=false}});
}

// ---- catalog filters (cards are already in the HTML, JS only hides/sorts) ----
const grid=$("grid");
if(grid){
  const cards=[...grid.querySelectorAll(".tour")];
  let cat="all",q="",max=15;
  const by=grid.dataset.by||"cat",more=$("more");
  const run=keep=>{
    if(keep!==true)max=15;
    const s=q.trim().toLowerCase(),o=$("sort").value;
    const vis=cards.filter(c=>(cat==="all"||c.dataset[by]===cat||(cat==="shore"&&c.dataset.shore==="1"))&&(!s||c.textContent.toLowerCase().includes(s)));
    const key={lo:c=>+c.dataset.price,hi:c=>-c.dataset.price,dur:c=>+c.dataset.hours,pop:c=>+c.dataset.rank}[o];
    vis.sort((a,b)=>key(a)-key(b));
    cards.forEach(c=>c.hidden=true);
    vis.forEach((c,i)=>{c.hidden=i>=max;grid.append(c)});
    if(more){more.hidden=vis.length<=max;more.textContent="Show more tours ("+(vis.length-max)+")"}
    $("count").textContent=vis.length+(vis.length===1?" tour":" tours")+(s?` matching "${q}"`:"");
    $("none").hidden=!!vis.length;
  };
  $("cats").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;cat=b.dataset.c;[...$("cats").children].forEach(x=>x.setAttribute("aria-pressed",x===b));run()});
  if(more)more.addEventListener("click",()=>{const n=max;max+=15;run(true);const c=[...grid.querySelectorAll(".tour")][n];if(c)c.focus({preventScroll:true})});
  $("sort").addEventListener("change",run);
  // excursions.html#islands: a slice of the wheel opens its tours
  const byHash=()=>{const b=[...$("cats").children].find(x=>"#"+x.dataset.c===location.hash);if(b){b.click();$("tours").scrollIntoView()}};
  addEventListener("hashchange",byHash);
  document.addEventListener("click",e=>{const a=e.target.closest('a[href^="#"]');if(a&&!e.defaultPrevented&&a.getAttribute("href")===location.hash)byHash()});
  const f=$("sForm");
  if(f){f.addEventListener("submit",e=>{e.preventDefault();q=$("q").value;cat="all";[...$("cats").children].forEach(x=>x.setAttribute("aria-pressed",x.dataset.c==="all"));run();$("tours").scrollIntoView()});
  $("q").addEventListener("input",()=>{if(!$("q").value){q="";run()}});}
  run();byHash();
}

// ---- apartment partners: remember which host sent the guest (h/<code>.html pages) ----
const hp=$("hostpage");
if(hp)store.set("dl-host",{code:hp.dataset.code,name:hp.dataset.name,until:Date.now()+(+hp.dataset.days)*864e5});
const host=(()=>{const h=store.get("dl-host",null);return h&&h.code&&h.until>Date.now()?h:null})();
const pf=$("pForm");
if(pf)pf.addEventListener("submit",e=>{
  e.preventDefault();
  const txt=`Prijava za partnera\nApartman: ${$("pApt").value}\nDio grada: ${$("pArea").value}\nIme: ${$("pName").value}\nKontakt: ${$("pContact").value}`;
  const box=document.createElement("div"),h=document.createElement("b"),pre=document.createElement("pre"),cp=document.createElement("button");
  box.className="ok";box.setAttribute("role","status");h.textContent="Prijava je spremna, još je pošaljite";pre.textContent=txt;box.append(h,pre);
  if(pf.dataset.wa){const a=document.createElement("a");a.className="btn";a.href="https://wa.me/"+pf.dataset.wa+"?text="+encodeURIComponent(txt);a.target="_blank";a.rel="noopener";a.textContent="Pošalji na WhatsApp";box.append(a," ")}
  if(pf.dataset.mail){const p=document.createElement("p");p.textContent="Ili pošaljite na "+pf.dataset.mail;box.append(p)}
  cp.type="button";cp.className="btn ghost";cp.textContent="Kopiraj";
  cp.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(txt);cp.textContent="Kopirano"}catch(err){cp.textContent="Označite tekst iznad i kopirajte"}});
  box.append(cp);$("pOk").replaceChildren(box);
});

// ---- booking form on tour pages ----
// sunset in Dubrovnik on "YYYY-MM-DD", in minutes after midnight, local time (same formula as sunset_min in tools/build.py)
function sunsetMin(v){
  const [y,m,d]=v.split("-").map(Number),n=Math.round((Date.UTC(y,m-1,d)-Date.UTC(y,0,1))/864e5)+1,g=2*Math.PI/365*(n-1+.75),C=Math.cos,S=Math.sin;
  const eq=229.18*(.000075+.001868*C(g)-.032077*S(g)-.014615*C(2*g)-.040849*S(2*g));
  const dc=.006918-.399912*C(g)+.070257*S(g)-.006758*C(2*g)+.000907*S(2*g)-.002697*C(3*g)+.00148*S(3*g),la=42.64*Math.PI/180;
  const ha=Math.acos(C(90.833*Math.PI/180)/(C(la)*C(dc))-Math.tan(la)*Math.tan(dc))*180/Math.PI;
  // summer time runs from the last Sunday of March to the last Sunday of October
  const last=k=>{const x=new Date(Date.UTC(y,k,31));return 31-x.getUTCDay()},sum=(m>3||m===3&&d>=last(2))&&(m<10||m===10&&d<last(9));
  return 720-4*(18.11-ha)-eq+(sum?120:60)}
function initBooking(bf){
  if(host){
    // the operator's own site does not know the host, so a referred guest books with this form instead
    bf.querySelectorAll('a.btn[href^="http"]').forEach(a=>{
      if(!a.href.startsWith("https://wa.me/")){a.remove();return}
      const u=new URL(a.href);u.searchParams.set("text",(u.searchParams.get("text")||"")+`\nRecommended by: ${host.name} (${host.code})`);a.href=u.href});
    const p=document.createElement("p");p.className="hostline";p.textContent="Recommended by "+host.name;bf.prepend(p);
  }
  const d=bf.dataset,child=+d.child||+d.price,group=d.group==="1";
  const live=!!d.live;let closed=[];
  const dt=new Date();dt.setDate(dt.getDate()+1);
  const tmr=dt.getFullYear()+"-"+String(dt.getMonth()+1).padStart(2,"0")+"-"+String(dt.getDate()).padStart(2,"0");
  $("bDate").min=tmr;if(!$("bDate").value)$("bDate").value=tmr;
  // tours that run only on some weekdays or part of the year ("days", 0 = Sunday, and "season" in tours.json): start on the first day that runs
  const days=d.days?d.days.split(",").map(Number):null,season=d.season?d.season.split(","):null;
  // "schedule" in tours.json ([[first "MM-DD", last "MM-DD", weekdays or null, [start times]], ...]): the days a tour runs and its start times in each part of the year
  const sched=d.sched?JSON.parse(d.sched):null,srow=x=>{const md=String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0");return sched.find(r=>md>=r[0]&&md<=r[1]&&(!r[2]||r[2].includes(x.getDay())))};
  const off=x=>{const md=String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0");return days&&!days.includes(x.getDay())||season&&(md<season[0]||md>season[1])||sched&&!srow(x)};
  if(days||season||sched){const a=$("bDate").value.split("-"),x=new Date(+a[0],+a[1]-1,+a[2]);while(off(x))x.setDate(x.getDate()+1);
    $("bDate").value=x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0")}
  let price=+d.price,tiers=[];try{tiers=JSON.parse(d.tiers||"[]")}catch(err){}
  const pct=(+d.dep||20)/100,maxG=tiers.length?tiers[tiers.length-1][0]:0;
  const over=()=>group&&maxG&&(+$("bAd").value||0)>maxG;
  const calc=()=>{const n=+$("bAd").value||0;
    if(group){if(!tiers.length)return price;for(let i=0;i<tiers.length;i++)if(n<=tiers[i][0])return tiers[i][1];return tiers[tiers.length-1][1]}
    const c=$("bCh");return n*price+(c?(+c.value||0):0)*child};
  const dep=()=>Math.round(calc()*pct*100)/100;
  const upd=()=>{const t=calc(),dp=dep();$("bTot").textContent=eur(t);$("bDep").textContent=eur(dp);$("bRest").textContent=eur(Math.round((t-dp)*100)/100);
    $("bTn").textContent=over()?"More than "+maxG+" guests: send the request and we will confirm the price for your group.":(d.tnote||"")};upd();
  bf.addEventListener("input",upd);
  /* steppers, time chips and calendar */
  const ar=$("bArea"),pk=$("bPick");
  // day trips: the guest writes a hotel or address, or shares the location, and gets the nearest stop. assets/pickups.js has the walking distances, made by tools/make_pickups.py
  if(ar&&pk&&ar.dataset.stops){const ho=$("bHotel"),sg=$("bSug"),gb=$("bGeo"),li=+ar.dataset.stops,first=pk.textContent;let A=null,loading=null,hit=null,own=false;
    const norm=x=>x.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").replace(/[^a-z0-9]+/g," ").trim();
    const DROP=/^(ulica|ul|street|st|dubrovnik|croatia|hrvatska|apartment|apartments|20000|20207)$/;
    const mk=(label,town,num,v)=>({label,town,num,la:42.5+v[0]/1e5,lo:17.8+v[1]/1e5,stop:v[2+2*li],walk:v[3+2*li]*10});
    const prep=()=>{const p=window.DLPICK;A={pts:[],st:[]};
      for(const n in p.near){const x=mk(n,"","",p.near[n].split(",").map(Number));x.k=norm(n);A.pts.push(x)}
      for(const n in p.addr){const [s,t]=n.split("|"),st={label:s,town:t,k:norm(s),kt:norm(t),h:p.addr[n].split(";").map(r=>{const c=r.split(",");return mk(s+" "+c[0],t,c[0],c.slice(1).map(Number))})};A.st.push(st)}};
    const load=()=>A?Promise.resolve():loading||(loading=new Promise((ok,no)=>{const s=document.createElement("script");s.src=ar.dataset.src;s.onload=()=>{prep();ok()};s.onerror=()=>{loading=null;no()};document.head.append(s)}));
    // every word typed has to start a word of the name
    const fits=(ws,k)=>{const w=k.split(" ");return ws.every(q=>w.some(x=>x.startsWith(q)))};
    const search=v=>{const all=norm(v).split(" ").filter(Boolean),num=all.length>1&&all.find((w,i)=>i&&/^\d{1,3}[a-z]?$/.test(w)),raw=all.filter(w=>!DROP.test(w)),ws=raw.length?raw:all,o=[];if(ws.join("").length<3)return o;
      const q=ws.join(" ");A.pts.forEach(p=>{if(fits(ws,p.k))o.push([p.k===norm(v)?0:p.k.replace(/^hotel /,"").startsWith(q)?2:4,p])});
      const w2=num?ws.filter(w=>w!==num):ws;if(w2.length)A.st.forEach(s=>{if(!fits(w2,s.k+" "+s.kt)||!w2.some(w=>(" "+s.k).includes(" "+w)))return;const ex=s.k===w2.join(" ")?1:3;
        if(num){const n=num.toUpperCase(),h=s.h.find(x=>x.num===n)||s.h.find(x=>parseInt(x.num)===parseInt(n));if(h)o.push([ex,h])}
        else{const same=s.h.every(x=>x.stop===s.h[0].stop);o.push([ex,same?Object.assign({},s.h[s.h.length>>1],{label:s.label}):{label:s.label,town:s.town,street:1}])}});
      return o.sort((a,b)=>a[0]-b[0]||a[1].label.length-b[1].label.length).map(x=>x[1])};
    const hide=()=>{sg.hidden=true;ho.setAttribute("aria-expanded","false")};
    const el=(t,x,c)=>{const e=document.createElement(t);if(x)e.textContent=x;if(c)e.className=c;return e};
    const say=t=>{pk.className="pkbox";pk.textContent=t};
    const show=()=>{const o=ar.selectedOptions[0];if(!ar.value)return say(first);if(!o.dataset.n)return say("Send your booking as it is. We find the best stop for you and send it with the time.");
      const cut=ar.value.lastIndexOf(", "),near=hit&&String(hit.stop)===o.dataset.n;pk.className="pkbox on";pk.textContent="";
      pk.append(el("span",near?"Your nearest pick-up stop":"Your pick-up stop"),el("b",ar.value.slice(0,cut)),/\d/.test(ar.value.slice(cut+2))?el("strong",ar.value.slice(cut+2)):el("span","We send you the time with your confirmation"));
      if(!o.dataset.at)pk.append(el("span","We send you the exact meeting place with your confirmation."));
      else if(near&&hit.walk>1500)pk.append(el("span","This is the closest stop on our route, about "+(hit.walk/1000).toFixed(1)+" km from you."+(/Royal Pizza/.test(ar.value)?" Guests from the Ploče side meet us at Pile.":" Write to us in the note and we look for something closer.")));
      else if(near)pk.append(el("span",hit.walk<60?"Right where you are staying":"About "+Math.max(1,Math.round(hit.walk/75))+" min on foot"));
      if(o.dataset.at){const a=el("a","Show the way on foot");a.target="_blank";a.rel="noopener";a.href="https://www.google.com/maps/dir/?api=1&travelmode=walking&destination="+o.dataset.at+(hit?"&origin="+hit.la.toFixed(5)+","+hit.lo.toFixed(5):"");pk.append(a)}};
    const setStop=n=>{const o=n==null?null:ar.querySelector('option[data-n="'+n+'"]');ar.value=o?o.value:"";show()};
    const take=p=>{hide();if(p.street){ho.value=p.label+" ";ho.focus();say("Add the house number in "+p.label+", so that we find the right stop.");return}
      own=false;hit=p;ho.value=p.label+(p.town&&p.town!=="Dubrovnik"?", "+p.town:"");setStop(p.stop)};
    const near=(la,lo)=>{let b=null,bd=1e9;const f=p=>{const d=Math.hypot((p.la-la)*111132,(p.lo-lo)*81880);if(d<bd){bd=d;b=p}};A.pts.forEach(f);A.st.forEach(s=>s.h.forEach(f));return[b,bd]};
    const place=(la,lo,text)=>{const [b,d]=near(la,lo);own=false;hide();
      if(!b||d>700){hit=null;ar.value="";return say("That place is outside our pick-up area. Write the hotel or address where you are staying.")}
      const at="("+la.toFixed(5)+", "+lo.toFixed(5)+")";hit={la,lo,at,stop:b.stop,walk:b.walk+d};ho.value=text+"near "+b.label+" "+at;setStop(b.stop)};
    const typed=()=>{if(!A)return;const v=ho.value;if(hit&&hit.at&&v.includes(hit.at))return;const c=v.match(/(?:@|q=|!3d|^|[(\s])(4[23]\.\d{3,})(?:,|%2C|!4d)\s*(1[78]\.\d{3,})/);
      if(c)return place(+c[1],+c[2],"");
      if(!own){hit=null;ar.value=""}
      const r=search(v),top=r.slice(0,6);sg.textContent="";
      top.forEach(p=>{const b=el("button",p.label);b.type="button";b.setAttribute("role","option");if(p.town)b.append(el("span",p.town));b.addEventListener("click",()=>take(p));sg.append(b)});
      sg.hidden=!top.length;ho.setAttribute("aria-expanded",String(!!top.length));
      if(own)return;
      // no need to tap when there is one clear answer
      const q=norm(v),ex=r.filter(p=>!p.street&&(p.k===q||norm(p.label)===q||norm(p.label+" "+p.town)===q)),sure=ex.length&&ex.every(p=>p.stop===ex[0].stop)?ex[0]:null;
      if(sure){hit=sure;if(top.length===1)hide();return setStop(sure.stop)}
      say(norm(v).length<3?first:top.length?"Tap your place in the list and we show your stop.":"We do not have this place in our list. Try the street and house number, share your location, or send the booking as it is and we find the stop for you.")};
    const need=()=>load().then(typed).catch(()=>say("Write where you are staying. We find the nearest stop and send it with the time."));
    ho.addEventListener("focus",()=>load().catch(()=>{}));ho.addEventListener("input",need);
    ho.addEventListener("keydown",ev=>{const b=[...sg.children];if(ev.key==="Escape")hide();else if(ev.key==="ArrowDown"&&b[0]&&!sg.hidden){ev.preventDefault();b[0].focus()}else if(ev.key==="Enter"&&b[0]&&!sg.hidden){ev.preventDefault();b[0].click()}});
    sg.addEventListener("keydown",ev=>{const e=document.activeElement;if(ev.key==="ArrowDown"&&e.nextSibling){ev.preventDefault();e.nextSibling.focus()}else if(ev.key==="ArrowUp"){ev.preventDefault();(e.previousSibling||ho).focus()}else if(ev.key==="Escape"){hide();ho.focus()}});
    document.addEventListener("click",ev=>{if(!ev.target.closest(".pkf"))hide()});
    ar.addEventListener("change",()=>{own=!!ar.value;if(!own&&hit)setStop(hit.stop);else show()});
    const noGeo=c=>say(c===1?"Your phone did not share the location. Allow it in the browser settings, or write your hotel or address above.":"We could not get your location. Write your hotel or address above.");
    gb.addEventListener("click",()=>{if(!navigator.geolocation)return noGeo(0);say("Finding you...");
      navigator.geolocation.getCurrentPosition(g=>load().then(()=>place(g.coords.latitude,g.coords.longitude,"My location, ")).catch(()=>noGeo(0)),x=>noGeo(x.code),{enableHighAccuracy:true,timeout:15000,maximumAge:60000})});
    // a booking without a stop still goes through, the agency finds the stop
    bf.addEventListener("submit",()=>{hide();if(!ar.value){ar.value="to be confirmed";show()}},true)}
  else if(ar&&pk){let pt={};try{pt=JSON.parse(pk.dataset.times||"{}")}catch(err){}
    ar.addEventListener("change",()=>{const t=pt[ar.value];pk.textContent=t?"Pick-up in "+ar.value+" at about "+t+". We send you the exact stop when we confirm.":pk.dataset.hint})}
  const fire=()=>bf.dispatchEvent(new Event("input",{bubbles:true}));
  bf.querySelectorAll(".stp button").forEach(b=>b.addEventListener("click",()=>{const f=$(b.dataset.f),v=(+f.value||0)+(+b.dataset.s);f.value=Math.max(+f.min||0,Math.min(+f.max||40,v));fire()}));
  // options of one tour (2 or 4 hours, Kotor or Split): each has its own price and its own id in the booking system
  const ow=$("bOpts");if(ow)ow.querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>{ow.querySelectorAll("button").forEach(x=>x.classList.remove("on"));b.classList.add("on");d.tour=b.dataset.id;price=+b.dataset.price;upd()}));
  const tw=$("bTimes");if(tw)tw.querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>{tw.querySelectorAll("button").forEach(x=>x.classList.remove("on"));b.classList.add("on");$("bTime").value=b.textContent}));
  // tours that follow the sun: "early" is the afternoon start that moves when the sun sets before 19:00, bSun is a start counted back from the sunset
  const hm=m=>Math.floor(m/60)+":"+String(m%60).padStart(2,"0");
  // start times that depend on the date: those of the day's "schedule" row, and with data-sun (minutes, "until_sunset" in tours.json) none later than that long before the sunset
  const dayTimes=()=>{const v=$("bDate").value;if(!v||!tw||!(sched||tw.dataset.sun))return;const a=v.split("-"),r=sched&&srow(new Date(+a[0],+a[1]-1,+a[2])),lim=tw.dataset.sun?sunsetMin(v)-tw.dataset.sun:1e9,bs=[...tw.querySelectorAll("button")];
    bs.forEach(b=>{const p=b.textContent.split(":");b.hidden=!!r&&!r[3].includes(b.textContent)||p[0]*60+ +p[1]>lim});
    const on=bs.find(b=>b.classList.contains("on"));if(!on||on.hidden){const f=bs.find(b=>!b.hidden);if(f)f.click()}};
  const sunTimes=()=>{dayTimes();const v=$("bDate").value,sb=$("bSun");if(!v||!(sb||tw&&tw.dataset.early))return;const s=sunsetMin(v);
    if(sb){const t=hm(Math.round((s-sb.dataset.before)/15)*15);$("bTime").value=t;sb.textContent="On your date: start at "+t+", sunset at "+hm(Math.round(s))+"."}
    if(tw&&tw.dataset.early){const [late,early]=tw.dataset.early.split(","),hide=s<1140?late:early,show=s<1140?early:late;
      tw.querySelectorAll("button").forEach(b=>{b.hidden=b.textContent===hide});
      if($("bTime").value===hide)[...tw.querySelectorAll("button")].find(b=>b.textContent===show).click()}};
  sunTimes();
  const cal=$("bCal"),db=$("bDateBtn");if(cal&&db){
    const MN=["January","February","March","April","May","June","July","August","September","October","November","December"],WD=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
    const iso=x=>x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0");
    const par=v=>{const a=v.split("-");return new Date(+a[0],+a[1]-1,+a[2])};
    const minD=par(tmr);
    // days the agency closed for this tour (only when the booking system is on)
    if(live)DLE.rpc("dle_tour_info",{p_tour:d.tour}).then(i=>{if(!i)return;closed=i.closed;if(!i.open){bf.querySelector("button[type=submit]").disabled=true;$("bTn").textContent="This tour is not running at the moment."}if(!cal.hidden)draw()}).catch(()=>{});
    let view=par($("bDate").value||tmr);view.setDate(1);
    const label=()=>{const x=par($("bDate").value);$("bDateTxt").textContent=WD[x.getDay()]+", "+x.getDate()+" "+MN[x.getMonth()]+" "+x.getFullYear()};
    const draw=()=>{const y=view.getFullYear(),m=view.getMonth(),first=(new Date(y,m,1).getDay()+6)%7,n=new Date(y,m+1,0).getDate(),sel=$("bDate").value;
      let h='<div class="calh"><button type="button" data-m="-1" aria-label="Previous month">‹</button><b>'+MN[m]+" "+y+'</b><button type="button" data-m="1" aria-label="Next month">›</button></div><div class="calg">';
      ["Mo","Tu","We","Th","Fr","Sa","Su"].forEach(w=>h+="<i>"+w+"</i>");for(let i=0;i<first;i++)h+="<span></span>";
      for(let dd=1;dd<=n;dd++){const x=new Date(y,m,dd),v=iso(x);h+='<button type="button" data-d="'+v+'"'+(x<minD||off(x)||closed.some(c=>v>=c[0]&&v<=c[1])?" disabled":"")+(v===sel?' class="on"':"")+">"+dd+"</button>"}
      cal.innerHTML=h+"</div>"};
    const open=o=>{cal.hidden=!o;db.setAttribute("aria-expanded",o?"true":"false");if(o)draw()};
    db.addEventListener("click",()=>open(cal.hidden));
    cal.addEventListener("click",ev=>{const b=ev.target.closest("button");if(!b)return;
      if(b.dataset.m){view.setMonth(view.getMonth()+(+b.dataset.m));const lim=new Date(minD.getFullYear(),minD.getMonth(),1);if(view<lim)view=lim;draw()}
      else if(b.dataset.d){$("bDate").value=b.dataset.d;label();sunTimes();open(false)}});
    label();if(location.hash==="#calendar")open(true)}
  const ERR={closed_day:"We are not running this tour on that day. Please pick another date.",full:"There are not enough places left on that departure. Please pick another date or time.",bad_date:"Please pick another date.",bad_guests:"Please check the number of guests.",
    bad_email:"Please check your email address.",bad_input:"Please check your name and phone number.",bad_time:"Please pick a start time.",not_bookable:"This tour cannot be booked at the moment.",too_many_requests:"Too many requests from this connection. Please try again in an hour."};
  // true = saved or refused by the booking system, false = it could not be reached
  const send=async()=>{
    const ok=$("bOk"),bt=bf.querySelector("button[type=submit]"),v=i=>$(i)?$(i).value:"";
    const box=document.createElement("div");box.className="ok";box.setAttribute("role","status");
    bt.disabled=true;ok.textContent="Sending...";
    try{
      const r=await DLE.rpc("dle_request_booking",{p_tour:d.tour,p_day:v("bDate"),p_time:v("bTime"),p_adults:+v("bAd"),p_children:+v("bCh")||0,p_name:v("bName"),p_email:v("bContact"),p_phone:v("bPhone"),
        p_pickup:v("bHotel")+(v("bArea")?" ("+v("bArea")+")":""),p_flight:v("bFlight"),p_note:v("bNote"),p_host:host?host.code:"",p_site:v("bSite")});
      const h=document.createElement("b"),p=document.createElement("p"),a=document.createElement("a");
      h.textContent="We have your request: "+r.ref;
      p.textContent=(r.total==null?"We will confirm the price for your group.":"Total "+eur(r.total)+", deposit "+eur(r.deposit)+".")+" Nothing is charged yet. We confirm your place first and then send you the deposit details. Keep the booking number.";
      a.className="btn ghost";a.href=d.root+"my-booking.html";a.textContent="Follow my booking";
      try{sessionStorage.setItem("dle-last",JSON.stringify({ref:r.ref,email:v("bContact")}))}catch(x){}
      box.append(h,p,a);["bName","bContact","bPhone","bNote"].forEach(i=>$(i).value="");
    }catch(x){
      if(!x.known){ok.textContent="";return false}
      box.textContent=ERR[x.message]||"Something went wrong. Please try again.";
    }finally{bt.disabled=false}
    ok.replaceChildren(box);return true};
  bf.addEventListener("submit",async e=>{
    e.preventDefault();
    if(live&&await send())return;
    const ref="DL-"+Math.random().toString(36).slice(2,7).toUpperCase();
    const ad=+$("bAd").value,ch=+($("bCh")?.value||0);
    const txt=`Booking request ${ref} (from Dubrovnik Local Excursions)\n${d.title}${ow?"\n"+ow.querySelector(".on").textContent:""}\nDate: ${$("bDate").value}\n${group?"Group size":"Adults"}: ${ad}${ch?`\nChildren: ${ch}`:""}${$("bTime")&&$("bTime").value?`\nStart time: ${$("bTime").value}`:""}\nTotal: ${eur(calc())}${over()?" (to be confirmed for this group size)":""}\nDeposit 20%: ${eur(dep())}\nPayable on the tour date: ${eur(Math.round((calc()-dep())*100)/100)}\nName: ${$("bName").value}\nContact: ${$("bContact").value}${$("bPhone")?", "+$("bPhone").value:""}${$("bHotel")?`\nPick-up: ${$("bHotel").value}${$("bArea").value?" ("+$("bArea").value+")":""}`:""}${$("bFlight")&&$("bFlight").value?`\nFlight: ${$("bFlight").value}`:""}${$("bNote").value?`\nNotes: ${$("bNote").value}`:""}${host?`\nRecommended by: ${host.name} (${host.code})`:""}`;
    const all=store.get("dl-reqs",[]);all.unshift({ref,title:d.title,date:$("bDate").value,total:calc(),deposit:dep()});store.set("dl-reqs",all);
    const ok=$("bOk");ok.innerHTML="";
    const box=document.createElement("div");box.className="ok";box.setAttribute("role","status");
    const h=document.createElement("b");h.textContent=live?"We could not reach the booking system. Please send us this request yourself:":"Request "+ref+" ready";
    const pre=document.createElement("pre");pre.textContent=txt;
    box.append(h,pre);
    if(d.wa){const a=document.createElement("a");a.className="btn";a.href="https://wa.me/"+d.wa+"?text="+encodeURIComponent(txt);a.textContent="Send on WhatsApp";a.target="_blank";a.rel="noopener";box.append(a," ")}
    if(d.mail){const p=document.createElement("p");p.className="small mut";p.textContent="Or email it to "+d.mail;box.append(p)}
    const cp=document.createElement("button");cp.type="button";cp.className="btn ghost";cp.textContent="Copy details";
    cp.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(txt);cp.textContent="Copied"}catch(err){cp.textContent="Select the text above to copy"}});
    box.append(cp);ok.append(box);
    if(!live)["bName","bContact","bNote"].forEach(i=>$(i).value="");
  });
}
if($("bForm"))initBooking($("bForm"));
}

/* interactive bus map */
(function(){var el=document.getElementById("busmap");if(!el)return;var L;try{L=JSON.parse(el.getAttribute("data-lines"))}catch(x){return}
var info=document.getElementById("businfo"),paths=el.querySelectorAll(".bl"),nodes=el.querySelectorAll(".bn"),btns=el.querySelectorAll(".bb"),tabs=el.querySelectorAll(".bmt button"),views=el.querySelectorAll(".busmap");
function view(v){var i;for(i=0;i<views.length;i++)views[i].hidden=views[i].getAttribute("data-v")!=v;for(i=0;i<tabs.length;i++)tabs[i].setAttribute("aria-pressed",tabs[i].getAttribute("data-v")==v)}
for(var t0=0;t0<tabs.length;t0++)tabs[t0].addEventListener("click",function(){view(this.getAttribute("data-v"))});
function esc(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;")}
function now(){var d=new Date(),h,m,wd;try{var p=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Zagreb",hour:"2-digit",minute:"2-digit",weekday:"short",hour12:false}).formatToParts(d);
for(var i=0;i<p.length;i++){if(p[i].type=="hour")h=+p[i].value;if(p[i].type=="minute")m=+p[i].value;if(p[i].type=="weekday")wd=p[i].value}}catch(x){}
if(h==null){h=d.getHours();m=d.getMinutes();wd=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][d.getDay()]}return{min:(h%24)*60+m,wd:wd,txt:(h%24<10?"0":"")+(h%24)+":"+(m<10?"0":"")+m}}
function runs(w,wd){w=w.toLowerCase();if(w.indexOf("every day")>=0||w.indexOf("see note")>=0)return true;if(wd=="Sun")return w.indexOf("sunday")>=0;if(wd=="Sat")return w.indexOf("saturday")>=0;return w.indexOf("working")>=0}
function mins(t){var a=t.split(":");return(+a[0])*60+(+a[1])}
function show(id){var i,k;for(i=0;i<paths.length;i++){k=paths[i].getAttribute("data-l")==id;paths[i].style.opacity=id?(k?1:.1):.9;paths[i].style.strokeWidth=id&&k?8:""}
if(id=="3A")view("river");else if(id=="10")view("coast");else if(id=="1A"||id=="1B")view("river");else if(id)view("city");
for(i=0;i<nodes.length;i++){k=(" "+nodes[i].getAttribute("data-on")+" ").indexOf(" "+id+" ")>=0;nodes[i].style.opacity=id?(k?1:.25):1}
for(i=0;i<btns.length;i++)btns[i].style.outline=btns[i].getAttribute("data-l")==id?"3px solid #111418":"none";
if(!id){info.innerHTML='<p class="mut">Tap a line number to see its route on the map, where it goes and the next buses.</p>';return}
var l;for(i=0;i<L.length;i++)if(L[i].i==id)l=L[i];if(!l)return;var n=now(),h='<h3><span class="ln" style="background:'+l.c+'">'+esc(l.i)+'</span> '+esc(l.n)+'</h3><p>'+esc(l.r)+'</p><p class="mut">'+esc(l.u)+'</p>',any=false;
for(i=0;i<l.d.length;i++){var d=l.d[i];if(!runs(d.w,n.wd))continue;any=true;h+='<div class="dep2"><h3>From '+esc(d.f)+' <small>'+esc(d.w)+'</small></h3>';
if(d.t&&d.t.length){var nx=[];for(k=0;k<d.t.length;k++){var t=mins(d.t[k]);if(t>=n.min)nx.push(d.t[k])}
h+=nx.length?'<p><b>Next buses:</b></p><p class="times"><span>'+nx.slice(0,4).join("</span><span>")+'</span></p>':'<p><b>No more buses today.</b> First bus tomorrow at '+d.a+'.</p>'}
else h+='<p><b>First '+d.a+', last '+d.z+'.</b> '+esc(d.q)+'</p>';h+='</div>'}
if(!any)h+='<p><b>This line does not run today.</b></p>';
h+='<p class="mut small">Dubrovnik time now: '+n.txt+'. Scheduled times, not live.</p><p><a class="btn ghost" href="'+l.h+'">Full timetable for bus '+esc(l.i)+'</a></p>';info.innerHTML=h}
for(var i=0;i<btns.length;i++)btns[i].addEventListener("click",function(){show(this.getAttribute("data-l")||"")});
for(i=0;i<paths.length;i++)paths[i].addEventListener("click",function(){show(this.getAttribute("data-l"))});
var q=location.hash.match(/line-([0-9a-z]+)/i);if(q)show(q[1].toUpperCase())})();
