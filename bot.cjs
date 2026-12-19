const fs=require('fs'),launch=require('./launch.cjs');
const settings=require.main===module && fs.existsSync('.env')
 ? require('node:util').parseEnv(fs.readFileSync('.env','utf8')) : {};
const token=settings.DISCORD_TOKEN?.trim()||process.env.DISCORD_TOKEN;
const guild=settings.GUILD_ID?.trim()||process.env.GUILD_ID;
const appId=settings.DISCORD_APP_ID?.trim();
const publicKey=settings.DISCORD_PUBLIC_KEY?.trim().toLowerCase();
delete process.env.DISCORD_TOKEN;
const file='channel-'+guild+'.txt';
let channel=fs.existsSync(file)?fs.readFileSync(file,'utf8').trim():null;
let server,state='offline',notify=()=>{};
const net=require('node:net');
async function show(){
 const port=Number(fs.readFileSync('server/server.properties','utf8').match(/^server-port=(\d+)/m)?.[1]||25565);
 let ip=fs.readFileSync('setup/public-ip.txt','utf8').trim(),cached=true;
 const listening=server?null:new Promise(resolve=>{
  const socket=net.connect(port,'127.0.0.1');
  const finish=value=>{socket.destroy();resolve(value)};
  socket.setTimeout(800,()=>finish(false));
  socket.once('error',()=>finish(false));
  socket.once('connect',()=>finish(true));
 });
 try{
  const response=await fetch('https://api.ipify.org',{signal:AbortSignal.timeout(1200)});
  const value=(await response.text()).trim();
  if(response.ok&&net.isIPv4(value)){
   cached=false;
   if(ip!==value)fs.writeFileSync('setup/public-ip.txt',ip=value);
  }
 }catch{/* Keep the last known public address. */}
 const open=await listening;
 const status=server?state:open?'online (local port open)':'offline';
 return '**Minecraft:** '+status+'\n**Join address:** `'+ip+':'+port+'`'+(cached?' (last known IP)':'');
}
// Optional host controller documented in controller/README.md.
// An unset or missing script allows standalone play. The stored copy is never a fallback.
function guardedStart(start){
 const script=(process.env.GAME_START_CONTROLLER||settings.GAME_START_CONTROLLER||'').trim();
 try{
  if(script)fs.statSync(script);
 }catch(error){
  if(error.code!=='ENOENT')return 'Cannot check server availability. Start denied.';
  return start();
 }
 if(!script)return start();
 const gate=require('node:child_process').spawn('powershell.exe',
  ['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',script],
  {windowsHide:true,stdio:['pipe','pipe','inherit']});
 return new Promise(resolve=>{
  const denied='Cannot check server availability. Start denied.';
  const lines=require('node:readline').createInterface({input:gate.stdout});
  let pending=true;
  const finish=message=>{
   if(!pending)return;
   pending=false;
   clearTimeout(timer);
   gate.stdin.end();
   resolve(message);
  };
  const timer=setTimeout(()=>{finish(denied);gate.kill()},10000);
  gate.stdin.on('error',()=>finish(denied));
  gate.once('error',()=>finish(denied));
  gate.once('close',()=>finish(denied));
  lines.once('line',line=>{
   if(!pending)return;
   if(line!=='ALLOW'||gate.exitCode!==null)return finish(line==='ALLOW'?denied:line||denied);
   // launch() creates the Java process synchronously before releasing the mutex.
   try{finish(start())}catch(e){console.error(e.message);finish('Minecraft could not start.')}
  });
 });
}

function stopIfEmpty(proc){
 state='checking players';
 return new Promise(resolve=>{
  function finish(message,next='online'){
   clearTimeout(timer);
   proc.off('consoleLine',onLine);
   proc.off('close',onClose);
   if(server===proc&&state==='checking players')state=next;
   resolve(message);
  }
  function onClose(){finish('Minecraft has exited.')}
  function onLine(line){
   const message=line.replace(/\x1b\[[0-9;]*m/g,'').match(/^\[.+?\] \[Server thread\/INFO\](?: \[[^\]]+\])?: (.*)$/)?.[1];
   if(message==='Stopping the server'||message==='Stopping server')
    finish('Stopping Minecraft and saving the world.','stopping');
   else if(/^There are [1-9]\d* of a max of \d+ players online:/.test(message))
    finish('Players are online. Minecraft will stay running.');
  }
  const timer=setTimeout(()=>finish('Could not confirm shutdown. Check !show before retrying.'),5000);
  proc.on('consoleLine',onLine);
  proc.once('close',onClose);
  // Minecraft evaluates the selector and runs stop in the same server command.
  // A skipped execute can be silent. Ask for the count for the Discord reply.
  proc.stdin.write('execute unless entity @a run stop\nlist\n');
 });
}

