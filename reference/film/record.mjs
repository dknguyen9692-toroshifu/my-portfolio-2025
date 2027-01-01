// Records the sneak peek film (src/components/LaunchClip.astro) for touch devices: run it again whenever the film changes.
//   npm run dev, then: PLAYWRIGHT=<folder holding playwright-core> CHROME=<chrome or headless shell> node reference/film/record.mjs <empty folder>
//   swiftc -O reference/film/encode.swift -o <folder>/encode && <folder>/encode <folder>/f public/work/microsoft-ai/sneak-peek.mp4 500000
// rest.png (the film at rest, for reduced motion) becomes sneak-peek.webp, at quality 82.
import {createRequire} from 'module';
import {mkdirSync} from 'node:fs';
const pw=createRequire(process.env.PLAYWRIGHT+'/')('playwright-core');
process.chdir(process.argv[2]);mkdirSync('f',{recursive:true});
const b=await pw.chromium.launch({executablePath:process.env.CHROME});
const N=5,FPS=30;let T=0;const t0=Date.now();
const mk=async(i,rm)=>{const c=await b.newContext({viewport:{width:1440,height:900},reducedMotion:rm?'reduce':'no-preference'});const p=await c.newPage();await p.goto('http://localhost:4321/work/microsoft-ai/?slide=4');await p.waitForSelector('.slide.on .lc');await p.waitForTimeout(2500);
 await p.evaluate(async()=>{const lc=document.querySelector('.slide.on .lc');for(const im of lc.querySelectorAll('img')){im.loading='eager';im.decoding='sync';await im.decode().catch(()=>{})}await document.fonts.ready;
  const f=lc.querySelector('.frame');document.body.append(f.parentElement);window.__f=f;
  const st=document.createElement('style');st.textContent='body>*:not(.lc){display:none!important}html,body{margin:0!important;padding:0!important;overflow:hidden!important;background:#fff!important}body>.lc{position:fixed!important;inset:0;margin:0!important;width:1440px!important;height:900px;z-index:99999}.lc .frame{border-radius:0!important;box-shadow:none!important;width:1440px;height:900px}';document.head.append(st);
  lc.classList.add('film');
  // keep the film's own rules matching outside the deck
  for(const s of lc.querySelectorAll('style'))s.textContent=s.textContent.replaceAll('.deck .slide.on .lc ','body>.lc ')});
 await p.waitForTimeout(400);return p};
const rest=await mk(0,true);await rest.screenshot({path:'rest.png'});
const ps=await Promise.all(Array.from({length:N},(_,i)=>mk(i)));
T=await ps[0].evaluate(()=>{const a=document.getAnimations();window.__n=a.length;return Math.max(...a.map(x=>x.effect.getTiming().duration))})/1000;
const F=Math.round(T*FPS);console.log('T',T,'frames',F,'anims',await ps[0].evaluate(()=>window.__n));
await Promise.all(ps.map(async(p,i)=>{for(let k=i;k<F;k+=N){await p.evaluate(t=>{for(const a of document.getAnimations()){a.pause();a.currentTime=t}return new Promise(r=>requestAnimationFrame(()=>r()))},k*1000/FPS);await p.screenshot({path:`f/${String(k).padStart(5,'0')}.jpg`,type:'jpeg',quality:95})}}));
console.log('done',(Date.now()-t0)/1000);await b.close();
