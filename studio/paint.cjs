// Paint the same expressions sampled by stage.cjs without starting a second
// running game. All scripts and the three landscape plates are local.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
(async()=>{
 const dir=path.join(__dirname,'build');
 const atlas=JSON.parse(fs.readFileSync(path.join(dir,'expressions.json'),'utf8'));
 const browser=await chromium.launch({channel:process.env.WINTER_CHROME?'chrome':undefined});
 try{
   const page=await browser.newPage({offline:true});
   for(const name of ['horizon','sky','acting','rig','face','features'])
     await page.addScriptTag({path:path.join(__dirname,'../journey',name+'.js')});
   const dome=await page.evaluate(async()=>{
     await window.alpineReady;
     if(!window.alpineDome)throw Error('The painted mountain plates were not decoded');
     return window.alpineDome.toDataURL('image/png').split(',')[1];
   });
   fs.writeFileSync(path.join(dir,'dome.png'),Buffer.from(dome,'base64'));
   const face=await page.evaluate(({columns,tile,gutter:g,cells})=>{
     const sheet=document.createElement('canvas');
     sheet.width=columns*tile;sheet.height=Math.ceil(cells.length/columns)*tile;
     const c=sheet.getContext('2d',{alpha:false,willReadFrequently:true}),n=tile-2*g;
     c.imageSmoothingQuality='high';
     for(const [i,{pose}] of cells.entries()){
       const src=window.snowPortrait(pose),x=i%columns*tile,y=Math.floor(i/columns)*tile;
       if(src.width!==1024||src.height!==1024)throw Error('Expected single 1024px UV portrait');
       // Extrude the outside pixels into all four gutters and corners. The
       // shader samples the inset rectangle, never a neighbouring expression.
       const strips=[[0,1,0,g],[0,src.width,g,n],[src.width-1,1,g+n,g]];
       for(const [u,w,dx,dw] of strips)for(const [v,h,dy,dh] of strips)
         c.drawImage(src,u,v,w,h,x+dx,y+dy,dw,dh);
     }
     return sheet.toDataURL('image/png').split(',')[1];
   },atlas);
   fs.writeFileSync(path.join(dir,'face.png'),Buffer.from(face,'base64'));
   console.log('Packed',atlas.cells.length,'painted poses into',atlas.columns*atlas.tile,'px');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

