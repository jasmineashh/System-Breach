import express from "express";
import {lookupSession} from "../auth/session.js";

export function createMatchRouter(db,{origin}){
  const router=express.Router();
  router.use(async(req,res,next)=>{
    res.setHeader("Cache-Control","no-store");
    res.vary("Origin");
    if(req.headers.origin&&req.headers.origin!==origin)return res.status(403).json({error:"Origin not allowed"});
    if(req.headers.origin===origin){
      res.setHeader("Access-Control-Allow-Origin",origin);
      res.setHeader("Access-Control-Allow-Credentials","true");
    }
    if(!db)return res.status(503).json({error:"Database not configured"});
    const session=await lookupSession(db,req.headers.cookie);
    if(!session)return res.status(401).json({error:"Sign in required"});
    req.accountId=session.user.id;
    next();
  });
  router.get("/history",async(req,res)=>{
    const {rows}=await db.query(`SELECT m.id,m.started_at AS "startedAt",m.finished_at AS "finishedAt",m.winner,m.reason,
      p.role,p.won,p.missions_completed AS "missionsCompleted" FROM sb_match_players p JOIN sb_matches m ON m.id=p.match_id
      WHERE p.user_id=$1 ORDER BY m.finished_at DESC,m.id LIMIT 50`,[req.accountId]);
    res.json({matches:rows});
  });
  router.get("/stats",async(req,res)=>{
    const {rows}=await db.query(`SELECT count(*)::int AS "matchesPlayed",count(*) FILTER(WHERE won)::int AS wins,
      count(*) FILTER(WHERE NOT won)::int AS losses,coalesce(sum(missions_completed),0)::int AS "missionsCompleted"
      FROM sb_match_players WHERE user_id=$1`,[req.accountId]);
    res.json({stats:rows[0]});
  });
  router.get("/leaderboard",async(req,res)=>{
    const {rows}=await db.query(`SELECT u.username,count(*)::int AS "matchesPlayed",count(*) FILTER(WHERE p.won)::int AS wins,
      coalesce(sum(p.missions_completed),0)::int AS "missionsCompleted"
      FROM sb_match_players p JOIN sb_users u ON u.id=p.user_id GROUP BY u.id,u.username
      ORDER BY wins DESC,"missionsCompleted" DESC,"matchesPlayed" ASC,u.username ASC LIMIT 50`);
    res.json({players:rows});
  });
  router.use((err,req,res,next)=>{
    console.error("Match records request failed.");
    if(res.headersSent)return next(err);
    res.status(503).json({error:"Match records unavailable"});
  });
  return router;
}
