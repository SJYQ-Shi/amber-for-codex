import {refresh,startWatch,saved} from './session.mjs';
import {spawn} from 'node:child_process';
import net from 'node:net';
import {setTimeout as wait} from 'node:timers/promises';
const exe=process.argv[2];
const server=net.createServer();
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const port=server.address().port;
await new Promise(ok=>server.close(ok));
const env={...process.env};
delete env.AMBER_PYTHON;
const child=spawn(exe,['--remote-debugging-address=127.0.0.1','--remote-debugging-port='+port],{env,detached:true,stdio:'ignore'});
child.unref();
const timer=setTimeout(()=>process.exit(2),32000);
for(let n=0;n<100;n++){
 await wait(250);
 try{
  if(await refresh(port,'repair',saved())){
   await startWatch(port);clearTimeout(timer);process.exit(0);
  }
 }catch{}
}
process.exit(2);
