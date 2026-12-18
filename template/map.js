/* Map scenes for story.html: bg "map" + scene.map = {view, to, highlight, rivers, routes, pins, glow}.
   Geometry comes from map/world.js (Natural Earth 1:50m, pre-projected to Web Mercator world pixels). */
(function(){
const WD = window.WORLD || {W:8192, land:'', lakes:'', rivers:[], countries:{}};
const W = WD.W, OL = 'stroke="#0b1d3a" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const easeOut=x=>1-Math.pow(1-clamp(x),3);
const easeIO=x=>{x=clamp(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;};
const easeBack=x=>{x=clamp(x);const c=1.7;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2);};
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function proj(lon,lat){lat=clamp(lat,-85,85);
  return [(lon+180)/360*W, (Math.PI-Math.log(Math.tan(Math.PI/4+lat*Math.PI/360)))/(2*Math.PI)*W];}
const PAL={
  day:   {sea:['#7fc8ec','#b4e1f6'],land:'#f7edd6',edge:'#0b1d3a',lake:'#9dd6f2',river:'#3a9ad9',grid:'#ffffff',hi:'#ffb35c'},
  sunset:{sea:['#5fa8dc','#f9c9a0'],land:'#fff4e4',edge:'#0b1d3a',lake:'#ffd2b0',river:'#e98a5a',grid:'#ffffff',hi:'#ffb35c'},
  night: {sea:['#0b1d3a','#1c3866'],land:'#2f507f',edge:'#a9c3ee',lake:'#1c3866',river:'#7fb8f0',grid:'#7f9cc8',hi:'#f2b632'}};
// screen box the "view" is fitted into (keeps top title + bottom subtitles clear)
const BOX={x0:70,x1:1010,y0:520,y1:1420};

// geometry for one scene: only what is near the scene's views, clipped to that area and thinned to ~1 px
function nums(d){return d.match(/-?\d+(?:\.\d+)?/g).map(Number);}
function clipPoly(pts,r){ // Sutherland-Hodgman against rect r=[x0,y0,x1,y1]
  const edges=[[p=>p[0]>=r[0],(a,b)=>{const t=(r[0]-a[0])/(b[0]-a[0]);return [r[0],a[1]+t*(b[1]-a[1])];}],
    [p=>p[0]<=r[2],(a,b)=>{const t=(r[2]-a[0])/(b[0]-a[0]);return [r[2],a[1]+t*(b[1]-a[1])];}],
    [p=>p[1]>=r[1],(a,b)=>{const t=(r[1]-a[1])/(b[1]-a[1]);return [a[0]+t*(b[0]-a[0]),r[1]];}],
    [p=>p[1]<=r[3],(a,b)=>{const t=(r[3]-a[1])/(b[1]-a[1]);return [a[0]+t*(b[0]-a[0]),r[3]];}]];
  let out=pts;
  for(const [inside,cut] of edges){ if(!out.length) break; const inp=out; out=[];
    for(let i=0;i<inp.length;i++){const a=inp[(i+inp.length-1)%inp.length], b=inp[i];
      if(inside(b)){ if(!inside(a)) out.push(cut(a,b)); out.push(b);} else if(inside(a)) out.push(cut(a,b));}}
  return out;}
function build(parts,reg,tol,closed){ let d='';
  for(const q of parts||[]){ if(q[2]<reg[0]||q[0]>reg[2]||q[3]<reg[1]||q[1]>reg[3]) continue;
    const n=nums(q[4]); let pts=[]; for(let i=0;i<n.length;i+=2) pts.push([n[i],n[i+1]]);
    const inside=q[0]>=reg[0]&&q[2]<=reg[2]&&q[1]>=reg[1]&&q[3]<=reg[3];
    if(closed&&!inside) pts=clipPoly(pts,reg);
    if(pts.length<(closed?3:2)) continue;
    const keep=[pts[0]]; for(let i=1;i<pts.length;i++){const l=keep[keep.length-1]; if(Math.abs(pts[i][0]-l[0])>=tol||Math.abs(pts[i][1]-l[1])>=tol||i===pts.length-1) keep.push(pts[i]);}
    if(keep.length<(closed?3:2)) continue;
    d+='M'+keep.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L')+(closed?'Z':'');}
  return d;}
function sceneArea(m){ // world-px rect that can be on screen during the scene (+ margin), and the largest zoom
  const vs=[viewOf(m.view)].concat(m.to?[viewOf(m.to)]:[]); let r=[Infinity,Infinity,-Infinity,-Infinity], k=0;
  const cy=(BOX.y0+BOX.y1)/2;
  vs.forEach(v=>{const mx=0.25*1080/v.k, my=0.25*1920/v.k; k=Math.max(k,v.k);
    r=[Math.min(r[0],v.cx-540/v.k-mx),Math.min(r[1],v.cy-cy/v.k-my),Math.max(r[2],v.cx+540/v.k+mx),Math.max(r[3],v.cy+(1920-cy)/v.k+my)];});
  return {reg:r,tol:0.9/k};}

function viewOf(v){ // [west,south,east,north] -> {cx,cy,k}
  const a=proj(v[0],v[3]), b=proj(v[2],v[1]); const dx=Math.max(1e-6,b[0]-a[0]), dy=Math.max(1e-6,b[1]-a[1]);
  return {cx:(a[0]+b[0])/2, cy:(a[1]+b[1])/2, k:Math.min((BOX.x1-BOX.x0)/dx,(BOX.y1-BOX.y0)/dy)};}

const ICON={
  ship:`<g transform="scale(1.1)"><path d="M-46 0 H46 L30 26 H-30Z" fill="#9b6845" ${OL}/><path d="M0 0 V-62" ${OL}/><path d="M4 -58 L40 -8 H4Z" fill="#ffffff" ${OL}/><path d="M-4 -48 L-34 -8 H-4Z" fill="#ffffff" ${OL}/></g>`,
  plane:`<g transform="rotate(90) scale(1.1)"><path d="M0 -50 Q10 -40 10 -20 L48 4 V16 L10 6 V30 L22 40 V48 L0 42 L-22 48 V40 L-10 30 V6 L-48 16 V4 L-10 -20 Q-10 -40 0 -50Z" fill="#ffffff" ${OL}/></g>`,
  caravan:`<g><path d="M-40 10 Q-40 -30 -10 -30 Q0 -50 15 -30 Q30 -40 34 -20 L48 -34 L56 -26 L40 0 V30 M-34 10 V30 M-18 10 V30 M28 10 V30" fill="#e3b36b" ${OL}/></g>`,
  dot:`<circle r="20" fill="#ffffff" ${OL}/>`,
  arrow:`<path d="M-6 -26 L30 0 L-6 26Z" style="fill:var(--arrow,#ffffff)" stroke="#0b1d3a" stroke-width="6" stroke-linejoin="round"/>`,
  none:''};

window.MapBG={
  svg(s,id){ const m=s.map||{}; const P=PAL[s.time]||PAL.day; if(!m.view) return `<rect width="1080" height="1920" fill="${P.sea[1]}"/>`;
    const {reg,tol}=sceneArea(m); const NSE='vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"';
    let grid=''; const g0=Math.floor(reg[0]/W*72)*5-180, g1=Math.ceil(reg[2]/W*72)*5-180;
    for(let lon=g0;lon<=g1;lon+=5){const x=proj(lon,0)[0].toFixed(1); grid+=`M${x} ${reg[1].toFixed(1)}V${reg[3].toFixed(1)}`;}
    for(let lat=-80;lat<=80;lat+=5){const y=proj(0,lat)[1]; if(y>=reg[1]&&y<=reg[3]) grid+=`M${reg[0].toFixed(1)} ${y.toFixed(1)}H${reg[2].toFixed(1)}`;}
    const hi=(m.highlight||[]).map(h=>{const code=typeof h==='string'?h:h.code; const c=(WD.countries||{})[code]; const col=(typeof h==='object'&&h.color)||P.hi;
      return c?`<path class="mp-hi" d="${build(c.parts,reg,tol,true)}" fill="${col}" stroke="${P.edge}" stroke-width="5" ${NSE}/>`:'';}).join('');
    return `<defs><linearGradient id="ms${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.sea[0]}"/><stop offset="1" stop-color="${P.sea[1]}"/></linearGradient></defs>`+
      `<rect width="1080" height="1920" fill="url(#ms${id})"/>`+
      `<g class="mp-world">`+
        `<path d="${grid}" fill="none" stroke="${P.grid}" stroke-width="2" opacity=".35" ${NSE}/>`+
        `<path d="${build(WD.land,reg,tol,true)}" fill="${P.land}" stroke="${P.edge}" stroke-width="4.5" ${NSE}/>`+
        hi+
        `<path d="${build(WD.lakes,reg,tol,true)}" fill="${P.lake}" stroke="${P.edge}" stroke-width="2.5" ${NSE}/>`+
        (m.rivers===false?'':`<path d="${build(WD.rivers,reg,tol,false)}" fill="none" stroke="${P.river}" stroke-width="${m.rivers==='bold'?7:4}" ${NSE}/>`)+
      `</g><g class="mp-glow"></g><g class="mp-routes"></g><g class="mp-pins"></g>`;
  },
  setup(el,s,rtl){ const m=s.map||{}; if(!m.view) return null;
    const v0=viewOf(m.view), v1=m.to?viewOf(m.to):null;
    const world=el.querySelector('.mp-world'), gR=el.querySelector('.mp-routes'), gP=el.querySelector('.mp-pins'), gG=el.querySelector('.mp-glow');
    const NS='http://www.w3.org/2000/svg';
    const lab=document.createElement('div'); lab.className='mp-labels'; el.querySelector('.cam').appendChild(lab);
    const routes=(m.routes||[]).map((r,k)=>{const g=document.createElementNS(NS,'g');
      const col=r.color||'var(--brand,#fb5601)', dash=r.dashed?'26 18':'';
      g.innerHTML=`<defs><mask id="mpm${el.dataset.i}_${k}" maskUnits="userSpaceOnUse" x="-2000" y="-2000" width="5080" height="5920"><path class="mk" fill="none" stroke="#fff" stroke-width="40" stroke-linecap="round" stroke-linejoin="round"/></mask></defs>`+
        `<path class="cs" fill="none" stroke="#ffffff" stroke-width="20" stroke-linecap="round" stroke-linejoin="round" mask="url(#mpm${el.dataset.i}_${k})" opacity=".9"/>`+
        `<path class="ln" fill="none" style="stroke:${col}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" ${dash?`stroke-dasharray="${dash}"`:''} mask="url(#mpm${el.dataset.i}_${k})"/>`+
        `<g class="ic" style="--arrow:${col}">${ICON[r.icon||'dot']||ICON.dot}</g>`;
      gR.appendChild(g);
      return {r,g,pts:(r.points||[]).map(p=>proj(p[0],p[1])),mk:g.querySelector('.mk'),cs:g.querySelector('.cs'),ln:g.querySelector('.ln'),ic:g.querySelector('.ic'),
        t0:r.start!=null?+r.start:0.5+k*0.8};});
    const pins=(m.pins||[]).map((p,k)=>{const g=document.createElementNS(NS,'g'); const col=p.color||'var(--brand,#fb5601)';
      g.innerHTML=`<g class="pn"><ellipse cx="0" cy="0" rx="22" ry="8" fill="rgba(0,0,0,.25)"/><path d="M0 0 C-12 -26 -38 -44 -38 -72 A38 38 0 1 1 38 -72 C38 -44 12 -26 0 0Z" style="fill:${col}" ${OL}/><circle cx="0" cy="-72" r="14" fill="#ffffff" stroke="#0b1d3a" stroke-width="5"/></g>`;
      gP.appendChild(g);
      let L=null; if(p.label){L=document.createElement('div'); L.className='mp-label '+(p.side||'top'); L.innerHTML=`<span>${esc(p.label)}</span>`; lab.appendChild(L);}
      return {p,g,L,w:proj(p.at[0],p.at[1]),t0:p.start!=null?+p.start:0.4+k*0.45};});
    const glows=(m.glow||[]).map((q,k)=>{const c=document.createElementNS(NS,'circle'); c.setAttribute('fill',q.color||'#ffd21f');
      c.setAttribute('stroke',q.color||'#fb5601'); c.setAttribute('stroke-width','6'); c.setAttribute('fill-opacity','.35'); gG.appendChild(c);
      const w=proj(q.at[0],q.at[1]); const kmpx=W/(40075.017*Math.cos(q.at[1]*Math.PI/180)); return {q,c,w,rw:(q.r_km||50)*kmpx};});
    const his=[...el.querySelectorAll('.mp-hi')];
    function fitLabel(L,x){ // keep the pill inside the frame (24 px margin); flip right/left labels that would leave it
      const sp=L.firstChild, w=sp.offsetWidth, side=L.dataset.side||(L.dataset.side=[...L.classList].find(c=>c!=='mp-label')||'top');
      if(side==='right'||side==='left'){ let sd=side; if(sd==='right'&&x+52+w>1056) sd='left'; else if(sd==='left'&&x-52-w<24) sd='right';
        L.classList.toggle('right',sd==='right'); L.classList.toggle('left',sd==='left'); return;}
      const left=Math.max(24,Math.min(1056-w,x-w/2)); sp.style.left=(left-x+w/2)+'px';}
    const scr=(V,w)=>[(w[0]-V.cx)*V.k+540,(w[1]-V.cy)*V.k+(BOX.y0+BOX.y1)/2];
    function pathOf(sp,arc){ if(sp.length<2) return '';
      let d=`M${sp[0][0].toFixed(1)} ${sp[0][1].toFixed(1)}`;
      for(let i=1;i<sp.length;i++){const a=sp[i-1],b=sp[i];
        if(arc){const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,dx=b[0]-a[0],dy=b[1]-a[1]; const cx=mx+dy*arc, cy=my-dx*arc;
          d+=`Q${cx.toFixed(1)} ${cy.toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`;}
        else d+=`L${b[0].toFixed(1)} ${b[1].toFixed(1)}`;}
      return d;}
    return {update(lt,dur){
      let V=v0; if(v1){const p=easeIO((lt-0.3)/Math.max(0.8,(m.fly_time||dur*0.75)));
        V={cx:v0.cx+(v1.cx-v0.cx)*p, cy:v0.cy+(v1.cy-v0.cy)*p, k:Math.exp(Math.log(v0.k)+(Math.log(v1.k)-Math.log(v0.k))*p)};}
      const tx=540-V.cx*V.k, ty=(BOX.y0+BOX.y1)/2-V.cy*V.k;
      world.setAttribute('transform',`translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${V.k.toFixed(5)})`);
      his.forEach(h=>h.setAttribute('fill-opacity',(0.75+0.2*Math.sin(lt*3)).toFixed(3)));
      glows.forEach((g,k)=>{const [x,y]=scr(V,g.w); const p=easeOut((lt-0.3-k*0.3)/0.6);
        g.c.setAttribute('cx',x);g.c.setAttribute('cy',y);g.c.setAttribute('r',Math.max(0,g.rw*V.k*p*(1+0.06*Math.sin(lt*4+k))));});
      routes.forEach(R=>{const sp=R.pts.map(w=>scr(V,w)); const d=pathOf(sp,R.r.arc||0);
        R.mk.setAttribute('d',d);R.cs.setAttribute('d',d);R.ln.setAttribute('d',d);
        const L=R.ln.getTotalLength()||1; const p=easeIO((lt-R.t0)/Math.max(0.6,R.r.time||2.2));
        R.mk.style.strokeDasharray=`${L} ${L+10}`; R.mk.style.strokeDashoffset=L*(1-p);
        if(R.r.icon==='none'){R.ic.style.opacity=0;return;}
        const a=R.ln.getPointAtLength(L*p), b=R.ln.getPointAtLength(Math.min(L,L*p+2)), c=R.ln.getPointAtLength(Math.max(0,L*p-2));
        let ang=Math.atan2(b.y-c.y,b.x-c.x)*180/Math.PI; const flip=(R.r.icon==='ship'||R.r.icon==='caravan')&&Math.abs(ang)>90;
        if(R.r.icon==='ship'||R.r.icon==='caravan') ang=0;
        R.ic.setAttribute('transform',`translate(${a.x.toFixed(1)} ${(a.y+(R.r.icon==='ship'?-8:0)).toFixed(1)})${ang?` rotate(${ang.toFixed(1)})`:''}${flip?' scale(-1 1)':''}`);
        R.ic.style.opacity=lt<R.t0?0:1;});
      pins.forEach(P=>{const [x,y]=scr(V,P.w); const q=easeBack((lt-P.t0)/0.5);
        P.g.setAttribute('transform',`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${Math.max(0,q).toFixed(3)})`);
        if(P.L){const lq=easeOut((lt-P.t0-0.2)/0.4); P.L.style.left=x+'px'; P.L.style.top=y+'px'; P.L.style.opacity=lq;
          P.L.style.setProperty('--s',(0.8+0.2*lq).toFixed(3)); fitLabel(P.L,x);}});
    }};
  }};
// label styles (pill next to the pin)
const st=document.createElement('style');
st.textContent=`.mp-labels{position:absolute;inset:0;pointer-events:none}
.mp-label{position:absolute;width:0;height:0;opacity:0}
.mp-label span{position:absolute;white-space:nowrap;background:#fff;color:#0b1d3a;font-weight:900;font-size:44px;line-height:1.15;padding:6px 22px 10px;
  border:5px solid #0b1d3a;border-radius:18px;box-shadow:0 6px 0 #0b1d3a;transform:translate(-50%,-100%) scale(var(--s,1))}
.mp-label.top span{bottom:118px;left:0;transform:translateX(-50%) scale(var(--s,1))}
.mp-label.bottom span{top:22px;left:0;transform:translateX(-50%) scale(var(--s,1))}
.mp-label.right span{left:52px;top:-96px;transform:scale(var(--s,1));transform-origin:left center}
.mp-label.left span{right:52px;top:-96px;transform:scale(var(--s,1));transform-origin:right center}`;
document.head.appendChild(st);
})();
