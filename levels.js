const Levels=(()=>{
 const names={chidori:'凛',sui:'翠',aka:'紅金',pirate:'ヴァルター',kasumi:'霞',higan:'彼岸',kongo:'金剛',oni:'大鬼・朱嶽',dragon:'炎龍・焔牙',train:'深夜の車掌',wolf:'氷狼・白夜',medusa:'蛇姫・冥沙',kagerou:'鏡妖・影朧'}
 const sheets={chidori:'sheet.png',sui:'sui-sheet.jpg',aka:'aka.png',pirate:'pirate.png',kasumi:'kasumi.png',higan:'higan.png',kongo:'kongo.png'}
 const roman={chidori:'Rin',sui:'Sui',aka:'Akagane',pirate:'Walter',kasumi:'Kasumi',higan:'Higan',kongo:'Kongo'}
 // Accept previous character names in exported and locally customized CSVs.
 const aliases={'千鳥':'chidori','赤金':'aka','老剣士':'pirate'}
 const fields=['power','defense','hp','speed','crit','mult','cost']
 const modes=['NORMAL','HARD','VERY HARD']
 const header='キャラ,レベル,攻撃力,防御力,HP,移動速度,会心確率(%),会心倍率(%),次Lv必要古銭,難易度'
 const oldHeader=header.replace('会心確率','クリティカル確率').replace('会心倍率(%)','クリティカル倍率')
 const human=id=>id==='chidori'||id==='sui'||id==='aka'||id==='pirate'||id==='kasumi'||id==='higan'||id==='kongo'
 function parse(csv){
  const lines=csv.replace(/^\uFEFF/,'').trim().split(/\r?\n|\r/)
  const split=l=>l.split(',').map(c=>c.trim().replace(/^"(.*)"$/,'$1'))
  const first=split(lines.shift()).join(','),legacy=!first.endsWith(',難易度')
  const format=legacy?first+',難易度':first
  if(format!==header&&format!==oldHeader)throw Error('UTF-8形式で、元の列名と順番を維持してください')
  const table={}
  for(const id in names)table[id]=[]
  lines.forEach((line,j)=>{
   if(!line.trim())return
   const [name,num,...values]=split(line)
   const id=Object.keys(names).find(k=>names[k]===name)|| (Object.hasOwn(aliases,name)?aliases[name]:undefined),lv=Number(num)
   function fail(msg){throw Error((j+2)+'行目　'+msg)}
   if(!id||!Number.isInteger(lv)||lv<1||lv>(human(id)?100:1))fail('キャラ名またはレベルが不正です')
   const mode=legacy?(human(id)?'-':'NORMAL'):values.pop()
   const index=human(id)?lv:modes.indexOf(mode)+1
   if(!index||human(id)&&mode!=='-')fail('難易度を確認してください')
   if(table[id][index])fail('同じレベルが重複しています')
   if(values.length!==7||values.some(x=>!/^\d+(\.\d+)?$/.test(x)||!Number.isFinite(+x)))fail('数値を確認してください')
   if(format===header)values[5]=Number(values[5])/100
   const [a,d,h,s,c,m,k]=values.map(Number)
   if(![a,d,h,k].every(Number.isSafeInteger)||a<1||h<1||Math.max(a,d,h)>1e7||k>1e9)fail('攻撃力・防御力・HP・古銭は範囲内の整数にしてください')
   if(s<=0||s>30||c>100||m<1||m>100)fail('速度は0超～30、確率は0～100、倍率は'+(format===header?'100～10000%':'1～100倍')+'です')
   if((!human(id)||lv===100)&&k!==0)fail('最終レベルとボスの必要古銭は0です')
   table[id][index]=Object.fromEntries(fields.map((f,i)=>[f,+values[i]]))
  })
  if(!table.kagerou.length&&defaults)table.kagerou=defaults.kagerou.map(row=>({...row}))
  if(!table.medusa.length&&defaults)table.medusa=defaults.medusa.map(row=>({...row}))
  if(!table.wolf.length&&defaults)table.wolf=defaults.wolf.map(row=>({...row}))
  // Scale only the built-in fallback. Imported rows and equipment keep their values.
  if(!table.higan.length)table.higan=defaults?defaults.higan.map(row=>({...row})):
   table.chidori.map(row=>({...row,hp:Math.max(1,Math.round(row.hp*.8))}))
  if(!table.kasumi.length&&defaults)table.kasumi=defaults.kasumi.map(row=>({...row}))
  if(!table.kongo.length)table.kongo=defaults?defaults.kongo.map(row=>({...row})):
   table.chidori.map(row=>({...row,power:Math.round(row.power*.81),defense:Math.round(row.defense*1.25),hp:Math.round(row.hp*1.15),speed:4.5}))
  if(!table.pirate.length&&defaults)table.pirate=defaults.pirate.map(row=>({...row}))
  if(!table.aka.length&&defaults)table.aka=defaults.aka.map(row=>({...row}))
  for(const id in names)for(let i=1;i<=(human(id)?100:1);i++)if(!table[id][i])throw Error(names[id]+' Lv.'+i+' がありません')
  for(const id in names){
   if(human(id)){
    // One base movement speed per hero, even for old custom growth curves.
    for(const row of table[id].slice(1))row.speed=table[id][1].speed
   }else for(let k=2;k<=3;k++){
    if(legacy&&defaults)table[id][k]=defaults[id][k]
    if(!table[id][k])throw Error(names[id]+' '+modes[k-1]+' がありません')
   }
  }
  return table
 }
 let defaults,table,custom=false
 function select(){table=defaults}
 const ready=fetch('stats.csv').then(r=>{
  if(!r.ok)throw Error('CSVを読み込めませんでした')
  return r.text()
 }).then(csv=>{defaults=parse(csv);select()})
 function get(id,level=1){return table[id][level]}
 function csv(){
  const rows=[header]
  for(const id in names)table[id].forEach((r,i)=>rows.push([names[id],human(id)?i:1,...fields.map(k=>k==='mult'?Number((r[k]*100).toFixed(10)):r[k]),human(id)?'-':modes[i-1]].join(',')))
  return '\ufeff'+rows.join('\r\n')+'\r\n'
 }
 function combat(id,p){
  if(!p){
   try{p=Forge.read()}catch{return {...get(id),level:1,ct:15}}
  }
  const level=p.levels[id],base=get(id,level),{bonus:g,ct}=Forge.stats(id,p)
  return {...base,level,power:base.power+g.atk,defense:base.defense+g.defense,hp:base.hp+g.hp,ct,
   speed:+(base.speed+g.speed).toFixed(6),crit:Math.min(100,base.crit+g.crit),mult:+(base.mult+g.mult).toFixed(6)}
 }
 function damage(source,target,scale,roll=Math.random()){
  const critical=roll*100<source.crit
  return {critical,value:Math.max(1,Math.round(scale*source.power*100/(100+target.defense)*(critical?source.mult:1)))}
 }
 const traits={
  chidori:['明鏡止水','ジャスト回避後、5秒間攻撃力が25%上昇。極・ジャスト回避なら50%上昇する。'],
  sui:['追い風','風巻が1回当たるごとに移動速度が5%上昇。最大5重（25%）まで重なり、最後の命中から5秒間持続する。'],
  aka:['背水の陣','失ったHPの割合と同じだけ攻撃力が上昇する。残りHPが半分なら攻撃力は1.5倍になる。'],
  pirate:['老練の剣技','極・ジャストパリィ成功直後の反撃は、銃の二連射がどちらも必ず会心になる。'],
  kongo:['難攻不落','装備を含む防御力の100%を攻撃力に加算する。'],
  higan:['魂喰い','与えたダメージに応じて自身のHPを回復。通常攻撃は所持中、巨大鎌は発動時に消費した魂蝶の数で吸収率が変化。0匹で5%、1匹で10%、2匹で15%、3匹で25%を吸収する。'],
  kasumi:['暗殺術','敵の背後から攻撃を当てると、その一撃の会心確率が40ポイント上昇する。']
 }
 return {traits,traitLevel:30,sheets,modes,ready,parse,get,csv,names,roman,combat,damage,select,get custom(){return custom}}
})()
