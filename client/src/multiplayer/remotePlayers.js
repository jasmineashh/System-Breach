import { CHARACTER_COLORS,HATS,getCharacterImage,hatPath } from "../ui/customize.js";
import { STATION_V71 } from "../config/stationV71.js";
import {createVentPeek} from "./ventVisual.js";
import {createDamagedSuit} from "./damagedSuit.js";
const W=STATION_V71.player.width,H=STATION_V71.player.height;
const texture=c=>"remote-"+c, walker=c=>"remote-walk-"+c, animation=c=>"remote-anim-"+c;
export function preloadRemotePlayers(scene){
 for(const color of CHARACTER_COLORS){
  scene.load.image(texture(color.id),getCharacterImage(color.id));
  scene.load.spritesheet(walker(color.id),"/assets/characters/spritesheets/astronaut_"+color.id+"_walk.png",{frameWidth:192,frameHeight:256});
 }
 for(const hat of HATS)if(hat!=="none")scene.load.image("remote-hat-"+hat,hatPath(hat));
}
export function attachRemotePlayers(scene,match){
 const {socket,selfId}=match,remotes=new Map();
 let latest=match.room,closed=false,lastSend=0,lastSent=null;
 for(const color of CHARACTER_COLORS){
  const id=color.id;if(scene.textures.exists(walker(id))&&!scene.anims.exists(animation(id)))
   scene.anims.create({key:animation(id),frames:scene.anims.generateFrameNumbers(walker(id),{start:0,end:5}),frameRate:10,repeat:-1});
 }
 function create(p){
  const c=p.character,x=p.x??0,y=p.y??0,body=scene.add.sprite(x,y,texture(c.color)).setDepth(20).setDisplaySize(W,H);
  const shadow=scene.add.ellipse(x,y+23,42,10,0x000000,.28).setDepth(19);
  const name=scene.add.text(x,y-48,c.name,{fontFamily:"Arial",fontSize:"16px",fontStyle:"bold",color:"#ffffff",stroke:"#101923",strokeThickness:4}).setOrigin(.5).setDepth(21);
  const hat=c.hat!=="none"&&scene.textures.exists("remote-hat-"+c.hat)?scene.add.image(x,y-26,"remote-hat-"+c.hat).setDisplaySize(40,25).setDepth(22):null;
  return {body,shadow,name,hat,peek:createVentPeek(scene,texture(c.color),hat?"remote-hat-"+c.hat:null),wasConcealed:false,damaged:createDamagedSuit(scene,c.color),target:p,walking:false};
 }
 function remove(r){r.peek.destroy();r.damaged.destroy();r.body.destroy();r.shadow.destroy();r.name.destroy();r.hat?.destroy();}
 function apply(state){
  if(closed||state?.code!==match.room.code||state.phase!=="playing")return;
  latest=state;const ids=new Set();
  for(const p of state.players){
   if(p.id===selfId)continue;
   ids.add(p.id);let r=remotes.get(p.id);
   if(!r){r=create(p);remotes.set(p.id,r);}
   r.target=p;
  }
  for(const [id,r] of remotes)if(!ids.has(id)){remove(r);remotes.delete(id);}
 }
 function correction(p){
  if(closed||!Number.isFinite(p?.x)||!Number.isFinite(p?.y))return;
  scene.playerX=p.x;scene.playerY=p.y;lastSent=null;
 }
 function update(time,delta,moving){
  if(closed)return;
  const alpha=1-Math.exp(-Math.max(0,delta)/95);
  for(const r of remotes.values()){
   const p=r.target;
   const concealed=!Number.isFinite(p.x)||!Number.isFinite(p.y);
   r.peek.show(p.exposedVentId);
   if(concealed){r.body.setVisible(false);r.shadow.setVisible(false);r.name.setVisible(false);r.hat?.setVisible(false);r.damaged.setVisible(false);r.body.anims.stop();r.walking=false;r.wasConcealed=true;continue;}
   if(r.wasConcealed){r.body.setPosition(p.x,p.y);r.body.setTexture(texture(p.character.color));r.body.setDisplaySize(W,H);r.wasConcealed=false;}
   r.body.x+=(p.x-r.body.x)*alpha;r.body.y+=(p.y-r.body.y)*alpha;
   r.body.setFlipX(Boolean(p.flipX));r.shadow.setPosition(r.body.x,r.body.y+23);
   r.name.setPosition(r.body.x,r.body.y-(r.hat?54:48));
   r.hat?.setPosition(r.body.x,r.body.y-26);r.hat?.setFlipX(Boolean(p.flipX));
   const alive=p.alive!==false;
   r.body.setVisible(alive);r.shadow.setVisible(alive);r.hat?.setVisible(alive);r.name.setVisible(alive||p.bodyVisible);
   r.damaged.setPosition(r.body.x,r.body.y).setVisible(!alive&&p.bodyVisible);
   r.name.setText(p.character.name+(alive?"":" · eliminated"));
   if(alive&&p.moving&&!r.walking&&scene.anims.exists(animation(p.character.color))){r.body.play(animation(p.character.color),true);r.body.setDisplaySize(W,H);r.walking=true;}
   else if((!alive||!p.moving)&&r.walking){r.body.anims.stop();r.body.setTexture(texture(p.character.color));r.body.setDisplaySize(W,H);r.walking=false;}
  }
  if(scene.onlineGameplay&&!scene.onlineGameplay.canMove())return;
  const data={x:scene.playerX,y:scene.playerY,flipX:scene.player.flipX,moving:Boolean(moving)};
  if(time-lastSend>=65&&socket.connected&&(!lastSent||data.x!==lastSent.x||data.y!==lastSent.y||data.moving!==lastSent.moving||data.flipX!==lastSent.flipX||time-lastSend>=400)){
   lastSend=time;lastSent=data;if(data.moving)socket.volatile.emit("game:move",data);else socket.emit("game:move",data);
  }
 }
 function destroy(){if(closed)return;closed=true;socket.off("game:state",apply);socket.off("game:correction",correction);for(const r of remotes.values())remove(r);remotes.clear();}
 socket.on("game:state",apply);socket.on("game:correction",correction);scene.events.once("shutdown",destroy);
 apply(latest);
 return {update,destroy};
}
