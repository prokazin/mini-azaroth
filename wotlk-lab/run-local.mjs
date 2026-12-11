import net from 'node:net';
import { existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { spawn } from 'node:child_process';
const root=resolve(process.argv[2]||'local-webclient');
const launch=process.argv.includes('--launch');
const host='127.0.0.1';
function tcp(port){return new Promise(ok=>{
  const s=net.createConnection({host,port});
  let done=false;
  function end(value){if(done)return;done=true;s.destroy();ok(value);}
  s.setTimeout(1500);s.once('connect',()=>end(true));s.once('error',()=>end(false));s.once('timeout',()=>end(false));
});}
async function http(port){
  try{const r=await fetch('http://'+host+':'+port+'/',{signal:AbortSignal.timeout(2500),redirect:'manual'});await r.body?.cancel();return r.status;}catch{return null;}
}
const checks=[['Auth server',3724],['World server',8085],['WebSocket gateway',8090],['Browser page',5173]];
async function report(){
  const results=await Promise.all(checks.map(async ([name,port])=>({name,port,reachable:await tcp(port)})));
  console.table(results);
  const page=await http(5173);
  console.log('Browser HTTP:',page??'unavailable');
  console.log('TCP/HTTP checks only; these do not prove WoW login or gameplay.');
  return {results,page};
}
let {results,page}=await report();
if(!launch){process.exitCode=results.every(x=>x.reachable)&&page>=200&&page<300?0:1;}
else{
  if(!existsSync(join(root,'package.json'))||!existsSync(join(root,'.env')))throw Error('Prepare the upstream client using setup.mjs first.');
  if(!results[0].reachable||!results[1].reachable)throw Error('Start TSWoW auth and world servers before the browser.');
  if(results[2].reachable||results[3].reachable)throw Error('Gateway/page port already occupied. Stop existing processes before launching; no process was killed.');
  const children=[];
  let stopping=false;
  function stop(code){if(stopping)return;stopping=true;for(const child of children){if(process.platform==='win32'){spawn('taskkill',['/pid',String(child.pid),'/T','/F'],{stdio:'ignore'});}else{try{process.kill(-child.pid,'SIGTERM');}catch{}}}process.exitCode=code;}
  process.on('SIGINT',()=>stop(0));process.on('SIGTERM',()=>stop(0));
  for(const name of ['gateway','dev']){
    const child=spawn('npm',['run',name],{cwd:root,stdio:'inherit',shell:process.platform==='win32',detached:process.platform!=='win32'});
    children.push(child);child.once('error',e=>{console.error(e.message);stop(1);});child.once('exit',code=>{if(!stopping){console.error(name+' exited: '+code);stop(1);}});
  }
  for(let i=0;i<60&&!stopping;i++){
    if(await tcp(8090)&&await tcp(5173)){const status=await http(5173);if(status>=200&&status<300){console.log('Open http://127.0.0.1:5173/ for the real login test. Ctrl+C stops the launched processes.');break;}}
    if(i===59){console.error('Startup readiness timeout. Inspect logs.');stop(1);break;}
    await new Promise(r=>setTimeout(r,2000));
  }
}
