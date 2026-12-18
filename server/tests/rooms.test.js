import test from "node:test";
import assert from "node:assert/strict";
import {RoomManager,canMoveTo,validSegment} from "../multiplayer/rooms.js";
function setup(n=4){
 let clock=1000;const manager=new RoomManager({now:()=>clock});
 const host=manager.host("p0",{name:"Pilot",color:"red",hat:"horns"});
 for(let i=1;i<n;i++)assert.equal(manager.join("p"+i,host.room.code,{name:"Player"+i,color:"red"}).ok,true);
 return {manager,code:host.room.code,tick:ms=>{clock+=ms}};
}
test("host issues six-character room code",()=>{const {manager,code}=setup(1);assert.match(code,/^[A-Z0-9]{6}$/);assert.equal(manager.roomOf("p0").hostId,"p0");});
test("duplicate color automatically resolves; no role leak",()=>{const {manager}=setup();const room=manager.publicRoom(manager.roomOf("p0"));assert.equal(new Set(room.players.map(p=>p.character.color)).size,4);assert.ok(room.players.every(p=>!("role" in p)));});
test("unknown room and duplicate membership rejected",()=>{const {manager,code}=setup();assert.equal(manager.join("bad","ZZZZZZ",{}).ok,false);assert.equal(manager.join("p0",code,{}).ok,false);});
test("only host starts; four and all ready required",()=>{const {manager}=setup();assert.equal(manager.start("p1").ok,false);assert.equal(manager.start("p0").ok,false);for(let i=0;i<4;i++)manager.ready("p"+i,true);assert.equal(manager.start("p0").ok,true);});
test("three players cannot start even ready",()=>{const {manager}=setup(3);for(let i=0;i<3;i++)manager.ready("p"+i,true);assert.equal(manager.start("p0").ok,false);});
test("one rogue and safe distinct spawns",()=>{const {manager}=setup(8);for(let i=0;i<8;i++)manager.ready("p"+i,true);assert.equal(manager.start("p0").ok,true);const players=[...manager.roomOf("p0").players.values()];assert.equal(players.filter(p=>p.role==="rogue").length,1);assert.equal(new Set(players.map(p=>p.x+","+p.y)).size,8);assert.ok(players.every(p=>canMoveTo(p.x,p.y)));assert.ok(manager.privateStart("p0").role);});
test("full room rejects ninth player",()=>{const {manager,code}=setup(8);assert.equal(manager.join("p8",code,{}).ok,false);});
test("movement validates speed and collision",()=>{const {manager,tick}=setup();for(let i=0;i<4;i++)manager.ready("p"+i,true);manager.start("p0");const p=manager.roomOf("p0").players.get("p0");tick(3200);const x=p.x,y=p.y;assert.equal(manager.move("p0",{x:x+5,y,moving:true}).ok,true);tick(100);assert.ok(manager.move("p0",{x:10,y:10}).correction);assert.equal(validSegment({x,y},{x:0,y:0}),false);});
test("role private and late join rejected",()=>{const {manager,code}=setup();for(let i=0;i<4;i++)manager.ready("p"+i,true);manager.start("p0");assert.equal(manager.join("late",code,{}).ok,false);assert.ok(manager.privateStart("p0").room.players.every(p=>!("role" in p)));});
test("lobby transfers host; playing disconnect closes match",()=>{const {manager}=setup(5);manager.leave("p0");assert.equal(manager.roomOf("p1").hostId,"p1");for(let i=1;i<5;i++)manager.ready("p"+i,true);manager.start("p1");assert.equal(manager.leave("p2").ended,true);assert.equal(manager.roomOf("p1"),null);});
