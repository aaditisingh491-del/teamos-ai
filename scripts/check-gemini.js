// Explicit live check: sends only disposable synthetic task data to Gemini.
require('dotenv').config({quiet:true});
const crypto=require('crypto');
const pool=require('../db');
const app=require('../server');
const email=`ai-check-${crypto.randomUUID()}@example.test`;
let server,cookie;
async function main(){
  if(!process.env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY is not configured');
  server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));const base=`http://127.0.0.1:${server.address().port}`;
  async function call(method,path,body){const response=await fetch(base+path,{method,headers:{'content-type':'application/json',...(cookie?{cookie}:{})},body:JSON.stringify(body)});const data=await response.json();if(!response.ok)throw Error(`${path} returned ${response.status}: ${data.error||'unknown error'}`);const c=response.headers.get('set-cookie');if(c)cookie=c.split(';')[0];return data;}
  await call('POST','/api/auth/register',{name:'AI Test',email,password:crypto.randomBytes(24).toString('hex')});
  const {project}=await call('POST','/api/projects',{name:'Synthetic launch',description:'Test dependency-aware priorities'});
  const {task}=await call('POST',`/api/projects/${project.id}/tasks`,{title:'Complete security review',priority:'high'});
  await call('POST',`/api/projects/${project.id}/tasks`,{title:'Ship release',priority:'high',dependencies:[task.id]});
  await call('POST',`/api/projects/${project.id}/tasks`,{title:'Polish documentation',priority:'low'});
  const {insight}=await call('POST',`/api/projects/${project.id}/insights`,{});
  if(!/security/i.test(insight)||!/(release|ship)/i.test(insight)||!/(block|depend|prerequisite|before|first)/i.test(insight))throw Error('Gemini response did not mention the expected tasks and dependency; review output manually.');
  console.log('Live Gemini response for synthetic project:\n'+insight);
}
main().catch(e=>{console.error('Live Gemini check failed:',e.message);process.exitCode=1;}).finally(async()=>{try{await pool.query('DELETE FROM teamos.users WHERE email=$1',[email]);}finally{await pool.end();if(server)await new Promise(r=>server.close(r));}});
