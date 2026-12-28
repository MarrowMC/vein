// node crossing-pack.mjs valley.bin NEW_DIRECTORY --enable-rail-test
// No load or tick hooks. Invoke crossing:load, wait for chunks, then crossing:original
// and crossing:run_original. Optionally plant with crossing:groves_original.
// Substitute protected for original on the detour. Tag a spectator vein_camera for chase view.
// After arrival invoke crossing:stop and crossing:unload, then save and quit.
// Place only one alignment per fresh save. Both functions clear terrain.
import {readFileSync, mkdirSync, writeFileSync, existsSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {groves} from './groves.mjs'

assert(process.argv[4] === '--enable-rail-test', 'Rail test disabled. Use --enable-rail-test only for a disposable world.')
const data = readFileSync(process.argv[2])
const dir = process.argv[3]
assert(dir && !existsSync(dir), 'Choose a new output directory for this disposable pack')
assert.equal(data.length, 131072 * 20)
const functions = join(dir,'data','crossing','function')
mkdirSync(functions,{recursive:true})
writeFileSync(join(dir,'pack.mcmeta'), JSON.stringify({pack:{
  description:'Vein | Seed 1 crossing study. Clears terrain. Test saves only.', min_format:[101,1], max_format:[101,1]
}}))
function save(name,lines) {
  writeFileSync(join(functions,name+'.mcfunction'),lines.join('\n')+'\n')
}

// Reserve nine lots around the valley crossing at row 16.
function alignment(radius) {
  let cost=Infinity, via
  for(let i=16*4096; i<17*4096; i++){
    const lane=(i>>6)%64
    if(Math.abs(lane-27)<=radius)continue
    const candidate=Number(data.readBigUInt64LE(i*20+4))
    if(Number.isSafeInteger(candidate)&&candidate<cost){cost=candidate;via=i}
  }
  assert(Number.isFinite(cost))
  const nodes=[]
  for(const link of [12,16]){
    let i=via
    for(;;){
      const lane=(i>>6)%64, row=i>>12
      nodes[row]={x:-1216+8*lane+4,y:i%64+1,z:200+16*row}
      const j=data.readUInt32LE(i*20+link)
      if(i===j){
        assert.equal(row,link===12?0:31)
        break
      }
      assert.equal(j>>12,row+(link===12?-1:1))
      i=j
    }
  }
  assert.equal(nodes.length,32)
  // Four blocks of common structural clearance above the planned grade.
  const sections=[]
  for(let z=192;z<704;z++){
    const r=Math.max(0,Math.min(30,Math.floor((z-200)/16)))
    const a=nodes[r], b=nodes[r+1], t=Math.max(0,Math.min(16,z-a.z))
    // Adjacent opposite curves share a diagonal tangent. Leave rows 7–9
    // straight for either grade direction and recharge between diagonals.
    const offset=[0,0,1,2,2,3,4,4,4,4,5,6,6,7,8,8,8][t]
    const x=a.x+Math.sign(b.x-a.x)*offset
    const y=(t<8?a.y:b.y)+4
    assert(Math.abs(b.y-a.y)<=1 && [0,8].includes(Math.abs(b.x-a.x)))
    sections.push({x,y,z})
  }
  return {nodes,sections,cost}
}
const base=alignment(-1), detour=alignment(4)
assert.equal(base.cost,28985)
assert.equal(detour.cost,30032)
for(const point of detour.sections.slice(256,272)) {
  assert(point.x-6 > -969, 'Deck entered protected land')
}
// Include both buffers one block beyond the track.
const bounds='-1024 191 -913 704'
save('load',['forceload add '+bounds])
save('unload',['forceload remove '+bounds])
function build(name,route){
  const civil=[], track=[], check=['scoreboard objectives add survey dummy','scoreboard players set rails survey 0']
  const put=(x,y,z,b)=>civil.push(`setblock ${x} ${y} ${z} ${b}`)
  const rails=[]
  for(const [i,{x,y,z}] of route.sections.entries()){
    const last=route.sections[i-1]??{x,y}
    const next=route.sections[i+1]??{x,y}
    const lo=Math.min(x,last.x), hi=Math.max(x,last.x)
    assert(hi-lo<=1, 'A diagonal cannot cross two columns in one row')
    if(x!==last.x)assert(last.y===y && next.y===y, 'Grade falls on a corner')
    const span=(a,b,c,d,id)=>civil.push(`fill ${a} ${b} ${z} ${c} ${d} ${z} ${id}`)
    span(lo-5,y-1,hi+5,y+10,'air')
    const distance=Math.min(z%16,16-z%16)
    const depth=[0,0,5,3,2,1,1,0,0][distance]
    if(distance<=1) {
      span(x-4,-12,x+4,y-2,'stone_bricks')
      for(const side of [-1,1])span(x+5*side,-12,x+5*side,y-2,'polished_andesite')
    } else if(depth)span(lo-4,y-2-depth,hi+4,y-2,'stone_bricks')
    span(lo-5,y-2,hi+5,y-2,'deepslate_bricks')
    span(lo-5,y-1,hi+5,y-1,'stone_bricks')
    span(lo-3,y-1,hi+3,y-1,'gravel')
    for(const side of [-1,1]){
      const edge=side<0?lo-5:hi+5
      put(edge,y,z,'stone_brick_wall')
      if(z%16===0){
        span(edge,y,edge,y+2,'polished_deepslate_wall')
        put(edge,y+3,z,'lantern')
      }
      const rail=x+2*side
      const slope=last.y>y?'ascending_north':next.y>y?'ascending_south':'north_south'
      const add=(rx,shape,power)=>{
        put(rx,y-1,z,power?'redstone_block':'dark_oak_planks')
        const block=power?'powered_rail':'rail'
        track.push(`setblock ${rx} ${y} ${z} ${block}[shape=${shape}]`)
        check.push(`execute if block ${rx} ${y} ${z} ${block} run scoreboard players add rails survey 1`)
        rails.push([rx,y,z,block,shape])
      }
      if(last.x!==x){
        const right=x>last.x
        add(last.x+2*side,right?'north_east':'north_west',false)
        add(rail,right?'south_west':'south_east',false)
      } else add(rail,slope,true)
    }
  }
  route.rails=rails
  const first=route.sections[0], last=route.sections.at(-1)
  for(const end of [first,last]){
    const stop=end.z===192?191:704
    for(const dx of [-2,2]) put(end.x+dx,end.y,stop,'polished_andesite')
  }
  save('run_'+name,[
    'kill @e[type=minecart,tag=vein_trial]',
    'data modify storage crossing:trial north set value []',
    'data modify storage crossing:trial south set value []',
    `summon minecart ${last.x-1.5} ${last.y+0.1} 703.5 {Tags:["vein_trial","vein_north"],Motion:[0.0d,0.0d,-0.3d]}`,
    `summon minecart ${first.x+2.5} ${first.y+0.1} 192.5 {Tags:["vein_trial","vein_south"],Motion:[0.0d,0.0d,0.3d]}`,
    'function crossing:sample'
  ])
  save(name,[...civil,...track])
  groves(name,route.sections,save)
  save('check_'+name,check)
}
build('original',base)
build('protected',detour)
save('sample',[
  'execute as @e[type=minecart,tag=vein_trial,tag=vein_north,limit=1] run data modify storage crossing:trial north append from entity @s Pos',
  'execute as @e[type=minecart,tag=vein_trial,tag=vein_south,limit=1] run data modify storage crossing:trial south append from entity @s Pos',
  'execute at @e[type=minecart,tag=vein_trial,tag=vein_north,limit=1] run tp @a[tag=vein_camera,gamemode=spectator] ~ ~4 ~8 180 19',
  'execute if entity @e[type=minecart,tag=vein_trial] unless data storage crossing:trial north[2999] unless data storage crossing:trial south[2999] run schedule function crossing:sample 1t replace'
])
save('stop',['schedule clear crossing:sample','tag @a remove vein_camera','kill @e[type=minecart,tag=vein_trial]'])
writeFileSync(join(dir,'routes.json'),JSON.stringify({base,detour}))
console.log(base.cost,detour.cost,base.rails.length,detour.rails.length)
