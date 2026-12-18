import test from "node:test";
import assert from "node:assert/strict";
import {STATION_V71 as C} from "../../src/config/stationV71.js";
import {getVentRoute,findSafeExit,nearestVent} from "../../src/gameplay/ventLogic.js";
const feet=C.player.feetHitbox.offsetY,r=C.player.feetHitbox.radius;
function inside(x,y,p){let result=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const[a,b]=p[i],[c,d]=p[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)result=!result;}return result;}
function collision(x,y){
 const fy=y+feet;
 const samples=[[x,fy],...Array.from({length:12},(_,i)=>[x+r*Math.cos(i*Math.PI/6),fy+r*Math.sin(i*Math.PI/6)])];
 return samples.every(([a,b])=>C.walkable.some(p=>inside(a,b,p)))&&!C.furniture.some(o=>{
  if(!o.enabled)return false;
  if(o.shape==="ellipse")return ((x-o.x-o.w/2)/(o.w/2+r))**2+((fy-o.y-o.h/2)/(o.h/2+r))**2<1;
  const a=Math.max(o.x,Math.min(x,o.x+o.w)),b=Math.max(o.y,Math.min(fy,o.y+o.h));
  return (x-a)**2+(fy-b)**2<r*r;
 });
}
const from=v=>({vents:C.vents,x:v.x,y:v.y-feet,feetOffset:feet,role:"rogue",busy:false,now:5000,cooldownUntil:0,canMoveTo:collision});
for(const v of C.vents)test(v.id+" has collision-safe linked exit",()=>{const result=getVentRoute(from(v));assert.equal(result.ok,true);assert.equal(result.dest.id,v.connectsTo[0]);assert.equal(collision(result.exit.x,result.exit.y),true);});
test("engineer denied",()=>assert.equal(getVentRoute({...from(C.vents[0]),role:"engineer"}).reason,"role"));
test("busy denied",()=>assert.equal(getVentRoute({...from(C.vents[0]),busy:true}).reason,"busy"));
test("cooldown denied",()=>assert.equal(getVentRoute({...from(C.vents[0]),cooldownUntil:6000}).reason,"cooldown"));
test("distant player denied",()=>assert.equal(getVentRoute({...from(C.vents[0]),x:1015,y:515}).reason,"proximity"));
test("blocked exits rejected",()=>assert.equal(getVentRoute({...from(C.vents[0]),canMoveTo:()=>false}).reason,"blocked"));
test("disabled destination rejected",()=>{const v=C.vents[0];const vents=C.vents.map(x=>x.id===v.connectsTo[0]?{...x,enabled:false}:x);assert.equal(getVentRoute({...from(v),vents}).reason,"destination")});
test("disabled source not selected",()=>assert.equal(nearestVent([{...C.vents[0],enabled:false}],C.vents[0].x,C.vents[0].y),null));
