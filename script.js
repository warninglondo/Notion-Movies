const config = {
  height: .79, widthLimit: .34, perspective: 5.3, thickness: .115, // perspective in poster widths
  angle: 36, edgeAngle: 58, edgeScale: .94, gap: .055,
  speed: 1, momentum: 265, fade: 8, duration: 520, overlayDuration: 400
};
const c=config, main=document.querySelector('main'), rail=document.querySelector('#rail'),
  detail=document.querySelector('#detail'), stage=document.querySelector('#stage'),
  caption=document.querySelector('#caption');
rail.style.setProperty('--fade',c.fade+'%');
// Measure once in em units so the fit follows the spine through every resize.
const spineMetrics=document.createElement('canvas').getContext('2d');
spineMetrics.font='400 100px Inter, "Helvetica Neue", Arial, sans-serif';
const cards=movies.map((movie,i)=>{
  const button=document.createElement('button'), img=new Image();
  button.tabIndex=-1;
  button.setAttribute('aria-label',movie.title+' ('+movie.year+')');
  img.alt='';
  img.loading='lazy';
  const box=document.createElement('span');
  box.className='case';
  const front=document.createElement('span');
  front.className='front';
  front.append(img);
  box.append(front);
  for(const name of ['left','right','back','top','bottom']){
    const face=document.createElement('span');
    face.className=name;
    if(name==='left'){
      const title=document.createElement('span'), year=document.createElement('span');
      title.textContent=movie.title.toLowerCase();
      year.textContent=movie.year;
      const length=spineMetrics.measureText(title.textContent).width/100;
      // Reserve the bottom third for breathing room and the release year.
      title.style.fontSize=Math.min(1,.60*1.5/(length*.60*c.thickness))+'em';
      face.append(title,year);
    }
    box.append(face);
  }
  button.append(box);
  rail.append(button);
  button.onclick=()=>{if(!moved && selected<0) openMovie(i)};
  return button;
});
let W,H,h,w,step,pos=0,velocity=0,pending=0,drag=null,moved=false;
let selected=-1,progress=0,opening=false,frame=0,last=0;
const clamp=x=>Math.max(0,Math.min(1,x));
const wrap=x=>x-Math.floor(x/cards.length+.5)*cards.length;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function resize(){
  W=main.clientWidth; H=main.clientHeight;
  h=Math.max(1,Math.min(H*c.height,W*c.widthLimit*1.5));
  // The inner 88% by 84% rectangle has the poster's 2:3 ratio.
  w=h*2/3*.84/.88; step=w*.72;
  main.style.setProperty('--depth',w*c.thickness+'px');
  main.style.setProperty('--half-width',w/2+'px');
  main.style.setProperty('--half-height',h/2+'px');
  for(const el of cards){
    el.style.width=w+'px'; el.style.height=h+'px';
  }
  draw();
}
// Project both edges separately because the nearer edge extends farther.
function shape(x){
  const t=Math.min(1,Math.abs(x)/(W/2));
  const f=t*t*(3-2*t);
  // Smooth at both ends, with a broader turn through the middle.
  const turn=f+2.6*t*t*(1-t)*(1-t);
  const a=c.angle+(c.edgeAngle-c.angle)*turn;
  const lens=w*c.perspective;
  const z=lens*(1-1/(1-f*(1-c.edgeScale)));
  const sin=Math.sin(a*Math.PI/180), cos=Math.cos(a*Math.PI/180);
  // Project all four corners of the horizontal cross section.
  let left=0,right=0;
  for(const u of [-w/2,w/2]){
    for(const v of [-w*c.thickness/2,w*c.thickness/2]){
      const screen=(u*cos+v*sin)*lens/(lens-z+u*sin-v*cos);
      left=Math.max(left,-screen);
      right=Math.max(right,screen);
    }
  }
  return {x,a,z,left,right};
}
function neighbor(p,dir){
  const edge=p.x+dir*(w*c.gap+(dir>0?p.right:p.left));
  let q=shape(edge+dir*w*.35);
  for(let k=0;k<9;k++) q=shape(edge+dir*(dir>0?q.left:q.right));
  return q;
}
function place(el,p,t=0,y=0,scale=1){
  const x=W/2-w/2+p.x*(1-t);
  const zoom=1+(scale-1)*t;
  // At full expansion the artwork sits exactly on the projection plane.
  const z=p.z*(1-t)-t*zoom*w*c.thickness/2;
  el.style.transform=`translate3d(${x}px,${(H-h)/2+y*t}px,0)`;
  el.firstChild.style.transform=`perspective(${w*c.perspective}px) translateZ(${z}px) rotateY(${p.a*(1-t)}deg) scale3d(${zoom},${zoom},${zoom})`;
}
function draw(){
  if(!W||!H||!cards.length)return;
  // Interpolate between adjacent anchor positions without snapping.
  const base=Math.floor(pos), fraction=pos-base;
  // Match velocity on both sides when the scroll anchor changes cases.
  const end=neighbor(shape(0),-1).x;
  const startSpeed=-(shape(0).left+shape(0).right+w*c.gap);
  const endSpeed=startSpeed*(neighbor(shape(.1),-1).x-neighbor(shape(-.1),-1).x)/.2;
  const u=fraction;
  const p=shape(u*((1-u)**2*startSpeed+u*(3-2*u)*end-u*(1-u)*endSpeed));
  const layout=new Map([[base,p]]);
  for(const dir of [-1,1]){
    let q=p;
    for(let n=1;n<=cards.length && Math.abs(q.x)<W/2+w;n++){
      q=neighbor(q,dir); layout.set(base+n*dir,q);
    }
  }
  cards.forEach((card,i)=>{
    const q=layout.get(Math.round(pos+wrap(i-pos)));
    card.hidden=!q;
    if(!q)return;
    const img=card.querySelector('img');
    if(!img.src){img.loading='eager';img.src=movies[i].poster}
    if(i!==selected)return place(card,q);
    const t=progress*progress*(3-2*progress);
    const font=Math.min(17,H*.047,W*.046);
    caption.style.fontSize=font+'px';
    const space=caption.offsetHeight+font*.7;
    const height=Math.min(H*.96-space,W*1.38);
    place(card,q,t,-space/2,height/h);
    caption.style.top=((H+height-space)/2+font*.7)+'px';
    caption.style.opacity=clamp((progress-.65)/.35);
  });
}
// One timeline drives both the original case motion and the shorter fade.
// Solve the x component of cubic-bezier(.22,1,.36,1) for its parameter.
function fadeEase(x){
  if(x<=0 || x>=1)return clamp(x);
  let lo=0,hi=1;
  for(let i=0;i<20;i++){
    const u=(lo+hi)/2, v=1-u;
    if(3*v*v*u*.22+3*v*u*u*.36+u*u*u<x)lo=u;
    else hi=u;
  }
  return 1-(1-(lo+hi)/2)**3;
}
let anchor=0, fromOpacity=0;
function overlayProgress(){
  const distance=opening?1-fromOpacity:fromOpacity;
  if(!distance)return fromOpacity;
  const elapsed=Math.abs(progress-anchor)*c.duration;
  const remaining=(opening?1-anchor:anchor)*c.duration;
  const amount=fadeEase(elapsed/Math.min(remaining,c.overlayDuration*distance));
  return fromOpacity+((opening?1:0)-fromOpacity)*amount;
}
function setDirection(forward){
  if(opening===forward)return;
  fromOpacity=overlayProgress();
  anchor=progress;
  opening=forward;
  last=performance.now();
  request();
}
function request(){
  if(!frame){last=performance.now();frame=requestAnimationFrame(tick)}
}
function tick(time){
  frame=0;
  const elapsed=Math.max(0,time-last);
  const dt=Math.max(1,Math.min(50,elapsed));last=time;
  if(selected>=0){
    progress=clamp(progress+(opening?1:-1)*(reduced.matches?1:elapsed/c.duration));
    const fade=progress===0||progress===1 ? progress : overlayProgress();
    detail.style.backgroundColor='rgba(255,255,255,'+(.88*fade)+')';
    if(!progress&&!opening){
      rail.append(cards[selected]);detail.hidden=true;rail.inert=false;
      cards[selected].focus({preventScroll:true});selected=-1;
    }else if(progress!==(opening?1:0))frame=requestAnimationFrame(tick);
  }else{
    const delta=pending*(1-Math.exp(-dt/65)), decay=Math.exp(-dt/c.momentum);
    pos+=delta+velocity*c.momentum*(1-decay);
    pending-=delta;velocity*=decay;
    if(Math.abs(pending)+Math.abs(velocity)*c.momentum>.0004)frame=requestAnimationFrame(tick);
    else velocity=pending=0;
  }
  draw();
}
function openMovie(i){
  if(selected>=0)return;
  selected=i;anchor=fromOpacity=0;opening=true;last=performance.now();velocity=pending=0;
  const m=movies[i];
  stage.append(cards[i]);
  caption.firstChild.textContent=m.title;
  caption.lastChild.textContent=m.year+' · '+m.director;
  detail.hidden=false;rail.inert=true;detail.focus();draw();request();
}
function closeMovie(){setDirection(false)}
detail.onclick=()=>setDirection(!opening);
rail.onpointerdown=e=>{
  if(!e.isPrimary||e.button)return;
  moved=false;velocity=pending=0;
  drag={id:e.pointerId,x:e.clientX,time:e.timeStamp,v:0};
};
window.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const dx=drag.x-e.clientX;
  if(!moved&&Math.abs(dx)<4)return;
  moved=true;rail.setPointerCapture(e.pointerId);
  const d=dx*c.speed/step;
  drag.v=.55*drag.v+.45*d/Math.max(8,e.timeStamp-drag.time);
  drag.x=e.clientX;drag.time=e.timeStamp;
  pos+=d;request();
});
window.addEventListener('pointerup',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  if(moved&&!reduced.matches&&e.timeStamp-drag.time<85)
    velocity=Math.max(-.022,Math.min(.022,drag.v));
  drag=null;request();
});
window.addEventListener('pointercancel',()=>drag=null);
rail.addEventListener('wheel',e=>{
  if(e.ctrlKey||(!e.shiftKey&&Math.abs(e.deltaY)>=Math.abs(e.deltaX)))return;
  e.preventDefault();
  velocity=0;
  pending+=(e.deltaX||e.deltaY)*[1,16,W][e.deltaMode]*c.speed/step;
  request();
},{passive:false});
main.onkeydown=e=>{
  if(selected>=0){
    if(['Escape','Enter',' '].includes(e.key)){e.preventDefault();closeMovie()}
    return;
  }
  if(!cards.length)return;
  const index=Math.round(pos+pending);
  if(['ArrowRight','ArrowLeft'].includes(e.key)){
    e.preventDefault();velocity=0;
    const next=index+(e.key==='ArrowRight'?1:-1);
    pending=next-pos;
    cards[(next%cards.length+cards.length)%cards.length].focus({preventScroll:true});
    request();
  }else if(['Enter',' '].includes(e.key)){
    e.preventDefault();
    openMovie((Math.round(pos)%cards.length+cards.length)%cards.length);
  }
};
new ResizeObserver(resize).observe(main);
resize();
