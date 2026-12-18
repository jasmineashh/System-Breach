import {STATION_V71 as C} from "../config/stationV71.js";
import {nearestVent} from "../gameplay/ventLogic.js";
import {createVentPeek} from "./ventVisual.js";
const ventById=id=>C.vents.find(v=>v.enabled&&v.id===id);
export function createOnlineVent({scene,rpc,canEnter,canControl,isAlive,message}){
 let info={session:null,cooldownMs:0},pending=false,closed=false,panel=null,hidden=false,lastPosition=null,previous=[];
 const peek=createVentPeek(scene,"astronaut",scene.playerHat?"player-hat":null);
 const keyboard=scene.input.keyboard;
 const nearby=()=>nearestVent(C.vents,scene.playerX,scene.playerY+C.player.feetHitbox.offsetY);
 function reset(){keyboard.resetKeys();for(const k of Object.values(scene.cursors||{}))k?.reset?.();for(const k of Object.values(scene.keys||{}))k?.reset?.();}
 function sync(next){
  if(closed||!next)return;
  const was=Boolean(info.session),now=Boolean(next.session);info=next;
  if(now||was){
   if(Number.isFinite(next.x)&&Number.isFinite(next.y)){
    const key=next.x+","+next.y;scene.playerX=next.x;scene.playerY=next.y;
    if(lastPosition!==key){scene.player.setPosition(next.x,next.y);scene.cameras.main.centerOn(next.x,next.y);lastPosition=key;}
   }
  }
  if(now&&!hidden){
   const objects=[scene.player,scene.playerShadow,scene.playerName,scene.playerHat].filter(Boolean);
   previous=objects.map(o=>[o,o.visible]);objects.forEach(o=>o.setVisible(false));hidden=true;
   reset();scene.player.anims?.stop?.();scene.player.setTexture("astronaut");scene.player.setDisplaySize(C.player.width,C.player.height);scene.wasMoving=false;
  }else if(!now&&hidden){
   hidden=false;lastPosition=null;reset();
   if(isAlive())for(const [o,v] of previous)o.setVisible(v);
   previous=[];
  }
  update();
 }
 async function request(event,data){
  if(closed||pending)return;
  pending=true;reset();update();
  const r=await rpc(event,data);if(closed)return;
  pending=false;if(r?.ok&&r.vent)sync(r.vent);else message(r?.message||"Vent action failed.");update();
 }
 function enter(){if(canEnter()&&!info.session&&!pending&&nearby()&&info.cooldownMs<=0)request("vent:enter",{});}
 function travel(){const s=info.session;const id=s?.links?.[0];if(canControl()&&s?.ready&&id&&!pending)request("vent:travel",{destination:id});}
 function exit(){if(canControl()&&info.session?.ready&&!pending)request("vent:exit",{});}
 function update(){
  if(closed)return;
  const s=info.session,control=canControl();
  peek.show(s?.exposed&&control?s.ventId:null);
  if(!s||!control){panel?.remove();panel=null;return;}
  if(!panel){
   panel=document.createElement("section");panel.className="vent-control-panel";panel.setAttribute("aria-label","Vent controls");
   panel.innerHTML='<div class="vent-control-info"><strong class="vent-location"></strong><div class="vent-control-top"><span class="vent-indicator"></span><span class="vent-elapsed"></span></div></div><div class="vent-controls"><button type="button" class="vent-travel"></button><button type="button" class="vent-exit">V · Exit</button></div>';
   document.body.append(panel);panel.querySelector(".vent-travel").onclick=travel;panel.querySelector(".vent-exit").onclick=exit;
  }
  const dest=ventById(s.links?.[0]),moving=s.phase==="travelling";
  panel.querySelector(".vent-location").textContent=moving?"Traversing service tunnel":(ventById(s.ventId)?.roomId||"").toUpperCase()+" VENT";
  const indicator=panel.querySelector(".vent-indicator");indicator.textContent=moving?"● IN TRANSIT":s.exposed?"● EXPOSED":"● CONCEALED";indicator.classList.toggle("vent-exposed",s.exposed);
  panel.querySelector(".vent-elapsed").textContent=moving?"Moving…":s.exposed?"Helmet visible":Math.ceil(s.remainingMs/1000)+" s until exposed";
  const b=panel.querySelector(".vent-travel");b.textContent=dest?"T · Travel to "+dest.roomId.toUpperCase():"No linked vent";b.disabled=!s.ready||!dest||pending;panel.querySelector(".vent-exit").disabled=!s.ready||pending;
 }
 function key(e){
  if(e.repeat||!canControl()||e.target?.matches?.("input,textarea,[contenteditable='true']"))return;
  const k=e.key.toLowerCase();if(k!=="v"&&k!=="t")return;
  if(info.session){e.preventDefault();e.stopImmediatePropagation();if(k==="t")travel();else exit();}
  else if(k==="v"&&canEnter()){e.preventDefault();e.stopImmediatePropagation();enter();}
 }
 document.addEventListener("keydown",key,true);
 return {sync,update,enter,nearby,canEnterVent:()=>Boolean(nearby()&&info.cooldownMs<=0),busy:()=>Boolean(info.session||pending),destroy(){closed=true;panel?.remove();peek.destroy();document.removeEventListener("keydown",key,true);}};
}
