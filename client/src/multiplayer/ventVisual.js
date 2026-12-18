import {STATION_V71} from "../config/stationV71.js";
// Reuse the station's own original hatch art and customized astronaut helmet.
export function createVentPeek(scene,texture,hatTexture){
  const peekHead=scene.add.image(0,0,texture).setOrigin(.5,0).setDepth(23).setVisible(false);
  const frame=peekHead.frame;
  peekHead.setDisplaySize(32,44);
  peekHead.setCrop(0,0,frame.width,Math.max(1,Math.floor(frame.height*.51)));
  const peekHat=hatTexture?scene.add.image(0,0,hatTexture).setDisplaySize(30,19).setDepth(24).setVisible(false):null;
  const hatchBack=scene.add.graphics().setDepth(21),hatchRim=scene.add.graphics().setDepth(25);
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

  function show(id){
    const v=STATION_V71.vents.find(v=>v.enabled&&v.id===id);
    renderHatch(v||null);peekHead.setVisible(Boolean(v));peekHat?.setVisible(Boolean(v));
    if(v){peekHead.setPosition(v.x,v.y-18);peekHat?.setPosition(v.x,v.y-22);}
  }
  return {show,destroy(){peekHead.destroy();peekHat?.destroy();hatchBack.destroy();hatchRim.destroy();}};
}
