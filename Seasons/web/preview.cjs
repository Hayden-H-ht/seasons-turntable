const fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname!=='/'){res.writeHead(404);res.end();return}
 res.writeHead(200,{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'});
 let page=fs.readFileSync(path.join(__dirname,'../../四季转盘.html'),'utf8');
 // 可选的静帧检查只用于本地测试，不写入成品
 const frame=Number(url.searchParams.get('frame'));
 if(url.searchParams.has('frame')&&Number.isFinite(frame)){
   page=page.replace('scene=makeRenderer(canvas);controls();requestAnimationFrame(frame)',
     'scene=makeRenderer(canvas);nav.hidden=true;const simulate=createCats(77),end='+Math.max(0,Math.min(frame,600))+
     ';let snap=clock.advance(0),cats=simulate(0,snap);for(let i=0;i<end*60;i++){const dt=Math.min(1/60,end-i/60);snap=clock.advance(dt);cats=simulate(dt,snap)}scene.draw(end,snap,cats)');
 }
 res.end(page);
});
server.listen(49757,'127.0.0.1',()=>console.log('http://127.0.0.1:49757/'));
setTimeout(()=>server.close(),1800000);
