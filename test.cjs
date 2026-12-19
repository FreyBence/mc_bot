const assert=require('node:assert/strict'),fs=require('fs'),events=require('events');
process.env.GUILD_ID='test-'+process.pid;
const path='channel-'+process.env.GUILD_ID+'.txt';
const child=new events.EventEmitter();
let input='',started=0;
child.stdin={write:x=>input+=x};
require('./launch.cjs');
let ready;
require.cache[require.resolve('./launch.cjs')].exports=callback=>{started++;ready=callback;return child};
const cmd=require('./bot.cjs');
const call=(name,channel='a',permissions='0',guild=process.env.GUILD_ID)=>cmd({data:{name},guild_id:guild,channel_id:channel,member:{permissions}});
(async()=>{
try{
 assert.equal(call('start'),undefined);

 assert.equal(call('select-this-channel','a','8','other'),undefined);
 assert.ok(call('select-this-channel'));
 assert.equal(fs.readFileSync(path,'utf8'),'a');
 assert.equal(call('start','b'),undefined);

 assert.match(call('start'),/Starting/);
 call('start');assert.equal(started,1);
 call('select-this-channel','b');
 assert.equal(call('stop'),undefined);assert.equal(input,'');
 assert.match(call('stop','b'),/starting/);assert.equal(input,'');
 ready();
 const report=msg=>child.emit('consoleLine','[22:52:03] [Server thread/INFO] [minecraft/MinecraftServer]: '+msg);
 const guard='execute unless entity @a run stop\nlist\n';
 const occupied=call('stop','b');
 assert.match(call('stop','b'),/checking/);
 report('There are 1 of a max of 20 players online: Alex');
 assert.match(await occupied,/Players are online/);
 assert.equal(input,guard);
 const empty=call('stop','b');
 report('Stopping the server');
 assert.match(await empty,/Stopping/);
 assert.match(call('stop','b'),/Already stopping/);
 assert.equal(input,guard+guard);
 child.emit('close',0);assert.match(call('stop','b'),/offline/);
 console.log('Bot tests passed');
}finally{if(fs.existsSync(path))fs.unlinkSync(path)}
})();
