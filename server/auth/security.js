import {argon2, randomBytes, timingSafeEqual, createHash} from "node:crypto";
import {promisify} from "node:util";
const derive = promisify(argon2);
const params = {parallelism:1, tagLength:32, memory:19456, passes:2};
const prefix = "argon2id$v1$m19456$t2$p1";
export const colors = ["cyan","red","blue","green","yellow","pink","purple","orange"];
export const hats = ["none","captain","cowboy","crown","party","antenna","flower","beanie","horns"];
export const validPassword = v => typeof v === "string" && Array.from(v).length >= 12 && Buffer.byteLength(v) <= 512;
export function normalizeRegistration(body) {
  const username = typeof body?.username === "string" ? body.username.trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = body?.password;
  if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) return null;
  if (email.length > 254 || !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email)) return null;
  if (!validPassword(password) || password !== body?.confirmPassword) return null;
  return {username, usernameKey:username.toLowerCase(),email,password};
}
export async function hashPassword(password) {
  const nonce = randomBytes(16);
  const hash = await derive("argon2id", {...params, message:Buffer.from(password), nonce});
  return [prefix,nonce.toString("hex"),hash.toString("hex")].join("$");
}
export async function verifyPassword(password, stored) {
  if (typeof password !== "string" || Buffer.byteLength(password) > 512 || typeof stored !== "string") return false;
  const parts = stored.split("$");
  if (parts.length !== 7 || parts.slice(0,5).join("$") !== prefix || !/^[a-f0-9]{32}$/.test(parts[5]) || !/^[a-f0-9]{64}$/.test(parts[6])) return false;
  const output = await derive("argon2id",{...params,message:Buffer.from(password),nonce:Buffer.from(parts[5],"hex")});
  return timingSafeEqual(output, Buffer.from(parts[6],"hex"));
}
export const newToken = () => randomBytes(32).toString("base64url");
export const tokenHash = token => createHash("sha256").update(token).digest("hex");
export const validToken = value => typeof value === "string" && /^[A-Za-z0-9_-]{43}$/.test(value);
export const validAppearance = body => colors.includes(body?.color) && hats.includes(body?.hat);
