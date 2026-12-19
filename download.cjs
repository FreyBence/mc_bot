const fs=require('fs'), {promisify}=require('util'),exec=promisify(require('child_process').execFile);
const get=(url,path)=>exec('curl.exe',['-fsSL','--retry','2','--max-time','120',url,'-o',path]);
const queue=require('./manifest.json').files.slice(),failed=[];
fs.mkdirSync('server/mods',{recursive:true});
async function worker(){
 while(queue.length){
 const {projectID:p,fileID:f}=queue.shift(),meta='cache/'+f+'.json';
 try{
 if(!fs.existsSync(meta))await get('https://www.curseforge.com/api/v1/mods/'+p+'/files/'+f,meta);
 const {fileName:n,fileLength:l,id,projectId}=JSON.parse(fs.readFileSync(meta)).data;
 if(id!==f||projectId!==p||!n||/[\\/:]/.test(n)||!(/\.(jar|zip)$/i.test(n)))throw Error(n);
 let dest=(n.endsWith('.jar')?'server/mods/':'server/resourcepacks/')+n;
 if(fs.existsSync('disabled/'+n)||fs.existsSync(dest)&&fs.statSync(dest).size===l)continue;
 await get('https://mediafilez.forgecdn.net/files/'+Math.floor(f/1000)+'/'+(f%1000)+'/'+encodeURIComponent(n),'cache/'+f+'.part');
 if(fs.statSync('cache/'+f+'.part').size!==l)throw Error('size');
 fs.renameSync('cache/'+f+'.part',dest);
 }catch(e){failed.push(f);console.error(f,e.message)}
 }
}
Promise.all(Array.from({length:5},worker)).then(()=>{console.log('missing',failed.length);if(failed.length)process.exitCode=1;else fs.writeFileSync('downloaded.ok','v54')})
