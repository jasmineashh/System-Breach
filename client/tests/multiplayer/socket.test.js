import test from "node:test";
import assert from "node:assert/strict";
import {io} from "socket.io-client";
import {spawn} from "node:child_process";
import {createServer} from "node:net";
import {fileURLToPath} from "node:url";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const once=(socket,event)=>new Promise((resolve,reject)=>{
 const timeout=setTimeout(()=>{socket.off(event,handler);reject(new Error("Timed out: "+event));},4000);
 const handler=value=>{clearTimeout(timeout);resolve(value);};
 socket.once(event,handler);
});
async function port(){
 const s=createServer();await new Promise((r,j)=>{s.once("error",j);s.listen(0,"127.0.0.1",r);});
 const p=s.address().port;await new Promise(r=>s.close(r));return p;
}
test("four real sockets host, join, ready, start, move and vote", {timeout:20000},async()=>{
 const p=await port(),url="http://127.0.0.1:"+p;
 const child=spawn(process.execPath,["index.js"],{cwd:fileURLToPath(new URL("../../../server/",import.meta.url)),env:{...process.env,PORT:String(p),HOST:"127.0.0.1"},stdio:"ignore"});
 const clients=[];
 try{
  let live=false;
  for(let i=0;i<50;i++){try{const r=await fetch(url+"/api/health");if(r.ok){live=true;break;}}catch{}await sleep(100);}
  assert.ok(live,"temporary backend started");
  for(let i=0;i<4;i++){const s=io(url,{transports:["websocket"],reconnection:false,autoConnect:false});clients.push(s);const connected=once(s,"connect");s.connect();await connected;}
  const ack=(s,event,data)=>s.timeout(3000).emitWithAck(event,data);
  const created=await ack(clients[0],"room:host",{character:{name:"Pilot",color:"red"}});
  assert.equal(created.ok,true);const code=created.room.code;
  for(let i=1;i<4;i++)assert.equal((await ack(clients[i],"room:join",{code,character:{name:"Pilot "+i,color:"red"}})).ok,true);
  await sleep(250);
  for(const s of clients)assert.equal((await ack(s,"room:ready",{ready:true})).ok,true);
  await sleep(250);
  const started=clients.map(s=>once(s,"game:started"));
  assert.equal((await ack(clients[0],"room:start",{})).ok,true);
  const privateStates=await Promise.all(started);
  assert.equal(privateStates.filter(x=>x.role==="rogue").length,1);
  assert.ok(privateStates.every(x=>x.room.players.every(p=>!("role" in p))));
  const first=privateStates[0].room.players.find(p=>p.id===clients[0].id);
  await sleep(3200);
  clients[0].emit("game:move",{x:first.x+5,y:first.y,moving:true,flipX:false});
  let moved=false;
  for(let i=0;i<8;i++){const snapshot=await once(clients[1],"game:state");if(snapshot.players.find(p=>p.id===clients[0].id)?.x>=first.x+4){moved=true;break;}}
  assert.ok(moved,"movement reached another socket");
  await sleep(80);
  const correction=once(clients[0],"game:correction");clients[0].emit("game:move",{x:0,y:0});assert.ok((await correction).x>0);
  const engineerIndex=privateStates.findIndex(s=>s.role==="engineer");
  assert.equal((await ack(clients[engineerIndex],"vent:enter",{})).ok,false);
  await sleep(160);
  assert.ok((await ack(clients[0],"meeting:call",{})).ok);
  const discussion=await once(clients[1],"game:state");
  assert.equal(discussion.meeting?.stage,"discussion");
  const meetingId=discussion.meeting.id;
  assert.ok((await ack(clients[1],"meeting:chat",{meetingId,text:"Checking the crew"})).ok);
  await sleep(160);
  for(const s of clients)assert.ok((await ack(s,"meeting:vote",{meetingId,targetId:"skip"})).ok);
  const result=await once(clients[2],"game:state");assert.equal(result.meeting?.stage,"result");assert.equal(result.meeting.result.ejectedId,null);
  const ended=once(clients[1],"room:ended");clients[0].disconnect();assert.ok((await ended).message);
 }finally{for(const s of clients)s.disconnect();child.kill();}
});
