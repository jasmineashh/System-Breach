import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {createS3Archive,startArchiveWorker} from "../cloud/archive.js";
import {aggregateArchive,createArchiveHandler} from "../../aws/lambda/aggregate.mjs";
const payload={schemaVersion:1,matchId:randomUUID(),startedAt:"2026-12-20T00:00:00Z",finishedAt:"2026-12-20T00:10:00Z",winner:"engineers",playerCount:4,missionsCompleted:12};
const quiet={info(){},error(){}};

test("S3 archive is private, deterministic and retry-safe",async()=>{
 const inputs=[];
 const upload=createS3Archive({bucket:"example-private-bucket",client:{send:async cmd=>{inputs.push(cmd.input);if(inputs.length===2)throw {name:"PreconditionFailed"};}}});
 await upload(payload);await upload(payload);
 assert.equal(inputs[0].Key,"matches/"+payload.matchId+".json");
 assert.equal(inputs[0].IfNoneMatch,"*");assert.equal(inputs[0].ServerSideEncryption,"AES256");
 assert.ok(!("ACL" in inputs[0]));assert.deepEqual(inputs[0],inputs[1]);
});
test("archive worker retries failed delivery and marks successful delivery",async()=>{
 const statements=[];let fail=true;
 const db={query:async(sql,params)=>{statements.push({sql,params});return {rows:[{match_id:payload.matchId,payload,attempts:0}]};}};
 const worker=startArchiveWorker(db,async()=>{if(fail)throw Error("remote failure")},{intervalMs:60000,log:quiet});
 try{
  await worker.poll();assert.ok(statements.some(s=>s.sql.includes("attempts=attempts+1")));
  fail=false;await worker.poll();assert.ok(statements.some(s=>s.sql.includes("SET sent_at=now()")));
 }finally{worker.close();}
});
test("Lambda validates records and handles duplicate archive deliveries",async()=>{
 const objects=new Map(),metrics=[];
 const handler=createArchiveHandler({allowedBucket:"private",read:async()=>payload,write:async(b,k,v)=>{
  if(objects.has(k))return false;objects.set(k,v);return true;
 },log:{info:x=>metrics.push(JSON.parse(x))}});
 const event={Records:[{eventSource:"aws:s3",eventName:"ObjectCreated:Put",s3:{bucket:{name:"private"},object:{key:"matches/"+payload.matchId+".json"}}}]};
 await handler(event);await handler(event);
 assert.equal(objects.size,1);assert.equal(metrics.length,1);
 const result=[...objects.values()][0];assert.equal(result.gamesCompleted,1);assert.equal(result.engineerWins,1);
 assert.throws(()=>aggregateArchive({...payload,playerCount:99}),/Invalid/);
 assert.throws(()=>aggregateArchive({...payload,winner:"fake"}),/Invalid/);
 await assert.rejects(handler({Records:[]}),/Invalid/);
 await assert.rejects(handler({Records:[{...event.Records[0],s3:{bucket:{name:"wrong"},object:{key:"matches/"+payload.matchId+".json"}}}]}),/Unexpected/);
});
