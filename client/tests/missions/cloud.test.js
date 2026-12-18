import test from "node:test";
import assert from "node:assert/strict";
import { createChallenge, validateResponse, FILES } from "../../src/missions/cloud/cloudLogic.js";
const ids = ["network","database","security","storage"];
const make = id => createChallenge(id,Math.random,"test-"+id);
const respond = (c,a) => ({challengeId:c.challengeId,missionId:c.missionId,answer:a});
const good = c => ({network:()=>c.left.map(id=>[id,id]),database:()=>[...c.sequence],security:()=>c.code,storage:()=>FILES.map(f=>[f.id,f.category])})[c.missionId]();
for(const id of ids){
  test(id+" accepts correct answer",()=>{const c=make(id);assert.equal(validateResponse(c,respond(c,good(c))),true)});
  test(id+" rejects wrong challenge",()=>{const c=make(id);assert.equal(validateResponse(c,{...respond(c,good(c)),challengeId:"bad"}),false)});
  test(id+" rejects missing answer",()=>{const c=make(id);assert.equal(validateResponse(c,respond(c,null)),false)});
}
test("network rejects duplicate cables",()=>{const c=make("network");assert.equal(validateResponse(c,respond(c,Array(4).fill([c.left[0],c.left[0]]))),false)});
test("network rejects mismatched ports",()=>{const c=make("network");const a=good(c);a[0][1]=a[1][1];assert.equal(validateResponse(c,respond(c,a)),false)});
test("database rejects incorrect order",()=>{const c=make("database");const a=good(c);a[0]=(a[0]+1)%4;assert.equal(validateResponse(c,respond(c,a)),false)});
test("security preserves leading zero",()=>{const c=createChallenge("security",()=>0,"zero");assert.equal(c.code,"0000");assert.equal(validateResponse(c,respond(c,"0000")),true);assert.equal(validateResponse(c,respond(c,0)),false)});
test("storage rejects duplicate files",()=>{const c=make("storage");const a=good(c);a[0]=a[1];assert.equal(validateResponse(c,respond(c,a)),false)});
test("storage rejects wrong category",()=>{const c=make("storage");const a=good(c);a[0][1]="Videos";assert.equal(validateResponse(c,respond(c,a)),false)});
test("unknown mission rejected",()=>assert.throws(()=>make("unknown")));

test("power accepts all three distinct breakers",()=>{const c=make("power");assert.equal(validateResponse(c,respond(c,[...c.breakers])),true)});
test("power rejects incomplete repair",()=>{const c=make("power");assert.equal(validateResponse(c,respond(c,c.breakers.slice(0,2))),false)});
test("power rejects duplicate breaker",()=>{const c=make("power");assert.equal(validateResponse(c,respond(c,[c.breakers[0],c.breakers[0],c.breakers[1]])),false)});
test("power rejects wrong challenge",()=>{const c=make("power");assert.equal(validateResponse(c,{...respond(c,c.breakers),challengeId:"bad"}),false)});
