import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {testDatabase} from "./helpers/testDatabase.js";
import {captureFinishedMatch,archivePayload,persistMatch} from "../matches/records.js";
import {RoomManager} from "../multiplayer/rooms.js";

const ids=Array.from({length:4},()=>randomUUID());
const at=Date.now();
function fixture(winner="engineers"){
  return {winner,matchId:randomUUID(),startsAt:at,winReason:"Completed",players:new Map(ids.map((id,i)=>[id,{
    accountId:id,role:i===0?"rogue":"engineer",completed:new Set(i===0?[]:["ec2","network","power"])
  }]))};
}

test("capture rejects abandoned games and excludes power from core count",()=>{
  assert.equal(captureFinishedMatch(fixture(null)),null);
  const match=captureFinishedMatch(fixture(),at+1000);
  assert.deepEqual(match.participants.map(x=>x.missionsCompleted),[0,2,2,2]);
  assert.deepEqual(match.participants.map(x=>x.won),[false,true,true,true]);
  const archive=archivePayload(match);
  assert.equal(archive.missionsCompleted,6);
  assert.ok(!JSON.stringify(archive).includes(ids[0]));
  assert.deepEqual(Object.keys(archive).sort(),["schemaVersion","matchId","startedAt","finishedAt","winner","playerCount","missionsCompleted"].sort());
});
test("account cannot occupy two slots, and abandoned rooms release all account IDs",()=>{
  const manager=new RoomManager();
  const created=manager.host("a",{name:"Crew A"},ids[0]);
  assert.equal(manager.host("other",{name:"Spoof"},ids[0]).ok,false);
  for(let i=1;i<4;i++)assert.equal(manager.join("p"+i,created.room.code,{},ids[i]).ok,true);
  for(const id of ["a","p1","p2","p3"])manager.ready(id,true);
  manager.start("a");manager.leave("a");
  assert.equal(manager.accountMembership.size,0);
  assert.equal(manager.host("new",{},ids[2]).ok,true);
});
test("SQL migration, transaction, idempotency and records survive database reopen",{timeout:30000},async()=>{
  const folder=await mkdtemp(join(tmpdir(),"sb-records-"));
  let db;
  try{
    db=await testDatabase(folder);
    for(let i=0;i<4;i++)await db.query("INSERT INTO sb_users(id,username,username_key,email,password_hash) VALUES ($1,$2,$3,$4,$5)",[ids[i],"Crew_"+i,"crew_"+i,"crew"+i+"@example.invalid","test-only"]);
    const match=captureFinishedMatch(fixture(),at+1000);
    assert.equal(await persistMatch(db,match),true);
    assert.equal(await persistMatch(db,match),false);
    assert.equal((await db.query("SELECT * FROM sb_match_players")).rows.length,4);
    assert.equal((await db.query("SELECT * FROM sb_match_archive_outbox")).rows.length,1);
    const broken=captureFinishedMatch(fixture(),at+1000);
    broken.participants[0].userId=randomUUID();
    await assert.rejects(persistMatch(db,broken));
    assert.equal((await db.query("SELECT * FROM sb_matches")).rows.length,1);
    await db.close();db=null;
    db=await testDatabase(folder);
    const records=await db.query("SELECT * FROM sb_matches");
    assert.equal(records.rows.length,1);assert.equal(records.rows[0].winner,"engineers");
    assert.equal((await db.query("SELECT * FROM sb_match_players WHERE won")).rows.length,3);
  }finally{await db?.close();await rm(folder,{recursive:true,force:true});}
});
