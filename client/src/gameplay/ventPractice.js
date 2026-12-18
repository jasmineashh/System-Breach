import { STATION_V71 } from "../config/stationV71.js";
import { getVentRoute, nearestVent, findSafeExit, VENT_COOLDOWN_MS } from "./ventLogic.js";
import { enterVentSession, canLeaveVent, startVentTravel, finishVentTravel, VENT_TRAVEL_MS, isVentExposed, concealRemaining } from "./ventSession.js";

export function attachVentPractice(scene,canMoveTo){
  if(!import.meta.env.DEV)return null;
  const keyboard=scene.input.keyboard, vents=STATION_V71.vents;
  const feetOffset=STATION_V71.player.feetHitbox.offsetY;
  scene.practiceRole="engineer";scene.practiceVentHint="";
  let session=null, cooldownUntil=0, transitTimer=null, closed=false, panel=null, visible=[], visibility=[];
  const highlight=scene.add.graphics().setDepth(3);
  // Expose only the upper part of the original player sprite.
  const peekHead=scene.add.image(0,0,"astronaut").setOrigin(.5,0).setDepth(23).setVisible(false);
  const frame=peekHead.frame;
  peekHead.setDisplaySize(32,44);
  peekHead.setCrop(0,0,frame.width,Math.max(1,Math.floor(frame.height*.51)));
  const peekHat=scene.playerHat ? scene.add.image(0,0,"player-hat").setDisplaySize(30,19).setDepth(24).setVisible(false) : null;
  scene.ventPresence=null;
  const hatchBack=scene.add.graphics().setDepth(21);
  const hatchRim=scene.add.graphics().setDepth(25);
  let exposedVentId=null;
  function renderHatch(vent){
    const id=vent?.id ?? null;
    if(id===exposedVentId)return;
    exposedVentId=id;hatchBack.clear();hatchRim.clear();
    if(!vent)return;
    const {x,y,width:w,height:h}=vent;
    const left=x-w/2,right=x+w/2,top=y-h/2,bottom=y+h/2;
    // Dark opening and raised hinged hatch, using the station's steel palette.
    hatchBack.fillStyle(0x050d15,1);hatchBack.fillRoundedRect(left-2,top-1,w+4,h+2,4);
    hatchBack.lineStyle(2,0x91b7cc,1);hatchBack.strokeRoundedRect(left-2,top-1,w+4,h+2,4);
    hatchBack.fillStyle(0x3c5667,1);hatchBack.lineStyle(2,0xadc6d4,1);
    hatchBack.beginPath();
    hatchBack.moveTo(left+1,top+3);hatchBack.lineTo(left-3,top-15);
    hatchBack.lineTo(right-3,top-13);hatchBack.lineTo(right-1,top+3);
    hatchBack.closePath();hatchBack.fillPath();hatchBack.strokePath();
    hatchBack.lineStyle(2,0x213746,1);
    for(let i=0;i<3;i++)hatchBack.lineBetween(left+3,top-10+i*4,right-5,top-9+i*4);
    // Draw the front rim above the astronaut so it appears to emerge THROUGH the opening.
    hatchRim.fillStyle(0x263d4b,1);hatchRim.fillRoundedRect(left-2,bottom-8,w+4,9,3);
    hatchRim.lineStyle(2,0x9eb9c8,1);hatchRim.lineBetween(left+1,bottom-8,right-1,bottom-8);
    hatchRim.lineStyle(1,0x567b8d,1);hatchRim.lineBetween(left+5,bottom-4,right-5,bottom-4);
  }
  const busy=()=>Boolean(session);
  const locked=()=>closed||busy()||!keyboard.enabled||scene.ec2Interaction?.isOpen()||scene.hud.isMapOpen();
  const current=()=>vents.find(v=>v.enabled&&v.id===session?.ventId);
  const destination=()=>vents.find(v=>v.enabled&&current()?.connectsTo.includes(v.id));
  function resetKeys(){
    keyboard.resetKeys();
    for(const key of Object.values(scene.cursors||{}))key?.reset?.();
    for(const key of Object.values(scene.keys||{}))key?.reset?.();
  }
  function route(){
    return getVentRoute({vents,x:scene.playerX,y:scene.playerY,feetOffset,role:scene.practiceRole,busy:locked(),now:scene.time.now,cooldownUntil,canMoveTo});
  }
  function relocate(exit){
    scene.playerX=exit.x;scene.playerY=exit.y;
    scene.player.setPosition(exit.x,exit.y);
    scene.playerShadow?.setPosition(exit.x,exit.y+feetOffset);
    scene.playerName?.setPosition(exit.x,exit.y-48);
    scene.playerHat?.setPosition(exit.x,exit.y-26);
    scene.cameras.main.centerOn(exit.x,exit.y);
  }
  function updatePanel(){
    if(!panel||!session)return;
    const at=current(),dest=destination();
    const location=panel.querySelector(".vent-location");
    location.textContent=session.phase==="travelling"?"Traversing service tunnel":(at?.roomId||"UNKNOWN").toUpperCase()+" VENT";
    const exposed=isVentExposed(session,scene.time.now);
    const indicator=panel.querySelector(".vent-indicator");
    indicator.textContent=session.phase==="travelling"?"● IN TRANSIT":exposed?"● EXPOSED":"● CONCEALED";
    indicator.classList.toggle("vent-exposed",exposed);
    panel.querySelector(".vent-elapsed").textContent=session.phase==="travelling"?"Moving…":exposed?"Helmet visible":Math.ceil(concealRemaining(session,scene.time.now)/1000)+" s until exposed";

    const ready=canLeaveVent(session,scene.time.now);
    const travel=panel.querySelector(".vent-travel");
    travel.textContent=dest?"T · Travel to "+dest.roomId.toUpperCase():"No linked vent";
    travel.disabled=!ready||!dest;
    panel.querySelector(".vent-exit").disabled=!ready;
  }
  function update(){
    if(closed)return;
    highlight.clear();
    const exposed=isVentExposed(session,scene.time.now);
    const vent=current();
    renderHatch(exposed&&vent?vent:null);
    peekHead.setVisible(Boolean(exposed&&vent));
    peekHat?.setVisible(Boolean(exposed&&vent));
    if(exposed&&vent){
      peekHead.setPosition(vent.x,vent.y-18);
      peekHat?.setPosition(vent.x,vent.y-22);
    }
    scene.ventPresence=session?{ventId:session.ventId,exposed,phase:session.phase}:null;
    if(busy()){
      scene.practiceVentHint=session.phase==="travelling"?"Travelling underground":exposed?"EXPOSED — helmet visible":"Concealed — choose travel or exit";
      updatePanel();return;
    }
    const r=route(),nearby=nearestVent(vents,scene.playerX,scene.playerY+feetOffset);
    if(scene.practiceRole!=="rogue"){scene.practiceVentHint="Vents restricted to Rogue Agents";return;}
    if(r.ok){
      const v=r.source;
      highlight.fillStyle(0x52dfbe,.23);highlight.lineStyle(3,0x7cf4d4,.95);
      highlight.fillRoundedRect(v.x-v.width/2-5,v.y-v.height/2-5,v.width+10,v.height+10,6);
      highlight.strokeRoundedRect(v.x-v.width/2-5,v.y-v.height/2-5,v.width+10,v.height+10,6);
      scene.practiceVentHint="V: Enter vent";
    }else if(r.reason==="cooldown"&&nearby)scene.practiceVentHint="Vent cooling down";
    else scene.practiceVentHint="Approach a vent and press V";
  }
  function onRole(e){
    if(e.repeat||locked())return;
    scene.practiceRole=scene.practiceRole==="rogue"?"engineer":"rogue";update();
  }
  function onSabotage(e){
    if(e.repeat||locked())return;
    scene.vision.sabotageLights();
  }
  function onVent(e){
    if(e.repeat||locked())return;
    const r=route();if(!r.ok)return;
    const entry=findSafeExit(r.source,feetOffset,canMoveTo);if(!entry)return;
    session=enterVentSession(r.source.id,scene.time.now);
    resetKeys();keyboard.enabled=false;
    visible=[scene.player,scene.playerShadow,scene.playerName,scene.playerHat].filter(Boolean);
    visibility=visible.map(o=>o.visible);visible.forEach(o=>o.setVisible(false));
    scene.player.anims?.stop?.();scene.player.setTexture("astronaut");
    scene.player.setDisplaySize(STATION_V71.player.width,STATION_V71.player.height);scene.wasMoving=false;
    relocate(entry);
    panel=document.createElement("section");panel.className="vent-control-panel";panel.setAttribute("aria-label","Vent controls");
    panel.innerHTML='<div class="vent-control-info"><strong class="vent-location"></strong><div class="vent-control-top"><span class="vent-indicator">● CONCEALED</span><span class="vent-elapsed"></span></div></div><div class="vent-controls"><button type="button" class="vent-travel"></button><button type="button" class="vent-exit">V · Exit</button></div>';
    document.body.append(panel);
    panel.querySelector(".vent-travel").onclick=travel;
    panel.querySelector(".vent-exit").onclick=exit;
    update();
  }
  function travel(){
    if(closed||!canLeaveVent(session,scene.time.now))return;
    const dest=destination();if(!dest)return;
    const target=findSafeExit(dest,feetOffset,canMoveTo);if(!target)return;
    const next=startVentTravel(session,dest.id,scene.time.now);if(!next)return;
    session=next;update();
    transitTimer=scene.time.delayedCall(VENT_TRAVEL_MS+20,()=>{
      transitTimer=null;if(closed||!session)return;
      const safe=findSafeExit(dest,feetOffset,canMoveTo);
      const finished=finishVentTravel(session,scene.time.now);
      if(safe&&finished){session=finished;relocate(safe);}
      else session={...session,phase:"hidden",destination:null,readyAt:scene.time.now};
      update();
    });
  }
  function exit(){
    if(closed||!canLeaveVent(session,scene.time.now))return;
    const v=current();if(!v)return;
    const safe=findSafeExit(v,feetOffset,canMoveTo);if(!safe)return;
    relocate(safe);
    visible.forEach((o,i)=>o.setVisible(visibility[i]));visible=[];visibility=[];
    session=null;panel?.remove();panel=null;
    cooldownUntil=scene.time.now+VENT_COOLDOWN_MS;
    resetKeys();keyboard.enabled=true;update();
  }
  function onHiddenKey(e){
    if(!busy()||e.repeat)return;
    const key=e.key.toLowerCase();
    if(!["v","t","escape"].includes(key))return;
    e.preventDefault();e.stopImmediatePropagation();
    if(key==="t")travel();else exit();
  }
  function destroy(){
    if(closed)return;closed=true;
    transitTimer?.remove(false);
    panel?.remove();panel=null;
    document.removeEventListener("keydown",onHiddenKey,true);
    keyboard.off("keydown-G",onRole);keyboard.off("keydown-L",onSabotage);keyboard.off("keydown-V",onVent);
    scene.events.off("update",update);scene.events.off("shutdown",destroy);highlight.destroy();hatchBack.destroy();hatchRim.destroy();peekHead.destroy();peekHat?.destroy();scene.ventPresence=null;
  }
  document.addEventListener("keydown",onHiddenKey,true);
  keyboard.on("keydown-G",onRole);keyboard.on("keydown-L",onSabotage);keyboard.on("keydown-V",onVent);
  scene.events.on("update",update);scene.events.once("shutdown",destroy);update();
  return {destroy,isBusy:busy};
}
