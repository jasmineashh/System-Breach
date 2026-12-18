import test from "node:test";
import assert from "node:assert/strict";
import {enterVentSession,canLeaveVent,startVentTravel,finishVentTravel,isVentExposed,concealRemaining} from "../../src/gameplay/ventSession.js";
test("entry stays concealed at original vent",()=>{const s=enterVentSession("ec2",0);assert.equal(s.ventId,"ec2");assert.equal(s.phase,"hidden");assert.equal(s.destination,null);});
test("cannot exit while entering",()=>assert.equal(canLeaveVent(enterVentSession("ec2",0),399),false));
test("can wait indefinitely before exiting",()=>assert.equal(canLeaveVent(enterVentSession("ec2",0),15000),true));
test("travel prevents exit until arrival",()=>{const s=startVentTravel(enterVentSession("ec2",0),"security",500);assert.equal(canLeaveVent(s,1000),false);assert.equal(finishVentTravel(s,1000),null);});
test("arrival preserves concealment in destination",()=>{const s=startVentTravel(enterVentSession("ec2",0),"security",500);const arrived=finishVentTravel(s,1200);assert.equal(arrived.ventId,"security");assert.equal(arrived.phase,"hidden");assert.equal(canLeaveVent(arrived,1600),true);});
test("reject same-vent travel and travel before settle",()=>{const s=enterVentSession("ec2",0);assert.equal(startVentTravel(s,"ec2",500),null);assert.equal(startVentTravel(s,"security",100),null);});

test("helmet remains hidden for exactly five seconds",()=>{const s=enterVentSession("ec2",1000);assert.equal(isVentExposed(s,5999),false);assert.equal(isVentExposed(s,6000),true);assert.equal(concealRemaining(s,6000),0);});
test("travel conceals exposed helmet and resets arrival clock",()=>{const s=enterVentSession("ec2",0);const travelling=startVentTravel(s,"security",6000);assert.equal(isVentExposed(travelling,6500),false);const arrived=finishVentTravel(travelling,6650);assert.equal(isVentExposed(arrived,11649),false);assert.equal(isVentExposed(arrived,11650),true);});
test("exposure does not force exit or block travelling",()=>{const s=enterVentSession("ec2",0);assert.equal(isVentExposed(s,15000),true);assert.equal(canLeaveVent(s,15000),true);assert.ok(startVentTravel(s,"security",15000));});
