import {tokenHash, validToken} from "./security.js";
export const COOKIE_NAME="sb_session";

export function readSessionToken(cookieHeader) {
  const matches=(typeof cookieHeader==="string"?cookieHeader:"").split(";")
    .map(s=>s.trim()).filter(s=>s.startsWith(COOKIE_NAME+"="));
  const token=matches.length===1?matches[0].slice(COOKIE_NAME.length+1):"";
  return validToken(token)?token:null;
}

export async function lookupSession(db,cookieHeader) {
  const token=readSessionToken(cookieHeader);
  if(!db||!token)return null;
  const hash=tokenHash(token);
  const result=await db.query(
    "SELECT u.id,u.username,u.email,u.color,u.hat,u.created_at,s.expires_at FROM sb_sessions s JOIN sb_users u ON u.id=s.user_id WHERE s.token_hash=$1 AND s.expires_at>now()",[hash]);
  const row=result.rows[0];
  if(!row||new Date(row.expires_at).getTime()<=Date.now())return null;
  return {hash,user:row};
}