function command(i){
 if(i.guild_id!==guild)return;
 const name=i.data.name;
 if(name==='select-this-channel'){
  fs.writeFileSync(file,i.channel_id);
  channel=i.channel_id;
  return 'Minecraft controls are now active only in this channel.';
 }
 if(!channel||channel!==i.channel_id)return;
 if(name==='show')return show();
 if(name==='start'){
  if(server)return 'Server is '+state+'.';
  return guardedStart(()=>{
   if(server)return 'Server is '+state+'.';
  server=launch(()=>{if(state==='starting'){state='online';notify('Minecraft is ready.')}});
  state='starting';
  server.on('error',e=>console.error(e.message));
  server.on('close',code=>{
   const clean=state==='stopping'&&code===0;
   server=null;state='offline';
   notify(clean?'Minecraft has stopped.':'Minecraft exited. Check server/logs/latest.log.');
  });
  return 'Starting Better MC. This can take several minutes.';
  });
 }
 if(name==='stop'){
  if(!server)return 'Server is offline.';
  if(state==='stopping')return 'Already stopping.';
  if(state==='starting')return 'Minecraft is still starting. Try again when ready.';
  if(state!=='online')return 'Already checking for players.';
  return stopIfEmpty(server);
 }
}
async function api(route,method='GET',body){
 const r=await fetch('https://discord.com/api/v10/'+route,{method,headers:{Authorization:'Bot '+token,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(15000)});
 if(!r.ok)throw Error('Discord HTTP '+r.status+' '+(await r.json()).message);
 if(r.status!==204)return r.json();
}
async function handleMessage(m,request=api){
 if(m.guild_id!==guild||!m.author||m.author.bot||m.webhook_id)return;
 const match=/^!(select-this-channel|show|start|stop)$/i.exec(m.content?.trim());
 if(!match)return;
 const name=match[1].toLowerCase();
 if(name!=='select-this-channel'&&m.channel_id!==channel)return;
 const reply=content=>request('channels/'+m.channel_id+'/messages','POST',{content,allowed_mentions:{parse:[]}});
 const input={guild_id:guild,channel_id:m.channel_id,data:{name}};
 if(name==='select-this-channel'){
  await reply('Minecraft controls are active here. Use !show, !start or !stop.');
  command(input);
  console.log('Selected channel',m.channel_id);
  return;
 }
 const content=await command(input);
 if(content&&m.channel_id===channel)await reply(content);
}
function gateway(){
 const ws=new WebSocket('wss://gateway.discord.gg/?v=10&encoding=json');
 let seq=null,timer,acked=true;
 const send=(op,d)=>ws.send(JSON.stringify({op,d}));
 function beat(){if(!acked)return ws.close();acked=false;send(1,seq)}
 ws.onmessage=async ({data})=>{
  const {op,t,d,s}=JSON.parse(data);
  if(s!=null)seq=s;
  if(op===10){
   timer=setInterval(beat,d.heartbeat_interval);
   send(2,{token,intents:1|512|32768,properties:{os:'windows',browser:'bmc',device:'bmc'}});
  }
  if(op===11)acked=true;
  if(op===1)send(1,seq);
  if(op===7||op===9)ws.close();
  if(t==='READY')console.log('Connected as',d.user.username,'- use !select-this-channel');
  if(t==='GUILD_CREATE'&&d.id===guild)console.log('Control server connected');
  if(t==='MESSAGE_CREATE')handleMessage(d).catch(e=>console.error('Command failed:',e.message));
 };
 ws.onerror=()=>console.error('Discord connection failed');
 ws.onclose=({code})=>{clearInterval(timer);console.log('Disconnected',code);if(code===4014)console.error('Enable Message Content Intent in Discord Developer Portal > Bot.');else if(code!==4004)setTimeout(gateway,7500)};
}
async function main(){
 if(!token||!/^\d{17,20}$/.test(guild))throw Error('Set DISCORD_TOKEN and GUILD_ID in .env or run Discord Bot.cmd -Reset.');
 const me=await api('oauth2/applications/@me');
 if(guild===me.id)throw Error('GUILD_ID is the Application ID. In Discord, right-click your server, choose Copy Server ID and paste it into GUILD_ID in .env.');
 if(appId && appId!==me.id)throw Error('DISCORD_APP_ID does not match the bot token. Check .env.');
 if(publicKey && publicKey!==me.verify_key?.toLowerCase())throw Error('DISCORD_PUBLIC_KEY does not match the application. Check .env.');
 console.log('Invite this bot if needed: https://discord.com/oauth2/authorize?client_id='+me.id+'&scope=bot%20applications.commands&permissions=3072&guild_id='+guild);
 const route='applications/'+me.id+'/guilds/'+guild+'/commands';
 const previous=await api(route);
 for(const cmd of previous){
  if(cmd.type===1&&['start','stop','show','select-this-channel'].includes(cmd.name))await api(route+'/'+cmd.id,'DELETE');
 }
 notify=content=>{if(channel)api('channels/'+channel+'/messages','POST',{content}).catch(e=>console.error(e.message))};
 gateway();
 process.on('SIGINT',()=>{if(!server)process.exit();state='stopping';server.once('close',()=>process.exit());server.stdin.write('stop\n')});
}
if(require.main===module){
 const lock=net.createServer(socket=>socket.end());
 lock.on('error',e=>{console.error(e.code==='EADDRINUSE'?'Minecraft bot already running.':e.message);process.exitCode=1});
 lock.listen('\\\\.\\pipe\\better-mc-discord-'+guild,()=>main().catch(e=>{console.error(e.message);lock.close();process.exitCode=1}));
}
module.exports=command;

module.exports.handleMessage=handleMessage;
