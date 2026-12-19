import test from "node:test";
import assert from "node:assert/strict";
import {io} from "socket.io-client";
import {createServer} from "node:http";
import express from "../../../server/node_modules/express/index.js";
import {Server} from "../../../server/node_modules/socket.io/dist/index.js";
import {testDatabase} from "../../../server/tests/helpers/testDatabase.js";
import {createAuthRouter} from "../../../server/auth/routes.js";
import {installSocketAuth} from "../../../server/auth/socketAuth.js";
import {createMatchRouter} from "../../../server/matches/routes.js";
import {createMatchRecorder} from "../../../server/matches/records.js";
import {attachSocketRooms} from "../../../server/multiplayer/socketRooms.js";
import {tokenHash} from "../../../server/auth/security.js";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const once=(socket,event,timeoutMs=5000)=>new Promise((resolve,reject)=>{
 const timeout=setTimeout(()=>{socket.off(event,handler);reject(new Error("Timed out: "+event));},timeoutMs);
 const handler=value=>{clearTimeout(timeout);resolve(value);};
 socket.once(event,handler);
});
const until=async(fn,timeout=5000)=>{
 const end=Date.now()+timeout;
 while(Date.now()<end){const result=await fn();if(result)return result;await sleep(40);}
 throw new Error("Condition timed out");
};
test("four authenticated sockets: origin, cookie, canonical identity, tasks, vote, persistence, logout and fresh room",{timeout:60000},async()=>{
 const db=await testDatabase();
 const origin="http://localhost:5173",app=express(),http=createServer(app);
 const server=new Server(http,{cors:{origin,credentials:true},allowRequest:(req,cb)=>cb(null,req.headers.origin===origin)});
 const auth=installSocketAuth(server,db,{origin});
 const recorder=createMatchRecorder(db,{intervalMs:100,log:{info(){},error(){}}});
 const rooms=attachSocketRooms(server,{onFinished:room=>recorder.record(room)});
 app.use(express.json());app.use("/api/auth",createAuthRouter(db,{origin,onRevoke:auth.revoke}));
 app.use("/api/matches",createMatchRouter(db,{origin}));
 await new Promise(r=>http.listen(0,"127.0.0.1",r));
 const url="http://127.0.0.1:"+http.address().port;
 const all=[];
 const request=async(path,cookie,method="GET",data)=>{
  const headers={Origin:origin};if(cookie)headers.Cookie=cookie;
  if(data!==undefined)headers["Content-Type"]="application/json";
  const res=await fetch(url+path,{method,headers,body:data===undefined?undefined:JSON.stringify(data)});
  return {status:res.status,body:await res.json(),cookie:res.headers.get("set-cookie")?.split(";")[0]};
 };
 async function register(i){
  const username="Crew_"+i,password="Dummy-Test-Pass-123!";
  const r=await request("/api/auth/register",null,"POST",{username,email:"crew"+i+"@example.invalid",password,confirmPassword:password});
  assert.equal(r.status,201);return {cookie:r.cookie,id:r.body.user.id,username};
 }
 function socket(cookie,customOrigin=origin){
  const s=io(url,{transports:["websocket"],reconnection:false,autoConnect:false,extraHeaders:{Origin:customOrigin,...(cookie?{Cookie:cookie}:{})}});
  all.push(s);return s;
 }
 async function connect(cookie){
  const s=socket(cookie),done=once(s,"connect");s.connect();await done;return s;
 }
 async function rejected(cookie,customOrigin){
  const s=socket(cookie,customOrigin),done=once(s,"connect_error");s.connect();await done;assert.equal(s.connected,false);
 }
 async function ack(s,event,data){
  for(let i=0;i<5;i++){
   const reply=await s.timeout(3000).emitWithAck(event,data);
   if(!reply?.ok&&/^Please wait/.test(reply?.message??"")){await sleep(250);continue;}
   return reply;
  }throw new Error("Action remained busy: "+event);
 }
 try{
  await rejected();
  assert.equal((await request("/api/matches/history")).status,401);
  const people=[];
  for(let i=0;i<5;i++)people.push(await register(i));
  await rejected(people[0].cookie,"https://untrusted.invalid");
  await db.query("UPDATE sb_sessions SET expires_at=now()-interval '1 second' WHERE user_id=$1",[people[4].id]);
  await rejected(people[4].cookie);
  const clients=[];for(let i=0;i<4;i++)clients.push(await connect(people[i].cookie));
  async function openRoom(){
   const created=await ack(clients[0],"room:host",{character:{name:"Forged",color:"red",hat:"crown"}});
   assert.equal(created.ok,true);assert.equal(created.room.players[0].character.name,people[0].username);
   assert.equal(created.room.players[0].character.color,"cyan");
   for(let i=1;i<4;i++)assert.equal((await ack(clients[i],"room:join",{code:created.room.code,character:{name:"Spoof"}})).ok,true);
   return created.room.code;
  }
  let code=await openRoom();
  const duplicate=await connect(people[0].cookie);
  assert.equal((await ack(duplicate,"room:host",{})).ok,false);duplicate.disconnect();
  async function startMatch(){
   await sleep(250);for(const s of clients)assert.equal((await ack(s,"room:ready",{ready:true})).ok,true);
   const started=clients.map(s=>once(s,"game:started"));await sleep(250);
   assert.equal((await ack(clients[0],"room:start",{})).ok,true);return Promise.all(started);
  }
  let states=await startMatch();
  assert.equal(states.filter(s=>s.role==="rogue").length,1);
  assert.ok(states.every(s=>s.room.players.every(p=>!("role" in p)&&!("accountId" in p)&&!("email" in p))));
  const first=states[0].room.players.find(p=>p.id===clients[0].id);
  await sleep(3200);
  clients[0].emit("game:move",{x:first.x+5,y:first.y,moving:true,flipX:false});
  await until(()=>rooms.manager.roomOf(clients[0].id).players.get(clients[0].id).x>=first.x+4);
  const snap=await once(clients[1],"game:state");assert.ok(snap.players.find(p=>p.id===clients[0].id).x>=first.x+4);
  await sleep(100);
  const correction=once(clients[0],"game:correction");clients[0].emit("game:move",{x:0,y:0});assert.ok((await correction).x>0);
  const engineerIndex=states.findIndex(s=>s.role==="engineer");
  const engineer=clients[engineerIndex],p=rooms.manager.roomOf(engineer.id).players.get(engineer.id);
  assert.equal((await ack(engineer,"vent:enter",{})).ok,false);
  // Test-only placement: actual socket mission RPC, without a lengthy navigation script.
  const before={x:p.x,y:p.y};p.x=1512;p.y=246;
  const opened=await ack(engineer,"mission:open",{missionId:"network"});assert.equal(opened.ok,true);
  await sleep(350);
  const c=opened.challenge;
  assert.equal((await ack(engineer,"mission:submit",{missionId:"network",challengeId:c.challengeId,answer:c.left.map(v=>[v,v])})).ok,true);
  assert.ok(p.completed.has("network"));Object.assign(p,before);
  await sleep(200);
  assert.ok((await ack(clients[0],"meeting:call",{})).ok);
  let discussion=await once(clients[1],"game:state");assert.equal(discussion.meeting.stage,"discussion");
  const meetingId=discussion.meeting.id;
  assert.ok((await ack(clients[1],"meeting:chat",{meetingId,text:"Checking the crew"})).ok);
  const rogueId=clients[states.findIndex(s=>s.role==="rogue")].id;
  await sleep(200);for(const s of clients)assert.ok((await ack(s,"meeting:vote",{meetingId,targetId:rogueId})).ok);
  const won=await until(()=>rooms.manager.roomOf(clients[0].id).winner,7000);assert.equal(won,"engineers");
  await until(async()=>Number((await db.query("SELECT count(*) AS n FROM sb_matches")).rows[0].n)===1);
  await sleep(200);
  const history=await request("/api/matches/history",people[engineerIndex].cookie);
  assert.equal(history.body.matches.length,1);assert.equal(history.body.matches[0].won,true);assert.equal(history.body.matches[0].missionsCompleted,1);
  const stats=await request("/api/matches/stats",people[engineerIndex].cookie);
  assert.equal(stats.body.stats.wins,1);assert.equal(stats.body.stats.matchesPlayed,1);
  const leaderboard=await request("/api/matches/leaderboard",people[0].cookie);
  assert.equal(leaderboard.body.players.length,4);assert.ok(leaderboard.body.players.every(p=>!("email" in p)&&!("id" in p)));
  for(const s of clients)assert.equal((await ack(s,"room:leave",{})).ok,true);
  code=await openRoom();states=await startMatch();
  const ended=once(clients[1],"room:ended");clients[0].disconnect();assert.ok((await ended).message);
  assert.equal(Number((await db.query("SELECT count(*) AS n FROM sb_matches")).rows[0].n),1);
  const revoked=once(clients[1],"disconnect");
  assert.equal((await request("/api/auth/logout",people[1].cookie,"POST",{})).status,200);
  await revoked;await rejected(people[1].cookie);
  await db.query("UPDATE sb_sessions SET expires_at=now()-interval '1 second' WHERE user_id=$1",[people[2].id]);
  const expired=once(clients[2],"disconnect");clients[2].emit("room:host",{});await expired;
  assert.equal(rooms.manager.roomOf(clients[2].id),null);
 }finally{
  for(const s of all)s.disconnect();rooms.close();recorder.close();
  await new Promise(r=>server.close(r));await db.close();
 }
});
