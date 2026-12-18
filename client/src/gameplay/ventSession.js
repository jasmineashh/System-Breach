// Vent hiding is separate from transport: enter, optionally travel, then exit.
export const VENT_SETTLE_MS=400;
export const VENT_TRAVEL_MS=650;
export const VENT_CONCEAL_MS=5000;
export function enterVentSession(ventId,now){
  return {ventId,enteredAt:now,arrivedAt:now,readyAt:now+VENT_SETTLE_MS,phase:"hidden",destination:null};
}
export function canLeaveVent(session,now){
  return Boolean(session&&session.phase==="hidden"&&now>=session.readyAt);
}
export function startVentTravel(session,destination,now){
  if(!canLeaveVent(session,now)||!destination||destination===session.ventId)return null;
  return {...session,phase:"travelling",destination,readyAt:now+VENT_TRAVEL_MS};
}
export function finishVentTravel(session,now){
  if(!session||session.phase!=="travelling"||now<session.readyAt)return null;
  return {...session,ventId:session.destination,destination:null,phase:"hidden",arrivedAt:now,readyAt:now+VENT_SETTLE_MS};
}

export function isVentExposed(session,now){
  return Boolean(session&&session.phase==="hidden"&&now-session.arrivedAt>=VENT_CONCEAL_MS);
}
export function concealRemaining(session,now){
  if(!session||session.phase!=="hidden")return 0;
  return Math.max(0,VENT_CONCEAL_MS-(now-session.arrivedAt));
}
