import {RoomManager} from "./rooms.js";
const channel=code=>"system-breach:"+code;
export function attachSocketRooms(io,{onFinished=()=>{}}={}){
 const manager=new RoomManager();
 function recordWinner(room){
  if(!room?.winner||room.finishCaptured)return;
  room.finishCaptured=true;
  try{onFinished(room);}catch{console.error("Could not queue finished match.");}
 }

 const timer=setInterval(()=>{
  for(const room of manager.rooms.values())if(room.phase==="playing"){
   manager.tick(room);recordWinner(room);
   for(const p of room.players.values())if(Date.now()-p.lastMoveAt>300)p.moving=false;
   io.to(channel(room.code)).emit("game:state",manager.publicRoom(room));
   for(const p of room.players.values())io.to(p.id).emit("game:private",manager.privateState(p.id));
  }
 },80);
 timer.unref?.();
 io.on("connection",socket=>{
  const canonical=()=> {
   const a=socket.data.account;
   return {name:a.username,color:a.color,hat:a.hat};
  };
  let lastRoomRequest=0;
  const reply=(ack,result)=>{if(typeof ack==="function")ack(result);};
  const request=(ack,action)=>{
   const now=Date.now();
   if(now-lastRoomRequest<200)return reply(ack,{ok:false,message:"Please wait a moment."});
   lastRoomRequest=now;try{reply(ack,action());}catch(e){console.error("Room request failed");reply(ack,{ok:false,message:"Room request failed."});}
  };
  const emitRoom=r=>{if(r.ok&&r.room)io.to(channel(r.room.code)).emit("room:state",r.room);return r;};
  function joinResult(r){
   if(r.ok){socket.join(channel(r.room.code));emitRoom(r);}
   return r;
  }
  socket.on("room:host",(data,ack)=>request(ack,()=>joinResult(manager.host(socket.id,canonical(),socket.data.account.id))));
  socket.on("room:join",(data,ack)=>request(ack,()=>joinResult(manager.join(socket.id,data?.code,canonical(),socket.data.account.id))));
  socket.on("room:ready",(data,ack)=>request(ack,()=>emitRoom(manager.ready(socket.id,data?.ready))));
  socket.on("room:start",(data,ack)=>request(ack,()=>{
   const r=manager.start(socket.id);
   if(r.ok)for(const p of r.room.players)io.to(p.id).emit("game:started",manager.privateStart(p.id));
   return r;
  }));
  const actions={
    "mission:open":manager.missionOpen,
    "mission:submit":manager.missionSubmit,
    "mission:cancel":manager.missionCancel,
    "game:sabotage":manager.sabotage,
    "game:eliminate":manager.eliminate,
    "meeting:report":manager.report,
    "meeting:call":manager.callMeeting,
    "meeting:chat":manager.chat,
    "meeting:vote":manager.vote,
    "vent:enter":manager.ventEnter,
    "vent:travel":manager.ventTravel,
    "vent:exit":manager.ventExit
  };
  let lastAction=0;
  for(const [event,action] of Object.entries(actions))socket.on(event,(data,ack)=>{
    const now=Date.now();
    if(event!=="mission:cancel"&&now-lastAction<120){reply(ack,{ok:false,message:"Please wait."});return;}
    if(event!=="mission:cancel")lastAction=now;
    try{const result=action.call(manager,socket.id,data);recordWinner(manager.roomOf(socket.id));reply(ack,result);}
    catch(e){console.error("Gameplay action failed");reply(ack,{ok:false,message:"Action failed."});}
  });
  socket.on("game:move",data=>{const result=manager.move(socket.id,data);if(result.correction)socket.emit("game:correction",result.correction);});
  function leave(){
   recordWinner(manager.roomOf(socket.id));
   const result=manager.leave(socket.id);if(!result)return;
   socket.leave(channel(result.code));
   if(result.ended){
    io.to(channel(result.code)).emit("room:ended",{message:"A player left the match. Return to lobby."});
    io.in(channel(result.code)).socketsLeave(channel(result.code));
   }else if(result.room)io.to(channel(result.code)).emit("room:state",result.room);
  }
  socket.on("room:leave",(data,ack)=>{leave();reply(ack,{ok:true});});
  socket.on("disconnect",()=>leave());
 });
 return {manager,close:()=>clearInterval(timer)};
}
