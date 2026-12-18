import {STATION_V71} from "../../client/src/config/stationV71.js";
import {createPreviewChallenge,validatePreviewResponse,BOOT_DURATION,SERVER_COUNT} from "../../client/src/missions/ec2/ec2Logic.js";
import {createChallenge,validateResponse} from "../../client/src/missions/cloud/cloudLogic.js";
export const CORE_MISSIONS=["ec2","network","database","security","storage"];
export const SABOTAGE_TARGETS=["power","network","database"];
export const INTRO_MS=3000, SABOTAGE_COOLDOWN=15000, KILL_COOLDOWN=20000, KILL_RANGE=70;
const CONSOLES={ec2:"ec2-left-console",network:"network-console",database:"database-left-console",security:"security-wall-console",storage:"storage-left-shelf",power:"power-wall-console"};
const fail=message=>({ok:false,message});
export function initializeMatch(room,now){
 room.startsAt=now+INTRO_MS;room.sabotages={power:false,network:false,database:false};room.revisions={network:0,database:0,power:0};
 room.winner=null;room.winReason=null;room.meeting=null;room.meetingSerial=0;room.chatSerial=0;
 for(const p of room.players.values()){
  p.alive=true;p.ventSession=null;p.ventCooldownUntil=0;p.bodyVisible=false;p.emergencyAvailable=true;p.completed=new Set();p.challenge=null;p.sabotageAt=room.startsAt;p.killAt=room.startsAt+5000;
 }
}
function canAct(room,p,now,role){return Boolean(room&&p&&room.phase==="playing"&&!room.winner&&!room.meeting&&now>=room.startsAt&&p.alive&&!p.ventSession&&(!role||p.role===role));}
export function nearMission(p,id){
 const station=STATION_V71.furniture.find(s=>s.id===CONSOLES[id]&&s.enabled);
 if(!p||!station)return false;
 const x=p.x,y=p.y+STATION_V71.player.feetHitbox.offsetY;
 return Math.hypot(x-Math.max(station.x,Math.min(x,station.x+station.w)),y-Math.max(station.y,Math.min(y,station.y+station.h)))<=45;
}
export function progress(room){
 const living=[...room.players.values()].filter(p=>p.role==="engineer"&&p.alive);
 return {done:living.reduce((n,p)=>n+p.completed.size,0),total:living.length*CORE_MISSIONS.length};
}
export function checkWinner(room){
 if(room.winner||room.meeting)return;
 const alive=[...room.players.values()].filter(p=>p.alive),rogues=alive.filter(p=>p.role==="rogue"),engineers=alive.filter(p=>p.role==="engineer");
 if(!rogues.length){room.winner="engineers";room.winReason="The Rogue Agent was removed.";}
 else if(engineers.length===0){room.winner="rogue";room.winReason="Rogue Agents gained control of the station.";}
 else if(engineers.length&&engineers.every(p=>CORE_MISSIONS.every(id=>p.completed.has(id)))&&!Object.values(room.sabotages).some(Boolean)){room.winner="engineers";room.winReason="All remaining Engineers completed their missions.";}
 if(room.winner){for(const p of room.players.values()){p.challenge=null;p.moving=false;}}
}
export function privateState(room,p,now){
 if(!room||!p||room.phase!=="playing")return null;
 return {completed:[...p.completed],alive:p.alive,activeChallengeId:p.challenge?.challenge.challengeId||null,emergencyAvailable:p.emergencyAvailable,
  sabotageCooldown:Math.max(0,p.sabotageAt-now),killCooldown:Math.max(0,p.killAt-now)};
}
export function openMission(room,p,id,now){
 if(!canAct(room,p,now,"engineer"))return fail("Only living Engineers can repair systems.");
 if(!CORE_MISSIONS.includes(id)&&id!=="power")return fail("Unknown mission.");
 if(!nearMission(p,id))return fail("Approach the mission console.");
 if(id==="power"&&!room.sabotages.power)return fail("Power is online.");
 if(p.completed.has(id))return fail("Mission is already complete.");
 if(p.challenge&&p.challenge.expiresAt>now)return fail("Close the current mission first.");
 const challenge=id==="ec2"?createPreviewChallenge():createChallenge(id);
 p.challenge={id,challenge,revision:room.revisions[id]||0,issuedAt:now,expiresAt:now+90000};
 return {ok:true,challenge};
}
export function submitMission(room,p,response,now){
 if(!canAct(room,p,now,"engineer"))return fail("You cannot complete a mission now.");
 const pending=p.challenge;
 if(!pending||pending.expiresAt<now||pending.revision!==(room.revisions[pending.id]||0)){
  p.challenge=null;return fail("Mission expired or was sabotaged. Reopen the console.");
 }
 if(!nearMission(p,pending.id))return fail("Return to the mission console.");
 if(!response||response.challengeId!==pending.challenge.challengeId)return fail("Challenge mismatch.");
 const valid=pending.id==="ec2"?validatePreviewResponse(pending.challenge,response):validateResponse(pending.challenge,response);
 if(!valid)return fail("Incorrect mission response.");
 const minimum=pending.id==="ec2"?BOOT_DURATION*SERVER_COUNT-250:250;
 if(now-pending.issuedAt<minimum)return fail("Mission completed too quickly.");
 p.challenge=null;
 if(pending.id==="power"){room.sabotages.power=false;}
 else{
  p.completed.add(pending.id);
  if(pending.id==="network"||pending.id==="database")room.sabotages[pending.id]=false;
 }
 checkWinner(room);
 return {ok:true};
}
export function cancelMission(room,p,challengeId){
 if(p?.challenge?.challenge.challengeId===challengeId)p.challenge=null;
 return {ok:true};
}
export function sabotage(room,p,target,now){
 if(!canAct(room,p,now,"rogue"))return fail("Only the Rogue Agent can sabotage.");
 if(!SABOTAGE_TARGETS.includes(target))return fail("Invalid sabotage target.");
 if(now<p.sabotageAt)return fail("Sabotage is cooling down.");
 if(Object.values(room.sabotages).some(Boolean))return fail("An active sabotage must be repaired first.");
 room.sabotages[target]=true;room.revisions[target]=(room.revisions[target]||0)+1;
 for(const engineer of room.players.values()){
  if(engineer.role!=="engineer")continue;
  engineer.completed.delete(target);
  if(engineer.challenge?.id===target)engineer.challenge=null;
 }
 p.sabotageAt=now+SABOTAGE_COOLDOWN;return {ok:true};
}
export function eliminate(room,p,targetId,now,validSegment){
 if(!canAct(room,p,now,"rogue"))return fail("Only the Rogue Agent can eliminate.");
 if(now<p.killAt)return fail("Eliminate is cooling down.");
 const target=room.players.get(targetId);
 if(!target||target.role!=="engineer"||!target.alive)return fail("No living Engineer selected.");
 if(Math.hypot(target.x-p.x,target.y-p.y)>KILL_RANGE||!validSegment(p,target))return fail("Move closer to an Engineer.");
 target.alive=false;target.bodyVisible=true;target.moving=false;target.challenge=null;
 p.killAt=now+KILL_COOLDOWN;checkWinner(room);return {ok:true};
}
