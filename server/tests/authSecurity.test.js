import test from "node:test";
import assert from "node:assert/strict";
import {hashPassword,verifyPassword,normalizeRegistration,newToken,tokenHash,validToken,validAppearance} from "../auth/security.js";
test("Argon2id password hashes use random salts and reject wrong passwords",async()=>{
  const a=await hashPassword("ExamplePass-123"),b=await hashPassword("ExamplePass-123");
  assert.notEqual(a,b); assert.ok(a.startsWith("argon2id$"));
  assert.equal(await verifyPassword("ExamplePass-123",a),true);
  assert.equal(await verifyPassword("DifferentPass-123",a),false);
  assert.equal(await verifyPassword("ExamplePass-123","invalid"),false);
});
test("Registration validates and normalizes input",()=>{
  const input={username:"Pilot_1",email:"Crew@Example.com",password:"ExamplePass-123",confirmPassword:"ExamplePass-123"};
  assert.equal(normalizeRegistration(input).usernameKey,"pilot_1");
  assert.equal(normalizeRegistration(input).email,"crew@example.com");
  for(const invalid of [{username:"a"},{email:"invalid"},{confirmPassword:"mismatch"},{password:"123",confirmPassword:"123"}]) assert.equal(normalizeRegistration({...input,...invalid}),null);
});
test("Session tokens are random and stored as SHA256 digests",()=>{
  const token=newToken(); assert.ok(validToken(token)); assert.notEqual(token,newToken());
  assert.match(tokenHash(token),/^[a-f0-9]{64}$/); assert.equal(validToken("invalid"),false);
});
test("Profile appearance accepts only canonical game colors and hats",()=>{
  assert.equal(validAppearance({color:"red",hat:"captain"}),true);
  assert.equal(validAppearance({color:"unknown",hat:"none"}),false);
});
