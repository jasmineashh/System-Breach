// Pure aggregation logic, no user identities or gameplay-private state.
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function aggregateArchive(value){
  if(value?.schemaVersion!==1||!UUID.test(value.matchId??"")||
    !["engineers","rogue"].includes(value.winner)||
    !Number.isInteger(value.playerCount)||value.playerCount<4||value.playerCount>8||
    !Number.isInteger(value.missionsCompleted)||value.missionsCompleted<0||value.missionsCompleted>value.playerCount*5||
    !Number.isFinite(Date.parse(value.startedAt))||!Number.isFinite(Date.parse(value.finishedAt))||
    Date.parse(value.finishedAt)<Date.parse(value.startedAt))throw new Error("Invalid match archive");
  return {schemaVersion:1,matchId:value.matchId,gamesCompleted:1,
    engineerWins:Number(value.winner==="engineers"),rogueWins:Number(value.winner==="rogue"),
    playerMatches:value.playerCount,missionsCompleted:value.missionsCompleted};
}
export function createArchiveHandler({read,write,log=console,allowedBucket}){
  return async event=>{
    if(!Array.isArray(event?.Records)||!event.Records.length)throw new Error("Invalid S3 event");
    for(const record of event.Records){
      if(record.eventSource!=="aws:s3"||!record.eventName?.startsWith("ObjectCreated:"))throw new Error("Invalid S3 event record");
      const bucket=record.s3?.bucket?.name;
      if(!bucket||(allowedBucket&&bucket!==allowedBucket))throw new Error("Unexpected archive bucket");
      const key=decodeURIComponent(String(record.s3?.object?.key??"").replace(/\+/g," "));
      if(!/^matches\/[0-9a-f-]{36}\.json$/i.test(key))continue; // never process our own outputs
      const match=aggregateArchive(await read(bucket,key));
      if(key!=="matches/"+match.matchId+".json")throw new Error("Archive key mismatch");
      const inserted=await write(bucket,"analytics/matches/"+match.matchId+".json",match);
      if(inserted)log.info(JSON.stringify({event:"match_aggregated",matchId:match.matchId,
        _aws:{Timestamp:Date.now(),CloudWatchMetrics:[{Namespace:"SystemBreach",Dimensions:[[]],
          Metrics:[{Name:"CompletedMatches",Unit:"Count"},{Name:"EngineerWins",Unit:"Count"},{Name:"RogueWins",Unit:"Count"}]}]},
        CompletedMatches:1,EngineerWins:match.engineerWins,RogueWins:match.rogueWins}));
    }
  };
}
// Each unique object is one additive contribution. Summing the analytics prefix
// yields totals without a shared mutable counter or duplicate event increments.
