import { STATION_V71 } from "../../client/src/config/stationV71.js";
import {checkWinner} from "./gameRules.js";
export const REPORT_RANGE=90, MEETING_DURATION=60000, RESULT_DURATION=5000;
const fail=message=>({ok:false,message});
const living=room=>[...room.players.values()].filter(p=>p.alive);
const table=STATION_V71.furniture.find(f=>f.id==="meeting-table-and-chairs");
export function nearMeetingTable(p){
 if(!p||!table)return false;
 const x=p.x-table.x-table.w/2,y=p.y+STATION_V71.player.feetHitbox.offsetY-table.y-table.h/2;
 return (x/(table.w/2+90))**2+(y/(table.h/2+90))**2<=1;
}
function active(room,p,now){return room?.phase==="playing"&&!room.winner&&!room.meeting&&p?.alive&&!p.ventSession&&now>=room.startsAt;}
function begin(room,p,now,body){
 for(const member of room.players.values()){member.challenge=null;member.moving=false;if(member.ventSession){member.ventSession=null;member.ventCooldownUntil=now+2000;}}
 room.meeting={id:++room.meetingSerial,stage:"discussion",caller:p.id,bodyId:body?.id??null,endsAt:now+MEETING_DURATION,votes:new Map(),messages:[],lastMessages:new Map(),result:null};
 return {ok:true};
}
export function report(room,p,bodyId,now,validSegment){
 if(!active(room,p,now))return fail("Reporting unavailable.");
 const body=room.players.get(bodyId);
 if(!body||body.alive||!body.bodyVisible)return fail("No reportable body.");
 if(Math.hypot(p.x-body.x,p.y-body.y)>REPORT_RANGE||!validSegment(p,body))return fail("Approach the body.");
 return begin(room,p,now,body);
}
export function callMeeting(room,p,now){
 if(!active(room,p,now))return fail("Meeting unavailable.");
 if(!p.emergencyAvailable)return fail("Emergency call already used.");
 if(!nearMeetingTable(p))return fail("Approach the Meeting Hub table.");
 p.emergencyAvailable=false;return begin(room,p,now,null);
}
function discussion(room,p,data,now){
 return room?.meeting?.stage==="discussion"&&p?.alive&&data?.meetingId===room.meeting.id&&now<room.meeting.endsAt;
}
export function chat(room,p,data,now){
 if(!discussion(room,p,data,now))return fail("Chat unavailable.");
 const m=room.meeting;
 const line=typeof data.text==="string"?data.text.trim().replace(/[\u0000-\u001f\u007f]/g," ").slice(0,200):"";
 if(!line)return fail("Enter a message.");
 if(now-(m.lastMessages.get(p.id)??-Infinity)<700)return fail("Please wait before sending.");
 m.lastMessages.set(p.id,now);
 m.messages.push({senderId:p.id,name:p.character.name,text:line,seq:++room.chatSerial});
 if(m.messages.length>60)m.messages.shift();
 return {ok:true};
}
export function vote(room,p,data,now){
 if(!discussion(room,p,data,now))return fail("Voting unavailable.");
 const m=room.meeting,target=data.targetId;
 if(m.votes.has(p.id))return fail("You already voted.");
 if(target!=="skip"&&!room.players.get(target)?.alive)return fail("Choose a living player or skip.");
 m.votes.set(p.id,target);
 if(m.votes.size===living(room).length)resolve(room,now);
 return {ok:true};
}
function resolve(room,now){
 const m=room.meeting;if(!m||m.stage!=="discussion")return;
 const tally=new Map();
 for(const target of m.votes.values())tally.set(target,(tally.get(target)||0)+1);
 const ranked=[...tally.entries()].sort((a,b)=>b[1]-a[1]);
 // Uncast votes abstain; skip and ties never eject anyone.
 const winner=ranked.length&&ranked[0][0]!=="skip"&&(ranked.length===1||ranked[0][1]>ranked[1][1])?room.players.get(ranked[0][0]):null;
 if(winner){winner.alive=false;winner.bodyVisible=false;winner.moving=false;winner.challenge=null;}
 for(const p of room.players.values())if(!p.alive)p.bodyVisible=false;
 m.stage="result";m.endsAt=now+RESULT_DURATION;
 m.result={ejectedId:winner?.id??null,role:winner?.role??null,tally:Object.fromEntries(tally)};
}
export function tickMeeting(room,now){
 const m=room.meeting;if(!m||now<m.endsAt)return;
 if(m.stage==="discussion"){resolve(room,now);return;}
 room.meeting=null;
 for(const p of room.players.values()){p.killAt=Math.max(p.killAt,now+5000);p.moveCredit=14;p.creditAt=now;}
 checkWinner(room);
}
export function publicMeeting(room){
 const m=room.meeting;if(!m)return null;
 return {id:m.id,stage:m.stage,caller:m.caller,bodyId:m.bodyId,endsAt:m.endsAt,votedIds:[...m.votes.keys()],messages:m.messages,result:m.result};
}
