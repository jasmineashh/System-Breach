import "./multiplayer.css";
import { loadCharacter,getCharacterImage } from "../ui/customize.js";
export function createLobby({socket,onStart,onCancel,accountMode=false}){
 let root=null,room=null,mode="host",pending=false,destroyed=false;
 const $=q=>root?.querySelector(q);
 const status=msg=>{const x=$(".mp-status");if(x)x.textContent=msg;};
 function render(){
  if(!root)return;
  const entering=$(".mp-enter"),lobby=$(".mp-lobby");
  entering.hidden=Boolean(room);lobby.hidden=!room;
  if(!room)return;
  $(".mp-code").textContent=room.code;
  $(".mp-count").textContent=room.players.length+" / 8 crew";
  const list=$(".mp-roster");list.replaceChildren();
  for(const p of room.players){
   const row=document.createElement("div");row.className="mp-player";
   const img=document.createElement("img");img.src=getCharacterImage(p.character.color);img.alt="";
   const name=document.createElement("span");name.textContent=p.character.name+(p.id===socket.id?" (you)":"")+(p.id===room.hostId?" · host":"");
   const ready=document.createElement("strong");ready.textContent=p.ready?"READY":"WAITING";ready.className=p.ready?"mp-ready":"mp-waiting";
   row.append(img,name,ready);list.append(row);
  }
  const me=room.players.find(p=>p.id===socket.id);
  $(".mp-ready-btn").textContent=me?.ready?"Unready":"Ready";
  $(".mp-ready-btn").disabled=pending||!me;
  const start=$(".mp-start");start.hidden=room.hostId!==socket.id;
  start.disabled=pending||room.players.length<4||!room.players.every(p=>p.ready);
  $(".mp-rule").textContent=room.players.length<4?"At least four players required.":"All players must be ready.";
 }
 async function request(event,data){
  if(!root||pending)return;
  if(!socket.connected){status("Server offline. Start the backend and try again.");return;}
  pending=true;render();status("Connecting…");
  try{
   const r=await socket.timeout(5000).emitWithAck(event,data);
   if(!root){if(r?.ok&&(event==="room:host"||event==="room:join"))socket.emit("room:leave",{});return;}
   if(!r?.ok){status(r?.message||"Request failed.");return;}
   if(r.room&&r.room.phase==="lobby")room=r.room;
   status("");render();
  }catch{status("Server not responding. Try again.");}
  finally{pending=false;render();}
 }
 function close(leave=true){
  if(leave&&room)socket.emit("room:leave",{});
  root?.remove();root=null;room=null;pending=false;
 }
 function open(kind){
  close();if(destroyed)return;
  mode=kind;root=document.createElement("div");root.className="mp-overlay";
  root.innerHTML='<section class="mp-panel" role="dialog" aria-modal="true" aria-label="Multiplayer lobby"><header class="mp-header"><div><small>SYSTEM BREACH / MULTIPLAYER</small><h2></h2></div><button type="button" class="mp-close" aria-label="Close lobby">×</button></header><div class="mp-enter"><label>Your display name<input class="mp-name" maxlength="16" autocomplete="off"></label><label class="mp-join-code">Room code<input class="mp-code-input" maxlength="6" autocomplete="off" placeholder="ABC123"></label><button class="mp-action" type="button"></button><button class="mp-practice" type="button">Local practice (solo)</button></div><div class="mp-lobby" hidden><div class="mp-room-card"><div><small>ROOM CODE</small><strong class="mp-code"></strong></div><span class="mp-count"></span><button type="button" class="mp-copy">Copy</button></div><div class="mp-roster"></div><div class="mp-actions"><button type="button" class="mp-ready-btn">Ready</button><button type="button" class="mp-start">Start match</button></div><p class="mp-rule"></p></div><p class="mp-status" role="status"></p></section>';
  document.body.append(root);
  const character=loadCharacter();
  $("h2").textContent=kind==="host"?"Create private room":"Join private room";
  $(".mp-name").maxLength=accountMode?20:16;
  $(".mp-name").readOnly=accountMode;
  $(".mp-name").value=accountMode?character.name.slice(0,16):character.name;
  $(".mp-join-code").hidden=kind==="host";
  $(".mp-action").textContent=kind==="host"?"Create room":"Join room";
  $(".mp-action").onclick=()=>{
   const name=$(".mp-name").value.trim();
   const code=$(".mp-code-input").value.trim().toUpperCase();
   if(!name){status("Enter a display name.");return;}
   if(mode==="join"&&!/^[A-Z0-9]{6}$/.test(code)){status("Enter the six-character room code.");return;}
   request(mode==="host"?"room:host":"room:join",{code,character:{...character,name}});
  };
  $(".mp-close").onclick=()=>{close();onCancel?.();};
  $(".mp-practice").onclick=()=>{close();onStart(null);};
  $(".mp-ready-btn").onclick=()=>request("room:ready",{ready:!room?.players.find(p=>p.id===socket.id)?.ready});
  $(".mp-start").onclick=()=>request("room:start",{});
  $(".mp-copy").onclick=async()=>{try{await navigator.clipboard.writeText(room.code);status("Room code copied.");}catch{status("Copy the room code shown above.");}};
  $(".mp-name").focus();
  render();status(socket.connected?"":"Waiting for backend connection…");
 }
 function onRoom(next){if(!root)return;room=next;render();}
 function onStarted(data){
  if(!root||!data?.room||data.selfId!==socket.id)return;
  close(false);onStart({...data,socket});
 }
 function onDisconnect(){if(!root)return;room=null;pending=false;render();status("Disconnected. Reconnect and create or join again.");}
 function onConnect(){if(root&&!room)status("");}
 function onEscape(e){if(root&&e.key==="Escape"){e.preventDefault();e.stopImmediatePropagation();close();onCancel?.();}}
 socket.on("room:state",onRoom);socket.on("game:started",onStarted);
 socket.on("disconnect",onDisconnect);socket.on("connect",onConnect);
 document.addEventListener("keydown",onEscape,true);
 function destroy(){if(destroyed)return;destroyed=true;close();socket.off("room:state",onRoom);socket.off("game:started",onStarted);socket.off("disconnect",onDisconnect);socket.off("connect",onConnect);document.removeEventListener("keydown",onEscape,true);}
 return {open,close,destroy,isOpen:()=>Boolean(root)};
}
