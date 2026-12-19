const assert=require('node:assert/strict'),fs=require('fs'),net=require('net');
process.env.GUILD_ID='show-test-'+process.pid;
const path='channel-'+process.env.GUILD_ID+'.txt';
const ip=fs.readFileSync('setup/public-ip.txt','utf8').trim();
global.fetch=async()=>({ok:true,text:async()=>ip});
let ready;
const child=new (require('events').EventEmitter)();
child.stdin={write(){}};
require('./launch.cjs');
require.cache[require.resolve('./launch.cjs')].exports=fn=>{ready=fn;return child};
const cmd=require('./bot.cjs');
const call=(name,channel_id='a',permissions='0')=>cmd({data:{name},guild_id:process.env.GUILD_ID,channel_id,member:{permissions}});
(async()=>{
 try{
 assert.equal(call('show'),undefined);
 call('select-this-channel');
 assert.equal(call('show','b'),undefined);

 const result=await call('show');
 assert.ok(result.includes(ip+':27015'));assert.match(result,/offline/);
 call('start');assert.match(await call('show'),/starting/);
 ready();assert.match(await call('show'),/online/);
 const pending=call('stop');
 assert.match(await call('show'),/checking players/);
 child.emit('consoleLine','[22:52:03] [Server thread/INFO] [minecraft/MinecraftServer]: Stopping the server');
 await pending;
 assert.match(await call('show'),/stopping/);
 child.emit('close',0);
 global.fetch=async()=>{throw Error()};
 assert.match(await call('show'),/last known IP/);
 const listener=net.createServer(socket=>socket.end());
 await new Promise(resolve=>listener.listen(27015,'127.0.0.1',resolve));
 try{assert.match(await call('show'),/online/)}finally{listener.close()}
 console.log('Show tests passed');
 }finally{if(fs.existsSync(path))fs.unlinkSync(path)}
})()
