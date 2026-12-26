import {createInterface} from 'node:readline';
import {refresh,startWatch,endWatch} from './session.mjs';
const port=Number(process.argv[2]);
const lines=createInterface({input:process.stdin,terminal:false});
for await(const line of lines){
 try{
  const request=JSON.parse(line);
  const mode=request.remove?'remove':request.repair?'repair':'preview';
  if(mode==='remove')endWatch();
  const ok=await refresh(port,mode,request);
  if(ok&&mode!=='remove'&&(request.repair||request.commit))await startWatch(port);
  console.log(ok?'ok':'offline');
 }catch{console.log('offline')}
}
