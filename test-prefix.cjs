const assert=require('node:assert/strict'),fs=require('fs'),events=require('events');
const guild=process.env.GUILD_ID='prefix-test-'+process.pid;
const file='channel-'+guild+'.txt';
const child=new events.EventEmitter();
let input='';
child.stdin={write:x=>input+=x};
require('./launch.cjs');
let ready;
require.cache[require.resolve('./launch.cjs')].exports=callback=>{ready=callback;return child};
global.fetch=async()=>{throw Error('offline test')};
const {handleMessage}=require('./bot.cjs');
const messages=[];
const send=(content,channel_id='a',extra={})=>handleMessage({content,guild_id:guild,channel_id,author:{id:'member'},member:{roles:[]},...extra},async(path,method,body)=>{
 assert.equal(path,'channels/'+channel_id+'/messages');
 messages.push(body.content);
});
(async()=>{
 try{
 await send('/select-this-channel');
 for(const extra of [{guild_id:'other'},{author:{bot:true}},{webhook_id:'1'}])await send('!select-this-channel','a',extra);
 assert.equal(messages.length,0);
 await send('!select-this-channel');assert.equal(fs.readFileSync(file,'utf8'),'a');
 await send('!start','b');assert.equal(messages.length,1);
 await send('!start');assert.match(messages.at(-1),/Starting/);
 await send('!show');assert.match(messages.at(-1),/starting/);
 await send('!select-this-channel','b');assert.equal(fs.readFileSync(file,'utf8'),'b');
 await send('!stop');assert.equal(input,'');
 ready();
 const pending=send('!STOP','b');
 assert.equal(input,'execute unless entity @a run stop\nlist\n');
 child.emit('consoleLine','[22:52:03] [Server thread/INFO] [minecraft/MinecraftServer]: There are 2 of a max of 20 players online: Alex, Steve');
 await pending;
 assert.match(messages.at(-1),/Players are online/);
 console.log('Prefix tests passed');
 }finally{if(fs.existsSync(file))fs.unlinkSync(file)}
})();
