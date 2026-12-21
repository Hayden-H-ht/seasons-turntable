const fs=require('node:fs');
process.chdir(__dirname);
const read=file=>fs.readFileSync(file,'utf8').trim();
const shader={};
for(const name of ['common','stars','plate','field','motes','ears','grain','leaves','veins','snowfall','crystal','stamp','print','form','coat','post']) shader[name]=read(name+'.glsl');
const engine=['seasons.js','physics.js','behavior.js','actors.js','renderer.js'];
const shaders='const shaders={\n'+Object.entries(shader).map(([k,v])=>k+':`\n'+v+'\n`').join(',\n')+'\n};\n';
function build(page,template,scripts){
  const code=shaders+[...engine,...scripts].map(read).join('\n\n');
  new Function(code);
  const html=read(template).replace('/*STYLE*/',()=>read('player.css')).replace('/*INLINE*/',()=>code);
  fs.writeFileSync('../../'+page,html);
  console.log(page,Buffer.byteLength(html));
}
build('四季转盘.html','template.html',['music.js','touch.js','app.js']);
build('四季转盘-跳跃慢放.html','replay.html',['replay.js']);
build('四季转盘-播放器.html','player.html',['soundtrack.js','player-time.js','touch.js','player.js']);
