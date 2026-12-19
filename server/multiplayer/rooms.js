import { randomInt, randomUUID } from "node:crypto";
import { STATION_V71 } from "../../client/src/config/stationV71.js";
import * as rules from "./gameRules.js";
import * as meetings from "./meetingRules.js";
import * as vents from "./ventRules.js";
export const MIN_PLAYERS=4, MAX_PLAYERS=8;
const COLORS=["cyan","red","blue","green","yellow","pink","purple","orange"];
const HATS=["none","captain","cowboy","crown","party","antenna","flower","beanie","horns"];
const ALPHABET="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const cleanCode=value=>typeof value==="string"?value.trim().toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,6):"";
function fail(message){return {ok:false,message};}
function inside(x,y,p){
 let found=false;for(let i=0,j=p.length-1;i<p.length;j=i++){
 const [a,b]=p[i],[c,d]=p[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)found=!found;
 }return found;
}
export function canMoveTo(x,y){
 if(!Number.isFinite(x)||!Number.isFinite(y))return false;
 const {radius:r,offsetY}=STATION_V71.player.feetHitbox,fy=y+offsetY;
 const samples=[[x,fy],...Array.from({length:12},(_,i)=>[x+r*Math.cos(i*Math.PI/6),fy+r*Math.sin(i*Math.PI/6)])];
 if(!samples.every(([a,b])=>STATION_V71.walkable.some(p=>inside(a,b,p))))return false;
 return !STATION_V71.furniture.some(o=>{
   if(!o.enabled)return false;
   if(o.shape==="ellipse")return ((x-o.x-o.w/2)/(o.w/2+r))**2+((fy-o.y-o.h/2)/(o.h/2+r))**2<1;
   const a=Math.max(o.x,Math.min(x,o.x+o.w)),b=Math.max(o.y,Math.min(fy,o.y+o.h));
   return (x-a)**2+(fy-b)**2<r*r;
 });
}
export function validSegment(from,to){
 const n=Math.max(1,Math.ceil(Math.hypot(to.x-from.x,to.y-from.y)/3));
 for(let i=1;i<=n;i++)if(!canMoveTo(from.x+(to.x-from.x)*i/n,from.y+(to.y-from.y)*i/n))return false;
 return true;
}
function spawnPoints(){
 const points=[];
 // Eight distinct points distributed across the walkable southern side of the meeting hub.
 for(const y of [495,535,465,510,420,365,310,265,230])for(const x of [920,970,1020,1070,1120,870,1170,820,855,1180,1220,795,1250])
   if(inside(x,y+STATION_V71.player.feetHitbox.offsetY,STATION_V71.walkable[6])&&canMoveTo(x,y)&&points.every(p=>Math.hypot(p.x-x,p.y-y)>=45))points.push({x,y});
 if(points.length<MAX_PLAYERS)throw new Error("Not enough collision-safe spawn positions");
 return points.slice(0,MAX_PLAYERS);
}
export class RoomManager{
 constructor({now=Date.now,pick=randomInt}={}){this.rooms=new Map();this.membership=new Map();this.accountMembership=new Map();this.now=now;this.pick=pick;}
 roomOf(id){return this.rooms.get(this.membership.get(id))||null;}
 code(){
  for(let n=0;n<100;n++){
   const code=Array.from({length:6},()=>ALPHABET[this.pick(ALPHABET.length)]).join("");
   if(!this.rooms.has(code))return code;
  }throw new Error("Unable to allocate room code");
 }
 character(room,data={}){
  const name=(typeof data?.name==="string"?data.name.trim().replace(/[\u0000-\u001f\u007f]/g,"").slice(0,20):"")||"Player";
  const used=new Set([...room.players.values()].map(p=>p.character.color));
  const color=COLORS.includes(data?.color)&&!used.has(data.color)?data.color:COLORS.find(c=>!used.has(c));
  if(!color)return null;
  const hat=HATS.includes(data?.hat)?data.hat:"none";
  return {name,color,hat};
 }
 host(id,data,accountId=null){
  if(accountId&&this.accountMembership.has(accountId))return fail("This account already occupies a room slot.");
  if(this.roomOf(id))return fail("Leave your current room first.");
  if(this.rooms.size>=100)return fail("Server room capacity reached.");
  const code=this.code(),room={code,hostId:id,phase:"lobby",players:new Map()};
  this.rooms.set(code,room);
  return this.join(id,code,data,accountId);
 }
 join(id,rawCode,data,accountId=null){
  if(accountId&&this.accountMembership.has(accountId))return fail("This account already occupies a room slot.");
  if(this.roomOf(id))return fail("Leave your current room first.");
  const code=cleanCode(rawCode), room=this.rooms.get(code);
  if(!room)return fail("Room not found.");
  if(room.phase!=="lobby")return fail("Match already started.");
  if(room.players.size>=MAX_PLAYERS)return fail("Room is full.");
  const character=this.character(room,data);
  if(!character)return fail("No colors available.");
  room.players.set(id,{id,accountId,character,ready:false,role:null,x:0,y:0,flipX:false,moving:false,lastMoveAt:0,lastPacketAt:0,moveCredit:14,creditAt:0});
  this.membership.set(id,code);
  if(accountId)this.accountMembership.set(accountId,id);
  return {ok:true,room:this.publicRoom(room)};
 }
 ready(id,ready){
  const room=this.roomOf(id),p=room?.players.get(id);
  if(!room||room.phase!=="lobby"||!p||typeof ready!=="boolean")return fail("Cannot change ready status.");
  p.ready=ready;return {ok:true,room:this.publicRoom(room)};
 }
 start(id){
  const room=this.roomOf(id);
  if(!room||room.hostId!==id)return fail("Only the host can start.");
  if(room.phase!=="lobby")return fail("Match already started.");
  if(room.players.size<MIN_PLAYERS||![...room.players.values()].every(p=>p.ready))return fail("Need at least four players, all ready.");
  const picks=spawnPoints(),rogue=this.pick(room.players.size),now=this.now();
  let i=0;for(const p of room.players.values()){
   p.role=i===rogue?"rogue":"engineer";p.x=picks[i].x;p.y=picks[i].y;p.lastMoveAt=now;p.lastPacketAt=now-100;p.moveCredit=14;p.creditAt=now;i++;
  }
  room.phase="playing";room.matchId=randomUUID();rules.initializeMatch(room,now);return {ok:true,room:this.publicRoom(room)};
 }
 publicRoom(room){
  const state={code:room.code,hostId:room.hostId,phase:room.phase,players:[...room.players.values()].map(p=>({id:p.id,character:{...p.character},ready:p.ready,...vents.publicPosition(p,this.now()),flipX:p.flipX,moving:p.moving,alive:p.alive??true,bodyVisible:p.bodyVisible??false}))};
  if(room.phase==="playing")Object.assign(state,{startsAt:room.startsAt,sabotages:{...room.sabotages},progress:rules.progress(room),winner:room.winner,winReason:room.winReason,meeting:meetings.publicMeeting(room),serverTime:this.now()});
  return state;
 }
 privateStart(id){
  const room=this.roomOf(id),self=room?.players.get(id);
  if(!room||room.phase!=="playing"||!self)return null;
  return {room:this.publicRoom(room),selfId:id,role:self.role};
 }
 move(id,data){
  const room=this.roomOf(id),p=room?.players.get(id);
  if(!p||room.phase!=="playing")return fail("No active match.");
  if(room.winner||room.meeting||p.ventSession||!p.alive||this.now()<room.startsAt)return {ok:false,correction:{x:p.x,y:p.y}};
  const now=this.now();
  if(now-p.lastPacketAt<25)return {ok:false,ignored:true};
  p.lastPacketAt=now;
  const {x,y}=data||{};
  if(p.challenge&&p.challenge.expiresAt<now)p.challenge=null;
  if(p.challenge&&(x!==p.x||y!==p.y))return {ok:false,correction:{x:p.x,y:p.y}};
  const correction=()=>({ok:false,correction:{x:p.x,y:p.y}});
  if(!Number.isFinite(x)||!Number.isFinite(y))return correction();
  const distance=Math.hypot(x-p.x,y-p.y);
  p.moveCredit=Math.min(75,p.moveCredit+STATION_V71.player.speed*Math.max(0,now-p.creditAt)/1000);p.creditAt=now;
  if(distance>p.moveCredit||!validSegment(p,{x,y}))return correction();
  p.moveCredit-=distance;
  p.x=x;p.y=y;p.flipX=data.flipX===true;p.moving=distance>0.1&&data.moving===true;p.lastMoveAt=now;
  return {ok:true};
 }
 privateState(id){const room=this.roomOf(id),p=room?.players.get(id),now=this.now(),state=rules.privateState(room,p,now);return state?{...state,vent:vents.ventInfo(p,now)}:null;}
 missionOpen(id,data){const r=this.roomOf(id);return rules.openMission(r,r?.players.get(id),data?.missionId,this.now());}
 missionSubmit(id,data){const r=this.roomOf(id);return rules.submitMission(r,r?.players.get(id),data,this.now());}
 missionCancel(id,data){const r=this.roomOf(id);return rules.cancelMission(r,r?.players.get(id),data?.challengeId);}
 sabotage(id,data){const r=this.roomOf(id);return rules.sabotage(r,r?.players.get(id),data?.target,this.now());}
 eliminate(id,data){const r=this.roomOf(id);return rules.eliminate(r,r?.players.get(id),data?.targetId,this.now(),validSegment);}
 report(id,data){const r=this.roomOf(id);return meetings.report(r,r?.players.get(id),data?.bodyId,this.now(),validSegment);}
 callMeeting(id){const r=this.roomOf(id);return meetings.callMeeting(r,r?.players.get(id),this.now());}
 chat(id,data){const r=this.roomOf(id);return meetings.chat(r,r?.players.get(id),data,this.now());}
 vote(id,data){const r=this.roomOf(id);return meetings.vote(r,r?.players.get(id),data,this.now());}
 ventEnter(id){const r=this.roomOf(id);return vents.enter(r,r?.players.get(id),this.now(),canMoveTo);}
 ventTravel(id,data){const r=this.roomOf(id);return vents.travel(r,r?.players.get(id),data?.destination,this.now(),canMoveTo);}
 ventExit(id){const r=this.roomOf(id);return vents.exit(r,r?.players.get(id),this.now(),canMoveTo);}
 tick(room){const now=this.now();meetings.tickMeeting(room,now);vents.tickVents(room,now,canMoveTo);}
 leave(id){
  const room=this.roomOf(id);if(!room)return null;
  const code=room.code, departing=room.players.get(id);
  if(departing?.accountId)this.accountMembership.delete(departing.accountId);
  room.players.delete(id);this.membership.delete(id);
  if(room.phase==="playing"&&!room.winner){
   const remaining=[...room.players.keys()];
   for(const other of remaining){this.membership.delete(other);const accountId=room.players.get(other)?.accountId;if(accountId)this.accountMembership.delete(accountId);}
   this.rooms.delete(code);return {code,ended:true,remaining};
  }
  if(!room.players.size){this.rooms.delete(code);return {code,room:null};}
  if(room.hostId===id)room.hostId=room.players.keys().next().value;
  return {code,room:this.publicRoom(room)};
 }
}
