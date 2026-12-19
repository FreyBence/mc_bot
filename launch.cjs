const {spawn}=require('node:child_process'),fs=require('fs'),path=require('path');
module.exports=function launch(ready){
 const java=path.resolve('jdk-21.0.13.1+2-jre/bin/java.exe');
 const proc=spawn(java,['@user_jvm_args.txt','@libraries/net/neoforged/neoforge/21.1.234/win_args.txt','nogui'],{cwd:'server',windowsHide:true,stdio:['pipe','pipe','inherit']});
 proc.stdin.on('error',()=>{});
 proc.stdout.pipe(process.stdout,{end:false});
 require('readline').createInterface({input:proc.stdout}).on('line',line=>{
  if(/Done \([\d.]+s\)! For help/.test(line))ready();
  proc.emit('consoleLine',line);
 });
 return proc;
}
if(require.main===module){
 const proc=module.exports(()=>{
 console.log('READY');
 const socket=require('net').connect(27015,'127.0.0.1',()=>{ console.log('TCP OK');socket.end() });
 setTimeout(()=>proc.stdin.write('stop\n'),15000);
 });
 proc.on('close',code=>process.exitCode=code||0);
}
