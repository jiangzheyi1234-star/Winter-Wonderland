// Supply the face atlas and the same stitched cylindrical sky as the web game.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({channel:process.env.WINTER_CHROME?'chrome':undefined});
 try{
   const page=await browser.newPage({offline:true});
   const dir=path.join(__dirname,'build');fs.mkdirSync(dir,{recursive:true});
   await page.goto(pathToFileURL(path.join(__dirname,'../index.html')).href);
   await page.waitForSelector('body[data-ready=yes]',{timeout:65000});
   for(const name of ['dome','face']){
     const png=await page.evaluate(key=>(key==='face'?window.snowPortrait():window.alpineDome).toDataURL('image/png').split(',')[1],name);
     fs.writeFileSync(path.join(dir,name+'.png'),Buffer.from(png,'base64'));
   }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

