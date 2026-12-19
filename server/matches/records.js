import {CORE_MISSIONS} from "../multiplayer/gameRules.js";
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function captureFinishedMatch(room,now=Date.now()){
  if(!room||!["engineers","rogue"].includes(room.winner)||!UUID.test(room.matchId??""))return null;
  const participants=[...room.players.values()].map(p=>({
    userId:p.accountId,role:p.role,won:room.winner===(p.role==="rogue"?"rogue":"engineers"),
    missionsCompleted:CORE_MISSIONS.filter(id=>p.completed?.has(id)).length
  }));
  if(participants.length<4||participants.length>8||participants.some(p=>!UUID.test(p.userId??"")||!["engineer","rogue"].includes(p.role))||
    new Set(participants.map(p=>p.userId)).size!==participants.length)return null;
  return {id:room.matchId,startedAt:new Date(room.startsAt).toISOString(),
    finishedAt:new Date(Math.max(now,room.startsAt)).toISOString(),winner:room.winner,
    reason:String(room.winReason??"").slice(0,200),participants};
}

// The archive deliberately omits account IDs, usernames, participant roles,
// chat, email, session details, room codes and credentials.
export function archivePayload(match){
  return {schemaVersion:1,matchId:match.id,startedAt:match.startedAt,
    finishedAt:match.finishedAt,winner:match.winner,playerCount:match.participants.length,
    missionsCompleted:match.participants.reduce((total,p)=>total+p.missionsCompleted,0)};
}

export async function persistMatch(db,match){
  const client=await db.connect();
  try{
    await client.query("BEGIN");
    const result=await client.query(
      "INSERT INTO sb_matches(id,started_at,finished_at,winner,reason,player_count) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(id) DO NOTHING RETURNING id",
      [match.id,match.startedAt,match.finishedAt,match.winner,match.reason,match.participants.length]);
    if(result.rowCount){
      for(const p of match.participants)await client.query(
        "INSERT INTO sb_match_players(match_id,user_id,role,won,missions_completed) VALUES($1,$2,$3,$4,$5)",
        [match.id,p.userId,p.role,p.won,p.missionsCompleted]);
      await client.query("INSERT INTO sb_match_archive_outbox(match_id,payload) VALUES($1,$2::jsonb)",[match.id,JSON.stringify(archivePayload(match))]);
    }
    await client.query("COMMIT");
    return Boolean(result.rowCount);
  }catch(error){
    try{await client.query("ROLLBACK");}catch{}
    throw error;
  }finally{client.release();}
}

export function createMatchRecorder(db,{log=console,intervalMs=2000}={}){
  const pending=new Map();let flushing=false,closed=false;
  async function flush(){
    if(flushing||closed||!db)return;
    flushing=true;
    try{
      for(const [id,match] of pending){
        try{
          const inserted=await persistMatch(db,match);
          pending.delete(id);
          if(inserted)log.info(JSON.stringify({event:"match_completed",matchId:id,winner:match.winner,playerCount:match.participants.length}));
        }catch{
          log.error(JSON.stringify({event:"match_persistence_error",matchId:id}));
          break;
        }
      }
    }finally{flushing=false;}
  }
  const timer=setInterval(flush,intervalMs);timer.unref?.();
  return {
    record(room){
      const match=captureFinishedMatch(room);
      if(!match||!db)return false;
      if(!pending.has(match.id))pending.set(match.id,match);
      void flush();return true;
    },
    flush,close(){closed=true;clearInterval(timer);},
    pendingCount:()=>pending.size
  };
}
