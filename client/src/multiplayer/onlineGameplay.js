import "./multiplayer.css";
import {createOnlineVent} from "./onlineVent.js";
import {createMeetingUI,atMeetingTable} from "./meetingUI.js";
import {createDamagedSuit} from "./damagedSuit.js";
import {STATION_V71 as C} from "../config/stationV71.js";
import {getCharacterImage,hatPath} from "../ui/customize.js";
import {createMission as createEC2Mission} from "../missions/ec2/ec2.js";
import {createCloudMission} from "../missions/cloud/cloudMissions.js";

const STATIONS=[
 ["ec2","EC2 Server Room","ec2-left-console"],["network","Network Center","network-console"],
 ["database","Database Room","database-left-console"],["security","Security Room","security-wall-console"],
 ["storage","Storage Room","storage-left-shelf"],["power","Power Station","power-wall-console"]
];
export function attachOnlineGameplay(scene,match){
 const {socket,selfId,role}=match;
 const keyboard=scene.input.keyboard,hudElement=document.getElementById("game-hud"),app=document.getElementById("app");
 const stations=STATIONS.map(([id,room,furniture])=>({id,room,rect:C.furniture.find(f=>f.enabled&&f.id===furniture)})).filter(s=>s.rect);
 let state=match.room,privateState={completed:[],alive:true,sabotageCooldown:0,killCooldown:5000},closed=false;
 let host=null,mission=null,observer=null,challengeId=null,opening=false,submitting=false,submitted=false,seenActive=false,available=null,actionPending=false;
 let reveal=null,revealTimer=null,result=null,toast=null,toastTimer=null,wasAlive=true,previousKeyboard=true,previousApp=false,previousHud=false;
 const graphics=scene.add.graphics().setDepth(3);
 const self=()=>state.players.find(p=>p.id===selfId);
 const alive=()=>self()?.alive!==false&&privateState.alive!==false;
 let vent=null;
 const busy=()=>Boolean(reveal||opening||host||result||state.meeting||vent?.busy());
 const allowed=()=>!closed&&!busy()&&alive()&&!state.winner&&state.phase==="playing";
 function resetKeys(){keyboard.resetKeys();for(const key of Object.values(scene.cursors||{}))key?.reset?.();for(const key of Object.values(scene.keys||{}))key?.reset?.();}
 function message(text){
  if(closed)return;
  toast?.remove();clearTimeout(toastTimer);
  toast=document.createElement("div");toast.className="mp-game-toast";toast.setAttribute("role","status");toast.textContent=text;document.body.append(toast);
  toastTimer=setTimeout(()=>{toast?.remove();toast=null;},3200);
 }
 async function rpc(event,data){
  try {if(!socket.connected)return {ok:false,message:"Disconnected."};return await socket.timeout(5000).emitWithAck(event,data);}
  catch{return {ok:false,message:"Server request timed out."};}
 }
 vent=role==="rogue"?createOnlineVent({scene,rpc,canEnter:()=>allowed()&&keyboard.enabled&&!scene.hud.isMapOpen(),canControl:()=>!closed&&alive()&&!state.meeting&&!state.winner&&!reveal&&!host&&!opening&&!result,isAlive:alive,message}):null;
 const meetingUI=createMeetingUI({selfId,rpc});
 const ownDamage=createDamagedSuit(scene,self().character.color);
 const strip=document.createElement("div");strip.className="mp-field-actions";
 const makeAction=(label,fn)=>{const b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=()=>{b.blur();fn();};strip.append(b);return b;};
 const killButton=role==="rogue"?makeAction("Q · Eliminate",eliminate):null;
 const reportButton=makeAction("R · Report body",reportBody);
 const meetingButton=makeAction("E · Emergency meeting",callMeeting);
 const ventButton=vent?makeAction("V · Enter vent",()=>vent.enter()):null;
 document.body.append(strip);
 function nearestBody(){
  return state.players.filter(p=>!p.alive&&p.bodyVisible).map(p=>({p,d:Math.hypot(p.x-scene.playerX,p.y-scene.playerY)})).filter(v=>v.d<=90).sort((a,b)=>a.d-b.d)[0]?.p||null;
 }
 async function reportBody(){
  if(!allowed()||actionPending)return;
  const p=nearestBody();if(!p){message("Approach a reportable body.");return;}
  actionPending=true;const r=await rpc("meeting:report",{bodyId:p.id});actionPending=false;if(!r.ok)message(r.message||"Report failed.");
 }
 function meetingNearby(){return atMeetingTable(scene.playerX,scene.playerY);}
 async function callMeeting(){
  if(!allowed()||actionPending||!meetingNearby())return;
  actionPending=true;const r=await rpc("meeting:call",{});actionPending=false;if(!r.ok)message(r.message||"Meeting unavailable.");
 }
 function eligible(){
  if(role!=="engineer"||!allowed()||!keyboard.enabled||scene.hud.isMapOpen())return null;
  const x=scene.playerX,y=scene.playerY+C.player.feetHitbox.offsetY,room=scene.hud.detectRoom();
  return stations.find(s=>{
   if(s.room!==room||privateState.completed.includes(s.id)||(s.id==="power"&&!state.sabotages?.power))return false;
   const r=s.rect;return Math.hypot(x-Math.max(r.x,Math.min(x,r.x+r.w)),y-Math.max(r.y,Math.min(y,r.y+r.h)))<=45;
  })||null;
 }
 function refresh(){
  if(closed)return;
  vent?.update();
  const active=allowed()&&keyboard.enabled&&!scene.hud.isMapOpen();
  if(ventButton)ventButton.disabled=!active||!vent.canEnterVent();
  strip.hidden=!active;reportButton.disabled=!active||!nearestBody();
  meetingButton.disabled=!active||!meetingNearby()||privateState.emergencyAvailable===false;
  if(killButton){const cd=Math.ceil((privateState.killCooldown||0)/1000);killButton.disabled=!active||cd>0||!nearestTarget();killButton.textContent=cd>0?"Q · Eliminate ("+cd+"s)":"Q · Eliminate";}
  ownDamage.setPosition(scene.playerX,scene.playerY).setVisible(!alive()&&Boolean(self()?.bodyVisible));
  const next=eligible();
  if(next!==available){available=next;scene.hud.setInteraction(next?open:null);}
  graphics.clear();
  if(role==="engineer"&&alive()&&!state.winner)for(const s of stations){
   if(privateState.completed.includes(s.id)||(s.id==="power"&&!state.sabotages?.power))continue;
   const {x,y,w,h}=s.rect;const active=s===available;
   graphics.fillStyle(active?0xb9d4ea:0x9db4c8,active ? .28 : .15);graphics.lineStyle(active?3:2,active?0xeaf6ff:0xd9e7f5,.85);
   graphics.fillRoundedRect(x-6,y-6,w+12,h+12,10);graphics.strokeRoundedRect(x-6,y-6,w+12,h+12,10);
  }
 }
 function unlock(){
  resetKeys();keyboard.enabled=previousKeyboard;
  if(hudElement)hudElement.inert=previousHud;if(app)app.inert=previousApp;
 }
 function finish(cancel=true,resume=true){
  if(!opening&&!host&&!challengeId)return;
  opening=false;observer?.disconnect();observer=null;mission?.destroy?.();mission=null;
  host?.remove();host=null;
  if(cancel&&!submitted&&challengeId)socket.emit("mission:cancel",{challengeId});
  challengeId=null;submitting=false;submitted=false;seenActive=false;
  if(resume&&!closed&&alive()&&!state.winner)unlock();
  else{if(hudElement)hudElement.inert=previousHud;if(app)app.inert=previousApp;}
  refresh();
 }
 async function open(){
  const chosen=eligible();if(!chosen)return;
  opening=true;previousKeyboard=keyboard.enabled;previousApp=app?.inert??false;previousHud=hudElement?.inert??false;
  resetKeys();keyboard.enabled=false;scene.hud.setInteraction(null);available=null;
  const response=await rpc("mission:open",{missionId:chosen.id});
  if(closed||!opening||!alive()||state.winner){if(response?.challenge)socket.emit("mission:cancel",{challengeId:response.challenge.challengeId});return;}
  if(!response?.ok){message(response?.message||"Cannot open mission.");finish();return;}
  challengeId=response.challenge.challengeId;opening=false;
  host=document.createElement("div");host.id="ec2-game-mission-host";document.body.append(host);
  if(app)app.inert=true;if(hudElement)hudElement.inert=true;
  const ec2=chosen.id==="ec2",create=ec2?createEC2Mission:createCloudMission;
  const selector=ec2?".ec2-overlay":".cloud-task-overlay";
  observer=new MutationObserver(()=>{if(host&&!host.querySelector(selector))finish(!submitted);});observer.observe(host,{childList:true});
  try{
   mission=create({container:host,challenge:response.challenge,onSubmit:async answer=>{
    submitting=true;
    const r=await rpc("mission:submit",answer);
    submitting=false;
    if(r.ok){submitted=true;return {success:true};}
    if(/expired|sabotaged|reopen/i.test(r.message||"")){message(r.message);finish();}
    return {success:false,message:r.message};
   },onCancel:()=>finish()});
  }catch(e){console.error("Online mission failed",e);finish();message("Mission could not open.");}
 }
 function nearestTarget(){
  if(role!=="rogue"||!alive())return null;
  const targets=state.players.filter(p=>p.id!==selfId&&p.alive!==false)
    .map(p=>({p,d:Math.hypot(p.x-scene.playerX,p.y-scene.playerY)})).filter(p=>p.d<=70).sort((a,b)=>a.d-b.d);
  return targets[0]?.p||null;
 }
 function updateHUD(){
  const cooldown=Math.ceil((privateState.sabotageCooldown||0)/1000),killCooldown=Math.ceil((privateState.killCooldown||0)/1000);
  scene.hud.setOnlineState(privateState.completed,state.progress||{done:0,total:0},{
   rogue:role==="rogue",alive:alive(),active:allowed(),cooldown,killCooldown,
   sabotageActive:Object.values(state.sabotages||{}).some(Boolean),target:nearestTarget()?.character.name||"",
   sabotage:state.sabotages||{},winner:state.winner
  });
 }
 async function sabotage(target){
  if(role!=="rogue"||!allowed()||actionPending)return;
  actionPending=true;const r=await rpc("game:sabotage",{target});actionPending=false;
  message(r.ok?"Sabotage activated: "+target.toUpperCase():r.message||"Sabotage failed.");
 }
 async function eliminate(){
  if(role!=="rogue"||!allowed()||actionPending)return;
  const target=nearestTarget();if(!target){message("Move closer to an Engineer.");return;}
  actionPending=true;const r=await rpc("game:eliminate",{targetId:target.id});actionPending=false;
  message(r.ok?"Engineer eliminated.":r.message||"Elimination failed.");
 }
 function showRole(){
  reveal=document.createElement("section");reveal.className="mp-role-reveal "+(role==="rogue"?"mp-role-rogue":"mp-role-engineer");
  reveal.setAttribute("role","dialog");reveal.setAttribute("aria-label","Your private role");
  const c=self().character;
  reveal.innerHTML='<div class="mp-role-stripes"></div><div class="mp-role-content"><small>CLASSIFIED MISSION BRIEF / PRIVATE ROLE</small><h1></h1><div class="mp-role-portrait"><img class="mp-role-astronaut" alt=""><img class="mp-role-hat" alt=""></div><p></p><div class="mp-role-loading"><span></span></div></div>';
  reveal.querySelector("h1").textContent=role==="rogue"?"ROGUE AGENT":"CLOUD ENGINEER";
  reveal.querySelector(".mp-role-astronaut").src=getCharacterImage(c.color);const hat=reveal.querySelector(".mp-role-hat");
  const src=hatPath(c.hat);if(src)hat.src=src;else hat.remove();
  reveal.querySelector("p").textContent=role==="rogue"?"Disrupt systems. Eliminate the Engineers. Stay undiscovered.":"Restore the cloud services. Watch for the hidden Rogue Agent.";
  document.body.append(reveal);resetKeys();keyboard.enabled=false;
  revealTimer=scene.time.delayedCall(3000,()=>{reveal?.remove();reveal=null;resetKeys();if(!closed&&alive()&&!state.winner&&!state.meeting)keyboard.enabled=true;refresh();updateHUD();});
 }
 function showResult(){
  if(result||closed)return;
  finish(false,false);meetingUI.close();reveal?.remove();reveal=null;revealTimer?.remove(false);resetKeys();keyboard.enabled=false;
  result=document.createElement("section");result.className="mp-role-reveal "+(state.winner==="rogue"?"mp-role-rogue":"mp-role-engineer");
  result.innerHTML='<div class="mp-role-content"><small>MISSION RESULTS</small><h1></h1><p></p><button type="button" class="mp-result-button">Return to main menu</button></div>';
  result.querySelector("h1").textContent=state.winner==="rogue"?"ROGUE AGENT WINS":"ENGINEERS WIN";
  result.querySelector("p").textContent=state.winReason||"Match complete.";
  const button=result.querySelector("button");
  button.onclick=()=>{if(closed||button.disabled)return;button.disabled=true;match.onLeave?.();};
  document.body.append(result);button.focus();
 }
 function applyState(next){
  if(closed||next?.code!==match.room.code)return;
  const wasMeeting=Boolean(state.meeting);state=next;
  if(state.meeting){
   if(!wasMeeting){scene.hud.closeMap();finish(false,false);resetKeys();keyboard.enabled=false;}
   meetingUI.update(state);
  }else if(wasMeeting){meetingUI.close();resetKeys();if(alive()&&!state.winner)keyboard.enabled=true;}

  if(role==="engineer"){const outage=Boolean(state.sabotages?.power);if(outage&&!scene.vision.isSabotaged())scene.vision.sabotageLights();else if(!outage&&scene.vision.isSabotaged())scene.vision.restoreLights();}
  if(!alive()&&wasAlive){wasAlive=false;finish(false,false);resetKeys();scene.player.anims?.stop?.();scene.player.setTexture("astronaut");scene.player.setDisplaySize(C.player.width,C.player.height);scene.player.setVisible(false);scene.playerShadow.setVisible(false);scene.playerName.setVisible(false);message("ELIMINATED — wait for the match result.");}
  if(state.winner)showResult();
  updateHUD();refresh();
 }
 function applyPrivate(next){
  if(!next||closed)return;privateState=next;vent?.sync(next.vent);
  if(challengeId&&next.activeChallengeId===challengeId)seenActive=true;
  if(challengeId&&seenActive&&next.activeChallengeId!==challengeId&&!submitting&&!submitted){message("Mission reset. Reopen the console.");finish(false);}
  updateHUD();refresh();
 }
 const onUse=e=>{if(!e.repeat){if(meetingNearby()&&allowed())callMeeting();else open();}};
 const onKill=e=>{if(!e.repeat)eliminate();};const onReport=e=>{if(!e.repeat)reportBody();};
 function destroy(){
  if(closed)return;closed=true;revealTimer?.remove(false);reveal?.remove();result?.remove();clearTimeout(toastTimer);toast?.remove();
  finish(true,false);meetingUI.close();vent?.destroy();strip.remove();ownDamage.destroy();keyboard.off("keydown-Q",onKill);keyboard.off("keydown-R",onReport);keyboard.off("keydown-E",onUse);socket.off("game:state",applyState);socket.off("game:private",applyPrivate);
  scene.events.off("update",refresh);scene.events.off("shutdown",destroy);graphics.destroy();
 }
 socket.on("game:state",applyState);socket.on("game:private",applyPrivate);keyboard.on("keydown-E",onUse);keyboard.on("keydown-Q",onKill);keyboard.on("keydown-R",onReport);scene.events.on("update",refresh);scene.events.once("shutdown",destroy);
 showRole();updateHUD();
 return {destroy,isBusy:busy,canMove:allowed,sabotage,eliminate,isAlive:alive};
}
