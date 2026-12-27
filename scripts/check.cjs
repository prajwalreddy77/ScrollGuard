const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const ext=path.resolve(__dirname,'../extension'),m=JSON.parse(fs.readFileSync(path.join(ext,'manifest.json')));
const files=[m.background.service_worker,m.action.default_popup,m.options_page,...Object.values(m.icons),...m.content_scripts.flatMap(s=>[...s.js,...s.css])];
for(const f of files)if(!fs.existsSync(path.join(ext,f)))throw Error('Missing '+f);
for(const f of fs.readdirSync(ext,{recursive:true}).filter(f=>f.endsWith('.js')))cp.execFileSync(process.execPath,['--check',path.join(ext,f)],{stdio:'inherit'});
console.log('Manifest and JavaScript syntax checks passed.');
