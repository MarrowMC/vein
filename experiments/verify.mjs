// Independent label propagation from every allowed start. No reverse pass or Blood links used for the oracle.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const data=readFileSync(process.argv[2]), n=data.length/20
const rows=Math.sqrt(n/128), lanes=2*rows, stride=lanes*64
assert(Number.isInteger(rows))
const price=[],through=[],prev=[],next=[]
for(let i=0;i<n;i++){
  price.push(data.readUInt32LE(i*20))
  const v=data.readBigUInt64LE(i*20+4)
  through.push(v===0xffffffffffffffffn?Infinity:Number(v))
  prev.push(data.readUInt32LE(i*20+12))
  next.push(data.readUInt32LE(i*20+16))
}
const lane=i=>Math.floor(i/64)%lanes
function search(row=-1,lo=0,hi=0,force=false,straight=false){
  const d=new Float64Array(n).fill(Infinity)
  for(let i=0;i<n;i++){
    if(price[i]===4294967295)continue
    if(Math.floor(i/stride)===row && (lane(i)>=lo && lane(i)<=hi)!==force)continue
    if(i<stride)d[i]=0
    if(d[i]===Infinity)continue
    d[i]+=price[i]
    if(i>=n-stride)continue
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
      if((straight&&dx!==0)||lane(i)+dx<0||lane(i)+dx>=lanes||i%64+dy<0||i%64+dy>=64)continue
      const j=i+stride+64*dx+dy
      d[j]=Math.min(d[j],d[i]+256*Math.abs(dx)+64*Math.abs(dy))
    }
  }
  // Exclusions at the last row must also remove incoming distances.
  let best=Infinity
  for(let i=n-stride;i<n;i++){
    if(price[i]===4294967295 || (row===rows-1 && (lane(i)>=lo&&lane(i)<=hi)!==force))continue
    best=Math.min(best,d[i])
  }
  return best
}
const optimum=search()
let checked=0
for(let i=0;i<n;i++){
  if(!Number.isFinite(through[i]))continue
  let total=price[i]
  for(const [links,step] of [[prev,-1],[next,1]]){
    let j=i
    while(j+step*stride>=0 && j+step*stride<n){
      const k=links[j],dx=Math.abs(lane(k)-lane(j)),dy=Math.abs(k%64-j%64)
      assert.equal(Math.floor(k/stride)-Math.floor(j/stride),step)
      assert(dx<=1 && dy<=1 && price[k]!==4294967295)
      total+=price[k]+256*dx+64*dy
      j=k
    }
  }
  assert.equal(total,through[i]); checked++
}
let sum=0, reroutes=0, checks=0
for(let r=0;r<rows;r++){
  const costs=Array.from({length:lanes},(_,x)=>Math.min(...through.slice(r*stride+x*64,r*stride+x*64+64)))
  assert.equal(Math.min(...costs),optimum)
  const x=costs.indexOf(optimum)
  for(let j=0;j<lanes;j++){
    let bypass=Math.min(...costs.filter((_,k)=>k!==j))
    if(process.argv.includes('--exhaustive')){
      assert.equal(search(r,j,j,false),bypass)
      assert.equal(search(r,j,j,true),costs[j])
      checks+=2
    }
    if(Number.isFinite(bypass))sum+=bypass
    if(bypass>optimum)reroutes++
  }
  for(const [l,h,force] of [[x,x,false],[x-3,x+3,false],[(r*19+5)%lanes,(r*19+5)%lanes,true],[0,lanes-1,false]]){
    const estimate=Math.min(...costs.filter((_,j)=>(j>=l&&j<=h)===force))
    assert.equal(search(r,l,h,force),estimate)
    checks++
  }
}
const straight=search(-1,0,0,false,true)
const report=readFileSync(process.argv[2].replace(/\.bin$/,'.time'),'utf8')
assert.equal(Number(report.match(/checksum (\d+)/)[1]),sum)
assert(optimum<=straight)
console.log(JSON.stringify({rows,lanes,states:n,checked,checks,reroutes,sum,optimum,straight}))
