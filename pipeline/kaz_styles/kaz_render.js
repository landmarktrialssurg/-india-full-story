// node kaz_render.js spec.json out.mp4 [stills t1,t2]
const {chromium}=require('playwright');const fs=require('fs');const {spawn}=require('child_process');
(async()=>{const spec=JSON.parse(fs.readFileSync(process.argv[2]));const out=process.argv[3];
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+__dirname+'/kaz.html');await p.evaluate(s=>{window.SPEC=s},spec);await p.evaluate(()=>Promise.all(['700 20px InterB','700 40px Playfair','30px Dev'].map(f=>document.fonts.load(f))));await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(400);
if(process.argv[4]==='stills'){for(const t of process.argv[5].split(',').map(Number)){await p.evaluate(t=>frame(t),t);await p.screenshot({path:`${out}_${t}.jpg`,type:'jpeg',quality:80});}}
else{const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate','30','-i','-','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p',out]);
const N=Math.round(spec.dur*30);for(let f=0;f<N;f++){await p.evaluate(t=>frame(t),f/30);const buf=await p.screenshot({type:'jpeg',quality:90});if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));}
ff.stdin.end();await new Promise(r=>ff.on('close',r));}
await b.close();})();
