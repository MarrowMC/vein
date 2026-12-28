// Run in the directory holding the three corridor exports and their aligned 512px relief maps.
import {readFileSync as read,writeFileSync} from 'node:fs'
const scenes={}
for(const name of ['valley','snow','inlet']){
  const b=read(name+'.bin'), image=read(name+'-relief.png').toString('base64')
  const scores=[], paths=[]
  for(let cell=0;cell<2048;cell++){
    let best=Infinity, at
    for(let i=cell*64;i<(cell+1)*64;i++){
      const cost=Number(b.readBigUInt64LE(i*20+4))
      if(cost<best && Number.isSafeInteger(cost)){best=cost;at=i}
    }
    scores.push(best)
    if(!isFinite(best)){paths.push(null);continue}
    const path=[]
    for(const dir of [12,16]){
      let i=at
      for(;;){
        path[i>>12]=i%4096
        const j=b.readUInt32LE(i*20+dir)
        if(i===j)break
        i=j
      }
    }
    paths.push(path)
  }
  scenes[name]={scores,paths,image,stats:JSON.parse(read(name+'.result','utf8'))}
}
writeFileSync('corridors.html',`<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<title>Vein · Mountain crossings</title><style>
*{box-sizing:border-box}body{color:var(--foreground,#213632);max-width:1150px;margin:auto;font:16px/1.45 system-ui}
h1{font:normal clamp(32px,5vw,56px) Georgia;margin:0 0 16px}main{display:grid;grid-template-columns:1.2fr 1fr;gap:4vw}
canvas{width:100%;display:block}#map{cursor:crosshair;touch-action:none}select,button{font:inherit;color:inherit;background:#273d37;border:1px solid #648578;padding:8px;margin:0 4px 10px 0}
button[aria-pressed=true]{color:#111d1b;background:#ffcd64}button,select{color:#fff}strong{font:normal 32px Georgia;color:var(--foreground,#213632)}small,p{color:var(--muted-foreground,#37534e)}#result{min-height:66px}#coords{font-variant-numeric:tabular-nums}#profile{background:#142724}#width{white-space:nowrap}
@media(max-width:700px){main{display:block}}
</style><h1>Mountain crossings</h1>
<main><section><canvas id=map width=1024 height=1024 aria-label="Terrain with north and south terminals"></canvas>
<p>White dashes show the original optimum. Gold follows your edit. The dark cells cannot reach both terminals.</p></section>
<section><select id=region aria-label="Region"><option value=valley>River valley</option><option value=snow>Snow foothills</option><option value=inlet>Coastal inlet</option></select>
<div><button id=station>Require crossing</button><button id=reserve>Protect land</button></div>
<label>Protection width <input type=range id=radius min=0 max=8 value=2> <span id=width></span></label>
<p>Click or drag on the map. Each edit affects a single 16-block row. The terminals stay fixed.</p>
<div id=coords></div><div id=result></div><canvas id=profile width=720 height=220></canvas>
<p id=stats></p><small>Seed 1 · 512 × 512 blocks · 64 deck levels. Cost weights per column are 2 for cut, 1 for fill and 8 extra over water. A lateral step costs 256 and an elevation change costs 64. Each step advances 16 blocks, shifts at most 8 sideways and rises or falls at most 1. This is a planning grid. Track curvature and clearance remain untested.</small>
</section></main>
<script>
const data=${JSON.stringify(scenes)}, el=id=>document.getElementById(id), map=el('map'),ctx=map.getContext('2d'),prof=el('profile').getContext('2d')
let d,base,cell,protect=true,im
function load(){
  d=data[el('region').value];base=d.scores.indexOf(d.stats.optimum)
  cell=16*64+(d.paths[base][16]>>6)
  im=new Image();im.onload=draw;im.src='data:image/png;base64,'+d.image
}
function line(c,path,color,dash,section){
  if(!path)return
  c.beginPath();c.strokeStyle=color;c.lineWidth=section?4:6;c.setLineDash(dash)
  path.forEach((p,i)=>c.lineTo(section?i*710/31+5:16*(p>>6)+8,section?198-2.8*(p%64):32*i+16))
  c.stroke();c.setLineDash([])
}
function draw(){
  const r=cell>>6,x=cell%64,w=+el('radius').value
  el('reserve').setAttribute('aria-pressed',protect);el('station').setAttribute('aria-pressed',!protect)
  el('radius').disabled=!protect
  let l=protect?Math.max(0,x-w):x,h=protect?Math.min(63,x+w):x
  el('width').textContent=(8*(h-l+1))+' blocks'
  let pick=-1,cost=Infinity
  for(let i=0;i<64;i++){
    const j=r*64+i
    if(((i>=l&&i<=h)!==protect)&&d.scores[j]!=null&&d.scores[j]<cost){cost=d.scores[j];pick=j}
  }
  ctx.drawImage(im,0,0,1024,1024)
  ctx.fillStyle='#06191e88'
  d.scores.forEach((s,i)=>{if(s==null)ctx.fillRect(i%64*16,(i>>6)*32,16,32)})
  ctx.fillStyle=protect?'#ff665a':'#7bfff2';ctx.fillRect(l*16,r*32,(h-l+1)*16,32)
  prof.clearRect(0,0,720,220);prof.fillStyle='#c1d5ca';prof.font='28px system-ui';prof.fillText('Deck elevation  ·  1–64 blocks',15,35)
  for(const [i,color,dash] of [[base,'#ffffff',[10,8]],[pick,'#ffcd64',[]]]){
    line(ctx,d.paths[i],color,dash,false);line(prof,d.paths[i],color,dash,true)
  }
  ctx.fillStyle='#fff';for(const y of [16,1008]){ctx.beginPath();ctx.arc(520,y,11,0,7);ctx.fill()}
  el('coords').textContent='Row '+(r+1)+' / 32   ·   Lane '+(x+1)+' / 64'
  el('result').innerHTML=pick<0?'<strong>No valid crossing</strong>':'<strong>'+cost.toLocaleString()+'</strong> cost units  ·  +'+(cost-d.stats.optimum).toLocaleString()+' from edit'
  el('stats').textContent='Straight alignment '+d.stats.straight.toLocaleString()+'  ·  Best alignment '+d.stats.optimum.toLocaleString()+' cost units'
}
map.onpointerdown=e=>{map.setPointerCapture(e.pointerId);choose(e)}
map.onpointermove=e=>{if(map.hasPointerCapture(e.pointerId))choose(e)}
function choose(e){const b=map.getBoundingClientRect();cell=Math.max(0,Math.min(31,Math.floor(32*(e.clientY-b.top)/b.height)))*64+Math.max(0,Math.min(63,Math.floor(64*(e.clientX-b.left)/b.width)));draw()}
el('region').onchange=load;el('radius').oninput=draw
el('station').onclick=()=>{protect=false;draw()};el('reserve').onclick=()=>{protect=true;draw()};load()
</script></html>`)

