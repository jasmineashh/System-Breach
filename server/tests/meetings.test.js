import test from "node:test";
import assert from "node:assert/strict";
import {RoomManager} from "../multiplayer/rooms.js";
import {MEETING_DURATION,RESULT_DURATION,nearMeetingTable} from "../multiplayer/meetingRules.js";
function setup(){
 let time=1000;const m=new RoomManager({now:()=>time});const code=m.host("a",{name:"A"}).room.code;
 for(const id of ["b","c","d"])m.join(id,code,{name:id});for(const id of ["a","b","c","d"])m.ready(id,true);
 m.start("a");time+=10000;const room=m.roomOf("a"),all=[...room.players.values()],rogue=all.find(p=>p.role==="rogue"),eng=all.filter(p=>p.role==="engineer");
 const tick=ms=>{time+=ms;m.tick(room);};const near=p=>{p.x=920;p.y=495;};
 all.forEach(near);return {m,room,all,rogue,eng,tick,near};
}
function kill(s,p=s.eng[0]){assert.ok(s.m.eliminate(s.rogue.id,{targetId:p.id}).ok);}
test("both living roles can report a nearby body; dead and distant players denied",()=>{
 for(const role of ["rogue","engineer"]){
  const s=setup(),{m,room,rogue,eng}=s;kill(s);
  assert.equal(m.report(eng[0].id,{bodyId:eng[0].id}).ok,false);
  eng[1].x=1600;assert.equal(m.report(eng[1].id,{bodyId:eng[0].id}).ok,false);s.near(eng[1]);
  const reporter=role==="rogue"?rogue:eng[1];
  assert.equal(m.report(reporter.id,{bodyId:eng[0].id}).ok,true);assert.equal(room.meeting.bodyId,eng[0].id);
  assert.equal(m.report(eng[2].id,{bodyId:eng[0].id}).ok,false);
 }
});
test("emergency meeting requires table and is limited to one per player",()=>{
 const {m,room,eng,tick}=setup();const p=eng[0];p.x=100;assert.equal(m.callMeeting(p.id).ok,false);p.x=920;p.y=495;assert.ok(nearMeetingTable(p));
 assert.ok(m.callMeeting(p.id).ok);tick(MEETING_DURATION);tick(RESULT_DURATION);assert.equal(room.meeting,null);
 assert.equal(m.callMeeting(p.id).ok,false);
});
test("meeting stops movement, challenges, sabotage and elimination",()=>{
 const {m,room,rogue,eng}=setup();eng[0].challenge={id:"network"};assert.ok(m.callMeeting(eng[1].id).ok);
 assert.equal(eng[0].challenge,null);assert.equal(m.move(rogue.id,{x:925,y:495}).ok,false);assert.equal(m.sabotage(rogue.id,{target:"power"}).ok,false);
 assert.equal(m.eliminate(rogue.id,{targetId:eng[0].id}).ok,false);assert.equal(m.missionOpen(eng[0].id,{missionId:"network"}).ok,false);
 assert.equal(room.meeting.stage,"discussion");
});
test("dead chat and vote denied, valid messages attributed, cooldown and stale ID blocked",()=>{
 const s=setup(),{m,room,eng,rogue}=s;kill(s);m.report(rogue.id,{bodyId:eng[0].id});const meetingId=room.meeting.id;
 assert.equal(m.chat(eng[0].id,{meetingId,text:"secret"}).ok,false);
 assert.equal(m.vote(eng[0].id,{meetingId,targetId:rogue.id}).ok,false);
 assert.equal(m.chat(eng[1].id,{meetingId:0,text:"stale"}).ok,false);
 assert.ok(m.chat(eng[1].id,{meetingId,text:"<hello>"}).ok);
 assert.equal(m.chat(eng[1].id,{meetingId,text:"spam"}).ok,false);
 const state=m.publicRoom(room);assert.equal(state.meeting.messages[0].senderId,eng[1].id);assert.equal(state.meeting.messages[0].text,"<hello>");
});
test("private ballot, single vote, rogue ejected and engineers win after animation",()=>{
 const {m,room,all,rogue,eng,tick}=setup();m.callMeeting(eng[0].id);const meetingId=room.meeting.id;
 assert.ok(m.vote(eng[0].id,{meetingId,targetId:rogue.id}).ok);
 assert.equal(m.vote(eng[0].id,{meetingId,targetId:"skip"}).ok,false);
 assert.equal(m.publicRoom(room).meeting.result,null);assert.equal("votes" in m.publicRoom(room).meeting,false);
 for(const p of all.filter(p=>p!==eng[0]))assert.ok(m.vote(p.id,{meetingId,targetId:rogue.id}).ok);
 assert.equal(room.meeting.result.role,"rogue");assert.equal(room.winner,null);assert.equal(rogue.alive,false);
 tick(RESULT_DURATION);assert.equal(room.winner,"engineers");
});
test("wrong ejection reveals engineer, removes old bodies and resumes",()=>{
 const s=setup(),{m,room,rogue,eng,tick}=s;kill(s);m.report(eng[1].id,{bodyId:eng[0].id});const meetingId=room.meeting.id;
 for(const p of [rogue,eng[1],eng[2]])assert.ok(m.vote(p.id,{meetingId,targetId:eng[1].id}).ok);
 assert.equal(room.meeting.result.role,"engineer");assert.equal(eng[0].bodyVisible,false);assert.equal(eng[1].bodyVisible,false);
 tick(RESULT_DURATION);assert.equal(room.winner,null);assert.equal(room.meeting,null);assert.equal(m.report(eng[2].id,{bodyId:eng[0].id}).ok,false);
});
test("tied vote, skip, and timeout without votes cause no ejection",()=>{
 for(const choice of ["tie","skip","none"]){
  const {m,room,all,eng,rogue,tick}=setup();m.callMeeting(eng[0].id);const meetingId=room.meeting.id;
  if(choice!=="none")for(let i=0;i<all.length;i++)m.vote(all[i].id,{meetingId,targetId:choice==="skip"?"skip":i<2?rogue.id:eng[0].id});
  if(room.meeting.stage==="discussion")tick(MEETING_DURATION);assert.equal(room.meeting.result?.ejectedId??null,null);assert.ok(all.every(p=>p.alive));
  if(room.meeting)tick(RESULT_DURATION);assert.equal(room.winner,null);
 }
});
