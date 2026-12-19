import "./records.css";

const el=(tag,text,cls)=>{
  const node=document.createElement(tag);
  if(text!==undefined)node.textContent=String(text);
  if(cls)node.className=cls;
  return node;
};

export function createRecords({baseUrl,onUnauthorized}){
  let controller=null,serial=0,tab="history";
  const dialog=el("dialog",undefined,"sb-auth-dialog sb-records-dialog");
  dialog.setAttribute("aria-labelledby","sb-records-title");
  dialog.innerHTML=`<div class="sb-auth-heading"><div><span class="sb-auth-station">CLOUD STATION 01</span><h2 id="sb-records-title">Crew records</h2></div><button class="sb-auth-close" aria-label="Close records" type="button">×</button></div>
  <div class="sb-records-stats"></div><div class="sb-auth-tabs"><button type="button" data-records-tab="history">Match history</button><button type="button" data-records-tab="leaderboard">Leaderboard</button></div>
  <p class="sb-records-status" role="status"></p><div class="sb-records-content"></div>`;
  document.body.append(dialog);
  const stats=dialog.querySelector(".sb-records-stats"),content=dialog.querySelector(".sb-records-content"),status=dialog.querySelector(".sb-records-status");
  async function get(path,signal){
    const response=await fetch(baseUrl.replace(/\/+$/,"")+"/api/matches/"+path,{credentials:"include",cache:"no-store",signal});
    if(response.status===401){onUnauthorized?.();throw new Error("Sign in again to view records.");}
    if(!response.ok)throw new Error("Unable to load records.");
    return response.json();
  }
  function renderStats(data){
    stats.replaceChildren();
    for(const [label,value] of [["Matches",data.matchesPlayed],["Wins",data.wins],["Losses",data.losses],["Missions",data.missionsCompleted]]){
      const tile=el("div",undefined,"sb-record-stat");
      tile.append(el("strong",value??0),el("span",label));stats.append(tile);
    }
  }
  function table(headers,rows){
    const t=el("table"),head=el("thead"),tr=el("tr"),body=el("tbody");
    for(const h of headers)tr.append(el("th",h));head.append(tr);
    for(const row of rows){const line=el("tr");for(const item of row)line.append(el("td",item));body.append(line);}
    t.append(head,body);return t;
  }
  async function load(){
    const current=++serial;
    controller?.abort();controller=new AbortController();
    const {signal}=controller;
    const selected=tab;
    for(const b of dialog.querySelectorAll("[data-records-tab]"))b.setAttribute("aria-pressed",String(b.dataset.recordsTab===selected));
    content.replaceChildren();status.textContent="Loading…";
    try{
      const [s,r]=await Promise.all([get("stats",signal),get(selected,signal)]);
      if(current!==serial||!dialog.open)return;
      renderStats(s.stats);
      if(selected==="history"){
        if(!r.matches.length){status.textContent="No completed matches yet.";return;}
        content.append(table(["Date","Role","Result","Missions"],r.matches.map(m=>[
          new Date(m.finishedAt).toLocaleDateString(),m.role==="rogue"?"Rogue":"Engineer",m.won?"Victory":"Defeat",m.missionsCompleted
        ])));
      }else{
        if(!r.players.length){status.textContent="No ranked players yet.";return;}
        content.append(table(["#","Player","Wins","Matches","Missions"],r.players.map((p,i)=>[i+1,p.username,p.wins,p.matchesPlayed,p.missionsCompleted])));
      }
      status.textContent="";
    }catch(error){
      if(error.name!=="AbortError"&&current===serial)status.textContent=error.message;
    }
  }
  function close(){serial++;controller?.abort();stats.replaceChildren();content.replaceChildren();status.textContent="";if(dialog.open)dialog.close();}
  dialog.querySelector(".sb-auth-close").onclick=close;
  dialog.addEventListener("cancel",e=>{e.preventDefault();close();});
  for(const button of dialog.querySelectorAll("[data-records-tab]"))button.onclick=()=>{tab=button.dataset.recordsTab;void load();};
  return{
    open(){if(dialog.open)return;tab="history";dialog.showModal();void load();},
    close,destroy(){close();dialog.remove();}
  };
}
