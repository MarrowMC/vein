// Seed-one test grove. Assemble overlapping leaf clusters around rising limbs.
function crown(index) {
  const wood=index%3===0?'birch':'oak'
  const blocks=new Map()
  const height=7+index%5
  function place(x,y,z,material) {
    blocks.set([x,y,z].map(n=>'~'+n).join(' '),wood+'_'+material)
  }
  function tuft(x,y,z,r) {
    for(let i=-r;i<=r;i++)for(let j=-2;j<=2;j++)for(let k=-r;k<=r;k++){
      if(i*i+2*j*j+k*k<=r*r+1)place(x+i,y+j,z+k,'leaves[persistent=true]')
    }
  }
  const limbs=[]
  for(let i=0;i<5;i++){
    const angle=2.4*i+index, length=3-i%2
    const y=height-4+i
    for(let step=1;step<=length;step++){
      const x=Math.round(step*Math.cos(angle)), z=Math.round(step*Math.sin(angle))
      limbs.push([x,y+Math.floor(step/2),z])
      if(step===length)tuft(x,y+2,z,2+(i+index)%2)
    }
  }
  tuft(0,height+2,0,3)
  for(const [x,y,z] of limbs)place(x,y,z,'wood')
  for(let y=0;y<=height+1;y++)place(0,y,0,'log')
  return [...blocks].map(([pos,id])=>'setblock '+pos+' '+id+' keep')
}

export function groves(name,sections,save) {
  const lines=[]
  for(let i=0;i<8;i++)save(name+'_tree_'+i,crown(i))
  for(let i=0;i<sections.length;i+=13){
    const {x,z}=sections[i]
    for(const side of [-1,1]){
      if(Math.sin(z/37+side)<-0.35)continue
      const tx=x+side*(17+(i*7)%11)
      if(tx<-1018||tx>-920||z<198||z>697)continue
      if(name==='protected' && z>=442 && z<=469 && tx-6<=-969)continue
      lines.push('execute positioned '+tx+' 0 '+z+' positioned over world_surface if block ~ ~-1 ~ grass_block run function crossing:'+name+'_tree_'+((i+side+8)%8))
    }
  }
  save('groves_'+name,lines)
}
