import test from "node:test";
import assert from "node:assert/strict";
import { createAccountApi, AccountError } from "../src/ui/accountApi.js";

const user = {id:"abc", username:"Test_Engineer", email:"dummy@example.test", color:"cyan", hat:"none", passwordHash:"not-needed"};
const safe = {id:user.id, username:user.username, color:user.color, hat:user.hat};

function fixture(result = {user}, status=200) {
  const calls = [];
  const api = createAccountApi("http://localhost:3000/", {
    fetchImpl: async (url, options) => {
      calls.push({ url, ...options });
      return new Response(JSON.stringify(result), {status});
    }
  });
  return {api,calls};
}

test("session lookup uses cookies and keeps only needed account fields", async () => {
  const {api,calls} = fixture();
  assert.deepEqual(await api.me(), safe);
  assert.equal(calls[0].url, "http://localhost:3000/api/auth/me");
  assert.equal(calls[0].credentials, "include");
  assert.equal(calls[0].cache, "no-store");
  assert.equal(calls[0].method, "GET");
  assert.equal(calls[0].body, undefined);
});

test("login sends only identifier and password in JSON", async () => {
  const {api,calls} = fixture();
  assert.deepEqual(await api.login({identifier:"engineer",password:"dummy-password",role:"admin"}), safe);
  assert.equal(calls[0].method,"POST");
  assert.equal(calls[0].headers["Content-Type"], "application/json");
  assert.deepEqual(JSON.parse(calls[0].body), {identifier:"engineer",password:"dummy-password"});
  assert.equal(calls[0].credentials,"include");
});

test("registration sends confirmation", async () => {
  const {api,calls}=fixture({user},201);
  const data={username:"Test_Engineer",email:"dummy@example.test",password:"dummy-password",confirmPassword:"dummy-password"};
  assert.deepEqual(await api.register(data),safe);
  assert.ok(calls[0].url.endsWith("/register"));
  assert.deepEqual(JSON.parse(calls[0].body),data);
});

test("profile patch only sends color and hat", async () => {
  const {api,calls}=fixture();
  await api.saveAppearance({color:"cyan",hat:"none",name:"ignored",id:"ignored"});
  assert.equal(calls[0].method,"PATCH");
  assert.deepEqual(JSON.parse(calls[0].body),{color:"cyan",hat:"none"});
});

test("logout posts empty JSON with cookies", async () => {
  const {api,calls}=fixture({ok:true});
  assert.deepEqual(await api.logout(),{ok:true});
  assert.equal(calls[0].method,"POST");
  assert.equal(calls[0].body,"{}");
  assert.equal(calls[0].credentials,"include");
});

test("401 and duplicate account errors propagate",async()=>{
  for(const status of [401,409]){
    const {api}=fixture({error:"Request rejected"},status);
    await assert.rejects(api.me(),e=>e instanceof AccountError&&e.status===status&&e.message==="Request rejected");
  }
});

test("invalid server profile and network failure are handled",async()=>{
  await assert.rejects(fixture({user:{username:"bad"}}).api.me(),/Invalid profile/);
  const api=createAccountApi("",{fetchImpl:async()=>{throw new TypeError("failed")}});
  await assert.rejects(api.me(),/Can't reach/);
});

test("same-origin production requests use relative endpoints", async()=>{
  let url;
  const api=createAccountApi("",{fetchImpl: async u=>{url=u;return new Response(JSON.stringify({user}));}});
  await api.me();
  assert.equal(url,"/api/auth/me");
});
