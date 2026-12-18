import test from "node:test";
import assert from "node:assert/strict";
import {RoomManager} from "../multiplayer/rooms.js";
import {CORE_MISSIONS,nearMission,progress} from "../multiplayer/gameRules.js";
function setup(){
 let time=1000;const m=new RoomManager({now:()=>time});
 const r=m.host("a",{name:"A"});
 for(const id of ["b","c","d"])m.join(id,r.room.code,{name:id});
 for(const id of ["a","b","c","d"])m.ready(id,true);
 m.start("a");time+=3500;
 const room=m.roomOf("a"),rogue=[...room.players.values()].find(p=>p.role==="rogue"),engineers=[...room.players.values()].filter(p=>p.role==="engineer");
 return {m,room,rogue,engineers,tick:n=>time+=n};
}
function near(p,id){
 const stations={ec2:[226,267],network:[1512,269],database:[874,165],security:[115,665],storage:[889,685],power:[1830,670]};
 const [x,feetY]=stations[id];p.x=x;p.y=feetY-23;
 assert.ok(nearMission(p,id));
}
function answer(c){
 if(c.missionId==="network")return {missionId:"network",challengeId:c.challengeId,answer:c.left.map(x=>[x,x])};
 if(c.missionId==="power")return {missionId:"power",challengeId:c.challengeId,answer:[...c.breakers]};
 if(c.missionId==="ec2")return {missionId:"ec2",challengeId:c.challengeId,response:{restoredServerIds:c.servers.map(s=>s.id)}};
 throw new Error("Unknown test");
}
test("engineer must approach console; rogue cannot use missions",()=>{
 const {m,engineers,rogue}=setup();const p=engineers[0];assert.equal(m.missionOpen(p.id,{missionId:"network"}).ok,false);near(p,"network");near(rogue,"network");assert.equal(m.missionOpen(rogue.id,{missionId:"network"}).ok,false);assert.equal(m.missionOpen(p.id,{missionId:"network"}).ok,true);
});
test("validated response marks completion and rejects replay",()=>{
 const {m,engineers,tick}=setup();const p=engineers[0];near(p,"network");const c=m.missionOpen(p.id,{missionId:"network"}).challenge;
 tick(500);assert.equal(m.missionSubmit(p.id,answer(c)).ok,true);assert.ok(p.completed.has("network"));assert.equal(m.missionSubmit(p.id,answer(c)).ok,false);
});
test("sabotage resets every affected completion and invalidates active challenge",()=>{
 const {m,engineers,rogue,tick,room}=setup();for(const p of engineers.slice(0,2))p.completed.add("network");
 const p=engineers[2];near(p,"network");const c=m.missionOpen(p.id,{missionId:"network"}).challenge;
 assert.equal(m.sabotage(rogue.id,{target:"network"}).ok,true);assert.equal(progress(room).done,0);
 assert.ok(engineers.every(p=>!p.completed.has("network")));tick(500);assert.equal(m.missionSubmit(p.id,answer(c)).ok,false);
 const fresh=m.missionOpen(p.id,{missionId:"network"}).challenge;tick(500);assert.equal(m.missionSubmit(p.id,answer(fresh)).ok,true);assert.equal(room.sabotages.network,false);assert.equal(engineers[0].completed.has("network"),false);
});
test("engineer sabotage denied, duplicate/invalid/cooldown denied",()=>{
 const {m,engineers,rogue}=setup();assert.equal(m.sabotage(engineers[0].id,{target:"network"}).ok,false);assert.equal(m.sabotage(rogue.id,{target:"security"}).ok,false);
 assert.equal(m.sabotage(rogue.id,{target:"power"}).ok,true);assert.equal(m.sabotage(rogue.id,{target:"database"}).ok,false);
});
test("power repair clears outage without adding core task",()=>{
 const {m,engineers,rogue,tick,room}=setup();const p=engineers[0];near(p,"power");assert.equal(m.missionOpen(p.id,{missionId:"power"}).ok,false);m.sabotage(rogue.id,{target:"power"});const c=m.missionOpen(p.id,{missionId:"power"}).challenge;tick(500);assert.equal(m.missionSubmit(p.id,answer(c)).ok,true);assert.equal(room.sabotages.power,false);assert.equal(p.completed.size,0);
});
test("EC2 minimum boot duration enforced",()=>{
 const {m,engineers,tick}=setup();const p=engineers[0];near(p,"ec2");const c=m.missionOpen(p.id,{missionId:"ec2"}).challenge;assert.equal(m.missionSubmit(p.id,answer(c)).ok,false);tick(9000);assert.equal(m.missionSubmit(p.id,answer(c)).ok,true);
});
test("elimination restricted by role, range, cooldown and leaves eliminated body",()=>{
 const {m,room,rogue,engineers,tick}=setup();const p=engineers[0],q=engineers[1];
 assert.equal(m.eliminate(p.id,{targetId:q.id}).ok,false);assert.equal(m.eliminate(rogue.id,{targetId:p.id}).ok,false);
 tick(6000);rogue.x=920;rogue.y=495;p.x=1500;p.y=690;assert.equal(m.eliminate(rogue.id,{targetId:p.id}).ok,false);
 p.x=925;p.y=495;assert.equal(m.eliminate(rogue.id,{targetId:p.id}).ok,true);assert.equal(p.alive,false);assert.equal(p.moving,false);
 assert.equal(m.eliminate(rogue.id,{targetId:q.id}).ok,false);assert.equal(m.publicRoom(room).players.find(x=>x.id===p.id).alive,false);
 q.x=930;q.y=495;tick(21000);assert.equal(m.eliminate(rogue.id,{targetId:q.id}).ok,true);assert.equal(room.winner,null);
 const last=engineers[2];last.x=935;last.y=495;tick(21000);assert.equal(m.eliminate(rogue.id,{targetId:last.id}).ok,true);assert.equal(room.winner,"rogue");
});
test("all living Engineers completing tasks wins",()=>{
 const {m,room,engineers,tick}=setup();for(const p of engineers)for(const id of CORE_MISSIONS)p.completed.add(id);
 const p=engineers[0];p.completed.delete("network");near(p,"network");const c=m.missionOpen(p.id,{missionId:"network"}).challenge;tick(500);assert.equal(m.missionSubmit(p.id,answer(c)).ok,true);assert.equal(room.winner,"engineers");
});
test("expired challenge rejected",()=>{const {m,engineers,tick}=setup();const p=engineers[0];near(p,"network");const c=m.missionOpen(p.id,{missionId:"network"}).challenge;tick(91000);assert.equal(m.missionSubmit(p.id,answer(c)).ok,false);});
