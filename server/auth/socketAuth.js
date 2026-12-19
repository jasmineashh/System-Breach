import {lookupSession} from "./session.js";

// No guest bypass. Browser websocket handshakes must include the allowed Origin.
export function installSocketAuth(io,db,{origin}) {
  const sessions=new Map();
  const reject=(socket,message="Sign in required")=>{
    socket.emit("auth:expired",{message});
    socket.disconnect(true);
  };
  const lookup=async socket=>{
    if(socket.handshake.headers.origin!==origin)return null;
    return lookupSession(db,socket.handshake.headers.cookie);
  };
  function revoke(hash){
    for(const socket of sessions.get(hash)||[])reject(socket);
  }
  io.use(async(socket,next)=>{
    try{
      const session=await lookup(socket);
      if(!session)return next(new Error("Sign in required"));
      socket.data.sessionHash=session.hash;
      const {id,username,color,hat,expires_at}=session.user;
      socket.data.account={id,username,color,hat,expiresAt:new Date(expires_at).getTime()};
      next();
    }catch{next(new Error("Authentication unavailable"));}
  });
  io.on("connection",socket=>{
    const hash=socket.data.sessionHash;
    if(!sessions.has(hash))sessions.set(hash,new Set());
    sessions.get(hash).add(socket);
    let checking=false,lastMove=0;
    async function verify(){
      const session=await lookup(socket);
      if(!session||session.hash!==hash||session.user.id!==socket.data.account.id)return false;
      const {id,username,color,hat,expires_at}=session.user;
      socket.data.account={id,username,color,hat,expiresAt:new Date(expires_at).getTime()};
      return true;
    }
    function deny(packet,message){
      const ack=packet.at(-1);
      if(typeof ack==="function")ack({ok:false,message});
    }
    // One in-flight lookup per socket prevents packet floods from queuing DB work.
    // Every admitted gameplay packet is checked against the current database session.
    socket.use(async(packet,next)=>{
      // Leaving only releases the caller's own slot; never block cleanup.
      if(packet[0]==="room:leave"){next();return;}
      const now=Date.now();
      if(now>=socket.data.account.expiresAt){deny(packet,"Sign in required");reject(socket);return;}
      if(packet[0]==="game:move"&&now-lastMove<25)return;
      if(checking){deny(packet,"Please wait a moment.");return;}
      if(packet[0]==="game:move")lastMove=now;
      checking=true;
      try{
        if(!await verify()){deny(packet,"Sign in required");reject(socket);return;}
        if(socket.connected)next();
      }catch{deny(packet,"Authentication unavailable");reject(socket,"Authentication unavailable");}
      finally{checking=false;}
    });
    // Idle expired/revoked sessions are also removed.
    const timer=setInterval(async()=>{
      if(checking)return;
      if(Date.now()>=socket.data.account.expiresAt){reject(socket);return;}
      checking=true;
      try{if(!await verify())reject(socket);}
      catch{reject(socket,"Authentication unavailable");}
      finally{checking=false;}
    },3000);
    timer.unref?.();
    socket.on("disconnect",()=>{
      clearInterval(timer);
      const set=sessions.get(hash);set?.delete(socket);
      if(!set?.size)sessions.delete(hash);
    });
  });
  return {revoke};
}
