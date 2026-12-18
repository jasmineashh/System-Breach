import {getCharacterImage} from "../ui/customize.js";
import {STATION_V71} from "../config/stationV71.js";
const table=STATION_V71.furniture.find(f=>f.id==="meeting-table-and-chairs");
export function atMeetingTable(x,y){
 return ((x-table.x-table.w/2)/(table.w/2+90))**2+((y+STATION_V71.player.feetHitbox.offsetY-table.y-table.h/2)/(table.h/2+90))**2<=1;
}
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
export function createMeetingUI({selfId,rpc}){
 let root=null,id=null,stage=null,playersKey="",chatKey="",clock=null,grid=null,log=null,form=null,input=null,send=null,status=null,latest=null,pending=false;
 function close(){root?.remove();root=null;id=null;stage=null;playersKey=chatKey="";latest=null;pending=false;}
 function mount(state){
  const m=state.meeting;close();id=m.id;stage=m.stage;latest=state;
  root=el("section","mp-meeting-screen");root.setAttribute("role","dialog");root.setAttribute("aria-label","Emergency meeting");document.body.append(root);
  if(stage==="result"){
   root.classList.add("mp-ejection-screen");
   const content=el("div","mp-ejection-content");
   const p=state.players.find(p=>p.id===m.result?.ejectedId);
   if(p){
    const astronaut=el("img","mp-ejected-astronaut");astronaut.src=getCharacterImage(p.character.color);astronaut.alt="";root.append(astronaut);
    content.append(el("h1","",p.character.name+" was ejected"),el("p","",m.result.role==="rogue"?"Rogue Agent identified.":"Not the Rogue Agent. The mission continues."));
   }else content.append(el("h1","","No ejection"),el("p","","The vote was tied, skipped, or nobody voted."));
   clock=el("strong","mp-meeting-clock");content.append(clock);root.append(content);return;
  }
  const frame=el("div","mp-meeting-frame"),header=el("header","mp-meeting-header");
  const heading=el("div");heading.append(el("small","","STATION SECURITY / LIVE SESSION"),el("h1","",m.bodyId?"BODY REPORTED":"EMERGENCY MEETING"));
  const caller=state.players.find(p=>p.id===m.caller),body=state.players.find(p=>p.id===m.bodyId);
  heading.append(el("p","",body?caller?.character.name+" reported "+body.character.name:caller?.character.name+" called an emergency meeting"));
  clock=el("strong","mp-meeting-clock");header.append(heading,clock);frame.append(header);
  const main=el("div","mp-meeting-main"),voting=el("section","mp-voting"),chat=el("section","mp-meeting-chat");
  voting.append(el("h2","","Cast your vote"));grid=el("div","mp-vote-grid");voting.append(grid);
  status=el("p","mp-meeting-status");status.setAttribute("role","status");voting.append(status);
  chat.append(el("h2","","Crew discussion"));log=el("div","mp-chat-log");log.setAttribute("role","log");chat.append(log);
  form=el("form","mp-chat-form");input=el("input");input.type="text";input.maxLength=200;input.placeholder="Message living crew…";input.setAttribute("aria-label","Meeting message");
  send=el("button","","Send");send.type="submit";form.append(input,send);chat.append(form);
  form.onsubmit=async e=>{e.preventDefault();if(!input.value.trim()||send.disabled)return;send.disabled=true;const text=input.value;const r=await rpc("meeting:chat",{meetingId:id,text});if(!root||stage!=="discussion")return;send.disabled=false;if(r.ok)input.value="";else status.textContent=r.message||"Message not sent.";};
  main.append(voting,chat);frame.append(main);root.append(frame);
 }
 async function cast(target){
  if(pending||!latest)return;const currentId=id;pending=true;
  const r=await rpc("meeting:vote",{meetingId:currentId,targetId:target});if(id!==currentId||stage!=="discussion")return;
  pending=false;if(!r.ok)status.textContent=r.message||"Vote failed.";
 }
 function update(state){
  const m=state.meeting;if(!m){close();return;}
  if(id!==m.id||stage!==m.stage)mount(state);latest=state;
  const remaining=Math.max(0,Math.ceil((m.endsAt-(state.serverTime||Date.now()))/1000));
  clock.textContent=stage==="result"?"Resuming in "+remaining+"s":remaining+"s";
  if(stage==="result")return;
  const self=state.players.find(p=>p.id===selfId),canVote=self?.alive&&!m.votedIds.includes(selfId);
  const key=JSON.stringify([state.players.map(p=>[p.id,p.alive]),m.votedIds]);
  if(key!==playersKey){
   playersKey=key;grid.replaceChildren();
   for(const p of state.players){
    const b=el("button","mp-vote-player");b.type="button";b.disabled=!canVote||!p.alive;
    const img=el("img");img.src=getCharacterImage(p.character.color);img.alt="";
    const info=el("span");info.append(el("strong","",p.character.name+(p.id===selfId?" (you)":"")),el("small","",p.alive?(m.votedIds.includes(p.id)?"Voted":"Awaiting vote"):"Eliminated"));
    b.append(img,info);b.onclick=()=>cast(p.id);grid.append(b);
   }
   const skip=el("button","mp-skip-vote","Skip vote");skip.type="button";skip.disabled=!canVote;skip.onclick=()=>cast("skip");grid.append(skip);
   status.textContent=!self?.alive?"Spectating — eliminated players cannot vote or chat.":canVote?"Select one player, or skip.":"Vote submitted. Waiting for crew.";
   input.disabled=send.disabled=!self?.alive;
  }
  const newChat=JSON.stringify(m.messages);
  if(newChat!==chatKey){
   chatKey=newChat;log.replaceChildren();
   for(const message of m.messages){const line=el("div","mp-chat-line");line.append(el("strong","",message.name),el("span","",message.text));log.append(line);}
   log.scrollTop=log.scrollHeight;
  }
 }
 return {update,close};
}
