// Local practice route selection. This pure function will also support future server-side validation.
export const VENT_RANGE = 45;
export const VENT_COOLDOWN_MS = 2000;
export function nearestVent(vents, x, feetY, range=VENT_RANGE) {
  return vents.filter(v=>v.enabled && Math.hypot(v.x-x,v.y-feetY)<=range)
    .sort((a,b)=>Math.hypot(a.x-x,a.y-feetY)-Math.hypot(b.x-x,b.y-feetY))[0] || null;
}
export function findSafeExit(vent,feetOffset,canMoveTo) {
  const candidates=[[0,0]];
  for(const r of [12,20,28,36,44]) for(let i=0;i<8;i++) {
    const angle=i*Math.PI/4;
    candidates.push([Math.round(Math.cos(angle)*r),Math.round(Math.sin(angle)*r)]);
  }
  for(const [dx,dy] of candidates){
    const x=vent.x+dx, y=vent.y+dy-feetOffset;
    if(canMoveTo(x,y))return {x,y};
  }
  return null;
}
export function getVentRoute({vents,x,y,feetOffset,role,busy,now,cooldownUntil,canMoveTo}){
  if(role!=="rogue")return {ok:false,reason:"role"};
  if(busy)return {ok:false,reason:"busy"};
  if(now<cooldownUntil)return {ok:false,reason:"cooldown"};
  const source=nearestVent(vents,x,y+feetOffset);
  if(!source)return {ok:false,reason:"proximity"};
  const dest=vents.find(v=>v.enabled&&v.id!==source.id&&source.connectsTo.includes(v.id));
  if(!dest)return {ok:false,reason:"destination"};
  const exit=findSafeExit(dest,feetOffset,canMoveTo);
  if(!exit)return {ok:false,reason:"blocked"};
  return {ok:true,source,dest,exit};
}
