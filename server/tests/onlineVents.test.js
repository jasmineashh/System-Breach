import test from "node:test";
import assert from "node:assert/strict";
import {RoomManager,canMoveTo} from "../multiplayer/rooms.js";
import {STATION_V71 as C} from "../../client/src/config/stationV71.js";
import {findSafeExit} from "../../client/src/gameplay/ventLogic.js";
function setup(){
 let time=1000;const m=new RoomManager({now:()=>time}),code=m.host("a",{}).room.code;
 for(const id of ["b","c","d"])m.join(id,code,{});for(const id of ["a","b","c","d"])m.ready(id,true);
 m.start("a");time+=10000;const room=m.roomOf("a"),rogue=[...room.players.values()].find(p=>p.role==="rogue"),eng=[...room.players.values()].filter(p=>p.role==="engineer");
 const tick=ms=>{time+=ms;m.tick(room);};
 const near=(p,id="vent-ec2")=>{const v=C.vents.find(x=>x.id===id);Object.assign(p,findSafeExit(v,C.player.feetHitbox.offsetY,canMoveTo));};
 return {m,room,rogue,eng,tick,near};
}
test("only nearby living Rogue Agent may enter",()=>{
 const {m,rogue,eng,near}=setup();assert.equal(m.ventEnter(rogue.id).ok,false);
 near(eng[0]);assert.equal(m.ventEnter(eng[0].id).ok,false);near(rogue);assert.ok(m.ventEnter(rogue.id).ok);
 assert.equal(m.ventEnter(rogue.id).ok,false);
});
test("concealed coordinates withheld; exposed helmet appears exactly after five seconds",()=>{
 const {m,room,rogue,tick,near}=setup();near(rogue);m.ventEnter(rogue.id);
 const pub=()=>m.publicRoom(room).players.find(p=>p.id===rogue.id);
 assert.equal(pub().x,null);assert.equal(pub().y,null);assert.equal(pub().exposedVentId,undefined);
 assert.equal(m.privateState(rogue.id).vent.session.ventId,"vent-ec2");
 tick(4999);assert.equal(pub().exposedVentId,undefined);tick(1);assert.equal(pub().exposedVentId,"vent-ec2");assert.equal(pub().x,null);
});
test("vent entry locks ordinary movement, sabotage, eliminate and reporting",()=>{
 const {m,rogue,eng,near}=setup();near(rogue);m.ventEnter(rogue.id);
 assert.equal(m.move(rogue.id,{x:rogue.x+2,y:rogue.y}).ok,false);
 assert.equal(m.sabotage(rogue.id,{target:"power"}).ok,false);
 assert.equal(m.eliminate(rogue.id,{targetId:eng[0].id}).ok,false);
 assert.equal(m.callMeeting(rogue.id).ok,false);assert.equal(m.report(rogue.id,{bodyId:eng[0].id}).ok,false);
});
test("travel requires settle time and valid linked route; travel conceals location",()=>{
 const {m,room,rogue,tick,near}=setup();near(rogue);m.ventEnter(rogue.id);
 assert.equal(m.ventTravel(rogue.id,{destination:"vent-security"}).ok,false);
 tick(5000);assert.equal(m.ventTravel(rogue.id,{destination:"vent-power"}).ok,false);
 assert.ok(m.ventTravel(rogue.id,{destination:"vent-security"}).ok);
 const p=m.publicRoom(room).players.find(p=>p.id===rogue.id);assert.equal(p.exposedVentId,undefined);assert.equal(p.x,null);
 assert.equal(m.privateState(rogue.id).vent.session.phase,"travelling");
 assert.equal(m.ventExit(rogue.id).ok,false);tick(650);assert.equal(m.privateState(rogue.id).vent.session.ventId,"vent-security");
 assert.equal(m.privateState(rogue.id).vent.session.exposed,false);assert.ok(canMoveTo(rogue.x,rogue.y));
});
test("arrival resets concealment timer, exits only after settle",()=>{
 const {m,rogue,tick,near}=setup();near(rogue);m.ventEnter(rogue.id);tick(5000);m.ventTravel(rogue.id,{destination:"vent-security"});tick(650);
 assert.equal(m.ventExit(rogue.id).ok,false);tick(400);assert.ok(m.ventExit(rogue.id).ok);
 assert.equal(m.privateState(rogue.id).vent.session,null);assert.ok(canMoveTo(rogue.x,rogue.y));
 assert.equal(m.ventEnter(rogue.id).ok,false);tick(2000);assert.ok(m.ventEnter(rogue.id).ok);
});
test("engineer meeting interrupts underground travel safely without ejection or teleport",()=>{
 const {m,room,rogue,eng,tick,near}=setup();near(rogue);m.ventEnter(rogue.id);tick(400);m.ventTravel(rogue.id,{destination:"vent-security"});
 const before={x:rogue.x,y:rogue.y};eng[0].x=920;eng[0].y=495;assert.ok(m.callMeeting(eng[0].id).ok);
 assert.equal(m.privateState(rogue.id).vent.session,null);assert.equal(rogue.x,before.x);assert.equal(rogue.y,before.y);
 tick(500);assert.equal(rogue.x,before.x);assert.ok(canMoveTo(rogue.x,rogue.y));assert.equal(m.ventEnter(rogue.id).ok,false);
 assert.ok(room.meeting);
});
test("exposed helmet does not force exit, travelling resets five-second exposure after arrival",()=>{
 const {m,rogue,near,tick}=setup();near(rogue,"vent-storage");m.ventEnter(rogue.id);tick(30000);assert.ok(m.privateState(rogue.id).vent.session.exposed);
 assert.ok(m.ventTravel(rogue.id,{destination:"vent-power"}).ok);tick(650);tick(4999);assert.equal(m.privateState(rogue.id).vent.session.exposed,false);tick(1);assert.equal(m.privateState(rogue.id).vent.session.exposed,true);
});
