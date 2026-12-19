import express from "express";
import { randomUUID } from "node:crypto";
import { hashPassword, verifyPassword, normalizeRegistration, validPassword, newToken, tokenHash, validAppearance } from "./security.js";

import {COOKIE_NAME as cookieName, readSessionToken, lookupSession} from "./session.js";
const sessionMs = 7*24*60*60*1000;
const safeFields = "id, username, email, color, hat, created_at";
const publicUser = row => ({id:row.id, username:row.username, email:row.email, color:row.color, hat:row.hat, createdAt:row.created_at});
export function createAuthRouter(db, {origin, secure=false, onRevoke=()=>{}}) {
  const router = express.Router();
  const cookieOptions = {httpOnly:true,sameSite:"strict",secure,path:"/"};
  // Single-node defense: bounded rate counters and four concurrent Argon2 operations.
  const limits = new Map();
  let windowStart = Date.now(), total = 0, active=0;
  router.use((req,res,next)=>{
    res.setHeader("Cache-Control","no-store");
    res.vary("Origin");
    if (req.headers.origin && req.headers.origin !== origin) return res.status(403).json({error:"Origin not allowed"});
    if (req.headers.origin === origin) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Access-Control-Allow-Credentials", "true");
    }
    if (req.method==="OPTIONS") {
      res.setHeader("Access-Control-Allow-Methods","GET, POST, PATCH, OPTIONS");
      res.setHeader("Access-Control-Allow-Headers","Content-Type");
      return res.sendStatus(204);
    }
    if (["POST","PATCH"].includes(req.method) && !req.is("application/json")) return res.status(415).json({error:"JSON required"});
    next();
  });
  const expensive = handler => async (req,res,next) => {
    const now = Date.now();
    if (now-windowStart >= 60000) { windowStart=now; limits.clear(); total=0; }
    const ip = req.ip || "unknown";
    const count=limits.get(ip)||0;
    if (count>=15 || total>=100 || active>=4) {
      res.setHeader("Retry-After","60");
      return res.status(429).json({error:"Too many requests. Try again later."});
    }
    limits.set(ip,count+1); total++; active++;
    try { await handler(req,res,next); } finally { active--; }
  };
  async function sessionUser(req) {
    return (await lookupSession(db,req.headers.cookie))?.user||null;
  }
  async function issueSession(req,res,user) {
    const prior=readSessionToken(req.headers.cookie);
    if (prior) {
      const hash=tokenHash(prior);
      await db.query("DELETE FROM sb_sessions WHERE token_hash=$1",[hash]);
      onRevoke(hash);
    }
    await db.query("DELETE FROM sb_sessions WHERE expires_at<=now()");
    const token=newToken();
    await db.query("INSERT INTO sb_sessions(token_hash,user_id,expires_at) VALUES ($1,$2,$3)",[tokenHash(token),user.id,new Date(Date.now()+sessionMs)]);
    res.cookie(cookieName,token,{...cookieOptions,maxAge:sessionMs});
  }
  let dummyHash;
  router.post("/register",expensive(async(req,res)=>{
    const input=normalizeRegistration(req.body);
    if(!input) return res.status(400).json({error:"Use 3–20 letters, numbers or underscores; valid email; matching passwords of at least 12 characters."});
    const hash=await hashPassword(input.password);
    let result;
    try {
      result=await db.query("INSERT INTO sb_users(id,username,username_key,email,password_hash) VALUES($1,$2,$3,$4,$5) RETURNING "+safeFields,[randomUUID(),input.username,input.usernameKey,input.email,hash]);
    } catch(e) {
      if(e.code==="23505") return res.status(409).json({error:"Username or email is unavailable."});
      throw e;
    }
    const user=result.rows[0];
    await issueSession(req,res,user);
    res.status(201).json({user:publicUser(user)});
  }));
  router.post("/login",expensive(async(req,res)=>{
    const identifier=typeof req.body?.identifier==="string"?req.body.identifier.trim().toLowerCase():"";
    const password=req.body?.password;
    if(!identifier || identifier.length>254 || !validPassword(password)) return res.status(401).json({error:"Invalid credentials"});
    const result=await db.query("SELECT "+safeFields+", password_hash FROM sb_users WHERE username_key=$1 OR email=$1",[identifier]);
    const user=result.rows[0];
    if (!user && !dummyHash) dummyHash=await hashPassword(newToken());
    const matches=await verifyPassword(password,user?.password_hash || dummyHash);
    if (!user || !matches) return res.status(401).json({error:"Invalid credentials"});
    await issueSession(req,res,user);
    res.json({user:publicUser(user)});
  }));
  router.get("/me",async(req,res)=>{
    const user=await sessionUser(req);
    if(!user) return res.status(401).json({error:"Sign in required"});
    res.json({user:publicUser(user)});
  });
  router.patch("/profile",async(req,res)=>{
    const user=await sessionUser(req);
    if(!user) return res.status(401).json({error:"Sign in required"});
    if(!validAppearance(req.body)) return res.status(400).json({error:"Invalid color or hat"});
    const result=await db.query("UPDATE sb_users SET color=$1,hat=$2 WHERE id=$3 RETURNING "+safeFields,[req.body.color,req.body.hat,user.id]);
    res.json({user:publicUser(result.rows[0])});
  });
  router.post("/logout",async(req,res)=>{
    const token=readSessionToken(req.headers.cookie);
    if(token) {
      const hash=tokenHash(token);
      await db.query("DELETE FROM sb_sessions WHERE token_hash=$1",[hash]);
      onRevoke(hash);
    }
    res.clearCookie(cookieName,cookieOptions);
    res.json({ok:true});
  });
  router.use((err,req,res,next)=>{
    console.error("Authentication request failed.");
    if(res.headersSent) return next(err);
    res.status(500).json({error:"Authentication service unavailable"});
  });
  return router;
}
