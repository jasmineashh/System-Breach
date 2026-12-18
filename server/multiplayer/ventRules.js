import {STATION_V71 as C} from "../../client/src/config/stationV71.js";
import {nearestVent,findSafeExit,VENT_COOLDOWN_MS} from "../../client/src/gameplay/ventLogic.js";
import {enterVentSession,canLeaveVent,startVentTravel,finishVentTravel,isVentExposed,concealRemaining} from "../../client/src/gameplay/ventSession.js";
const fail=message=>({ok:false,message});
const get=id=>C.vents.find(v=>v.enabled&&v.id===id);
const safe=(v,canMoveTo)=>v&&findSafeExit(v,C.player.feetHitbox.offsetY,canMoveTo);
const active=(r,p,now)=>r?.phase==="playing"&&!r.winner&&!r.meeting&&p?.alive&&p.role==="rogue"&&!p.challenge&&now>=r.startsAt;
function place(p,pos,now){p.x=pos.x;p.y=pos.y;p.moving=false;p.moveCredit=14;p.creditAt=now;p.lastMoveAt=now;}
export function ventInfo(p,now){
 const s=p.ventSession;
 return {session:s?{ventId:s.ventId,phase:s.phase,destination:s.destination,exposed:isVentExposed(s,now),ready:canLeaveVent(s,now),remainingMs:concealRemaining(s,now),links:(get(s.ventId)?.connectsTo||[]).filter(id=>get(id))}:null,x:p.x,y:p.y,cooldownMs:Math.max(0,(p.ventCooldownUntil||0)-now)};
}
const ok=(p,now)=>({ok:true,vent:ventInfo(p,now)});
export function enter(room,p,now,canMoveTo){
 if(!active(room,p,now)||p.ventSession)return fail("Vent entry unavailable.");
 if(now<(p.ventCooldownUntil||0))return fail("Vent cooling down.");
 const v=nearestVent(C.vents,p.x,p.y+C.player.feetHitbox.offsetY);
 if(!v)return fail("Approach a vent.");
 const pos=safe(v,canMoveTo);if(!pos)return fail("Vent blocked.");
 p.ventSession=enterVentSession(v.id,now);place(p,pos,now);return ok(p,now);
}
export function travel(room,p,destination,now,canMoveTo){
 if(!active(room,p,now)||!canLeaveVent(p.ventSession,now))return fail("Travel unavailable.");
 const v=get(p.ventSession.ventId),d=get(destination);
 if(!d||!v?.connectsTo.includes(d.id)||!safe(d,canMoveTo))return fail("Invalid or blocked destination.");
 const next=startVentTravel(p.ventSession,d.id,now);if(!next)return fail("Travel unavailable.");
 p.ventSession=next;return ok(p,now);
}
export function exit(room,p,now,canMoveTo){
 if(!active(room,p,now)||!canLeaveVent(p.ventSession,now))return fail("Exit unavailable.");
 const pos=safe(get(p.ventSession.ventId),canMoveTo);if(!pos)return fail("Exit blocked.");
 place(p,pos,now);p.ventSession=null;p.ventCooldownUntil=now+VENT_COOLDOWN_MS;return ok(p,now);
}
export function tickVents(room,now,canMoveTo){
 for(const p of room.players.values()){
  const s=p.ventSession;if(!s)continue;
  if(room.meeting||room.winner||!p.alive){p.ventSession=null;p.ventCooldownUntil=now+VENT_COOLDOWN_MS;continue;}
  const next=finishVentTravel(s,now);if(!next)continue;
  const pos=safe(get(next.ventId),canMoveTo);
  if(pos){p.ventSession=next;place(p,pos,now);}
  else p.ventSession={...s,phase:"hidden",destination:null,readyAt:now};
 }
}
export function publicPosition(p,now){
 if(!p.ventSession)return {x:p.x,y:p.y};
 // Never broadcast concealed location or destination. Exposed helmet is intentionally observable.
 return {x:null,y:null,...(isVentExposed(p.ventSession,now)?{exposedVentId:p.ventSession.ventId}:{})};
}
