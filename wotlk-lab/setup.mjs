// Local-only interoperability lab. Node.js >=22 and Git required.
// Usage: node setup.mjs <WoW client directory> <TSWoW installation> <TrinityCore source>
import { existsSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { spawnSync } from 'node:child_process';
const args=process.argv.slice(2);
if(args.length!==3 || Number(process.versions.node.split('.')[0])<22) {
  console.error('Node 22+ required. Usage: node setup.mjs <client-dir> <tswow-install> <trinitycore-source>'); process.exit(1);
}
const [client,tswow,core]=args.map(x=>resolve(x).replaceAll('\\','/'));
for(const p of [client,tswow,core]) {
  if(/[\r\n#"'=]/.test(p)||!existsSync(p)) throw Error('Missing or unsupported path: '+p);
}
if(!existsSync(join(client,'Data'))) throw Error('WoW 3.3.5a client Data directory required.');
const root=resolve('local-webclient');
function run(bin,argv,cwd=process.cwd()){
  const r=spawnSync(bin,argv,{cwd,stdio:'inherit',shell:process.platform==='win32'&&bin==='npm'});
  if(r.error||r.status!==0) throw Error(bin+' failed: '+(r.error?.message??r.status));
}
if(existsSync(root)) throw Error('local-webclient already exists; choose a fresh working directory. No files overwritten.');
run('git',['clone','--depth','1','https://github.com/MrGreenCheezz/tswow-web-client.git',root]);
run('git',['rev-parse','HEAD'],root);
const env=[
'CLIENT_DIR='+client,'TSWOW_INSTALL='+tswow,'TRINITYCORE_DIR='+core,
'CLIENT_LOCALE=ruRU','VITE_CLIENT_LOCALE=ruRU',
'GATEWAY_HOST=127.0.0.1','GATEWAY_PORT=8090','WEB_HOST=127.0.0.1','WEB_PORT=5173',
'ALLOWED_ORIGINS=http://127.0.0.1:5173,http://localhost:5173',
'AUTH_HOST=127.0.0.1','AUTH_PORT=3724','WORLD_HOST=127.0.0.1','WORLD_PORT=8085',
'WORLD_FROM_REALMLIST=0','MODULE_UI_WRITE=0','GATEWAY_ACCOUNTS=0','PUBLIC_REGISTRATION=0'
].join('\n')+'\n';
writeFileSync(join(root,'.env'),env,{flag:'wx'});
run('npm',['install'],root);
run('npm',['run','doctor'],root);
run('npm',['run','client-data:generate'],root);
for(const script of ['assets:icons','assets:creatures','assets:items','assets:item-icons']) run('npm',['run',script],root);
console.log('Local preparation completed. Start your existing auth/world servers, then run npm run gateway and npm run dev in separate terminals in '+root);
console.log('Open http://127.0.0.1:5173/ only on this computer. Do not publish extracted resources.');
