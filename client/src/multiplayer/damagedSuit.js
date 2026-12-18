// Original game-specific damaged suit: split armor, exposed mechanical connector, no graphic injury.
const COLORS={cyan:0x34cadf,red:0xe34b5d,blue:0x4568e9,green:0x58c77e,yellow:0xf9c64f,pink:0xe779b9,purple:0x9d69d5,orange:0xe99448};
export function createDamagedSuit(scene,color){
 const g=scene.add.graphics().setDepth(20).setVisible(false),c=COLORS[color]||COLORS.cyan;
 g.fillStyle(0x101a29,.32);g.fillEllipse(0,21,53,14);
 g.fillStyle(0x17253a);g.fillRoundedRect(-24,-1,48,24,9);
 g.fillStyle(c);g.fillRoundedRect(-21,2,42,18,6);
 g.fillStyle(0x17253a);g.fillRoundedRect(-23,13,18,16,5);g.fillRoundedRect(5,13,18,16,5);
 g.fillStyle(c);g.fillRoundedRect(-20,15,12,11,3);g.fillRoundedRect(8,15,12,11,3);
 g.fillStyle(0x07141d);g.fillEllipse(0,0,43,12);
 g.lineStyle(3,0x8096a5);g.strokeEllipse(0,0,43,12);
 g.fillStyle(0x788c99);g.fillRoundedRect(-6,-21,12,24,3);
 g.fillStyle(0xb6d6da);g.fillRect(-3,-19,6,17);
 g.fillStyle(0x25374a);g.fillRoundedRect(-10,-23,20,7,2);
 g.fillStyle(0xffb747);g.fillRect(-8,-22,4,5);g.fillRect(4,-22,4,5);
 g.lineStyle(2,0xffa54d);g.beginPath();g.moveTo(7,-3);g.lineTo(15,-8);g.lineTo(17,-13);g.strokePath();
 return g;
}
