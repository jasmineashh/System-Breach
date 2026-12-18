import assert from "node:assert/strict";
import {randomBytes} from "node:crypto";
import {spawn} from "node:child_process";
import {createServer} from "node:net";
import {once} from "node:events";
import {setTimeout as delay} from "node:timers/promises";
import {fileURLToPath} from "node:url";
import {openDatabase} from "../auth/database.js";
import {tokenHash} from "../auth/security.js";

const url=new URL(process.env.DATABASE_URL || "postgresql://invalid");
assert.equal(url.hostname,"127.0.0.1","Smoke test only allowed against local database");
assert.equal(url.pathname,"/system_breach");
assert.equal(url.username,"system_breach_app");
const db=await openDatabase(process.env.DATABASE_URL);
const username="P4_"+randomBytes(7).toString("hex");
const email=username.toLowerCase()+"@example.invalid";
const password=randomBytes(20).toString("base64url");
const origin="http://localhost:5173";
let child, base, cookie="";
async function freePort(){
  const s=createServer();
  await new Promise((resolve,reject)=>{s.once("error",reject);s.listen(0,"127.0.0.1",resolve);});
  const p=s.address().port; await new Promise(r=>s.close(r)); return p;
}
async function boot(){
  const port=await freePort();
  base="http://127.0.0.1:"+port;
  child=spawn(process.execPath,["index.js"],{
    cwd:fileURLToPath(new URL("../",import.meta.url)),
    env:{...process.env,NODE_ENV:"development",HOST:"127.0.0.1",PORT:String(port),CLIENT_ORIGIN:origin},
    stdio:"ignore"
  });
  for(let i=0;i<100;i++){
    if(child.exitCode!==null) throw new Error("Temporary auth server exited");
    try{if((await fetch(base+"/api/db/health",{signal:AbortSignal.timeout(500)})).ok)return;}catch{}
    await delay(100);
  }
  throw new Error("Database health endpoint did not become ready");
}
async function stop(){
  if(!child)return;
  const p=child;child=null;
  if(p.exitCode===null && p.signalCode===null){
    const exited=once(p,"exit");
    p.kill();
    await exited;
  }
}
async function req(path,{method="GET",data,authenticated=true,customOrigin=origin}={}){
  const headers={"Origin":customOrigin};
  if(data!==undefined) headers["Content-Type"]="application/json";
  if(authenticated&&cookie) headers.Cookie=cookie;
  const response=await fetch(base+"/api/auth"+path,{method,headers,body:data===undefined?undefined:JSON.stringify(data),signal:AbortSignal.timeout(10000)});
  return {status:response.status,body:await response.json(),setCookie:response.headers.get("set-cookie")};
}
try{
  await boot();
  assert.equal((await req("/me")).status,401);
  assert.equal((await req("/register",{method:"POST",data:{username,email,password,confirmPassword:"wrong"}})).status,400);
  const r=await req("/register",{method:"POST",data:{username,email,password,confirmPassword:password}});
  assert.equal(r.status,201);
  assert.equal(r.body.user.username,username);
  assert.ok(!("password_hash" in r.body.user));
  assert.match(r.setCookie,/HttpOnly/i);
  assert.match(r.setCookie,/SameSite=Strict/i);
  cookie=r.setCookie.split(";")[0];
  const raw=cookie.slice(cookie.indexOf("=")+1);
  const persisted=await db.query("SELECT password_hash FROM sb_users WHERE id=$1",[r.body.user.id]);
  assert.ok(persisted.rows[0].password_hash.startsWith("argon2id$"));
  assert.notEqual(persisted.rows[0].password_hash,password);
  const session=await db.query("SELECT token_hash FROM sb_sessions WHERE user_id=$1",[r.body.user.id]);
  assert.equal(session.rows[0].token_hash,tokenHash(raw));assert.notEqual(session.rows[0].token_hash,raw);
  console.log("PASS registration, password hashing, session digest, cookie protection");
  assert.equal((await req("/register",{method:"POST",data:{username:username.toLowerCase(),email,password,confirmPassword:password}})).status,409);
  assert.equal((await req("/login",{method:"POST",data:{identifier:username,password:"WrongPassword123!"}})).status,401);
  assert.equal((await req("/profile",{method:"PATCH",data:{color:"wrong",hat:"none"}})).status,400);
  assert.equal((await req("/profile",{method:"PATCH",data:{color:"red",hat:"captain"},customOrigin:"https://untrusted.invalid"})).status,403);
  assert.equal((await req("/profile",{method:"PATCH",data:{color:"red",hat:"captain"}})).status,200);
  console.log("PASS duplicate rejection, invalid credentials, input validation, origin protection");
  await stop(); await boot();
  const restored=await req("/me");
  assert.equal(restored.status,200);assert.equal(restored.body.user.color,"red");assert.equal(restored.body.user.hat,"captain");
  console.log("PASS session and appearance persisted across backend restart");
  assert.equal((await req("/logout",{method:"POST",data:{}})).status,200);
  assert.equal((await req("/me")).status,401);
  cookie="";
  const login=await req("/login",{method:"POST",data:{identifier:email,password}});
  assert.equal(login.status,200);assert.equal(login.body.user.hat,"captain");
  console.log("PASS logout revocation and login with persisted account");
  console.log("AUTH DATABASE SMOKE: PASSED");
}finally{
  await stop();
  // The random identifier belongs only to this test run; never delete other accounts.
  await db.query("DELETE FROM sb_users WHERE email=$1 AND username_key=$2",[email,username.toLowerCase()]);
  await db.end();
}
