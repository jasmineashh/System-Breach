// V7 native image coordinates; collision tracing is provisional until play-tested.
const P = points => points.map(([x,y]) => [x*2,y*2]);
const R = (id,x,y,w,h) => ({id,x:x*2,y:y*2,w:w*2,h:h*2,enabled:true});
export const STATION_V7 = {
  id:'cloud-station-v7', name:'Cloud Station 01 — V7',
  mapAssetKey:'stationV7', mapAssetPath:'/assets/maps/cloud-station-v7.png',
  world:{width:1672,height:941},
  player:{width:48,height:64,speed:220,spawn:{x:836,y:500},feetHitbox:{offsetX:0,offsetY:23,radius:8,width:16,height:16}},
  rooms:[
    {id:'ec2',name:'EC2 Server',task:'Server recovery'},
    {id:'network',name:'Network',task:'Cable repair'},
    {id:'security',name:'Security',task:'Access code'},
    {id:'meetingHub',name:'Meeting Hub',task:'Emergency meeting'},
    {id:'power',name:'Power',task:'Emergency repair'},
    {id:'database',name:'Database',task:'Sequence recovery'},
    {id:'storage',name:'Storage',task:'File storage'}
  ],
  vents:[
    {id:'vent-ec2',roomId:'ec2',x:236,y:266,width:34,height:22,enabled:true,connectsTo:['vent-security']},
    {id:'vent-security',roomId:'security',x:238,y:686,width:34,height:22,enabled:true,connectsTo:['vent-ec2']},
    {id:'vent-storage',roomId:'storage',x:800,y:732,width:34,height:22,enabled:true,connectsTo:['vent-power']},
    {id:'vent-power',roomId:'power',x:1120,y:680,width:34,height:22,enabled:true,connectsTo:['vent-storage']}
  ],
  collision:{blockOuterSpace:true,blockWalls:true,furnitureCollisionEnabled:true,ventsCollidable:false,debugDrawEnabled:false},
  walkable:[
    P([[98,83],[126,58],[285,58],[310,80],[310,178],[293,191],[110,191],[98,177]]),
    P([[340,62],[356,49],[481,49],[496,65],[496,147],[480,169],[356,169],[340,147]]),
    P([[523,79],[546,58],[704,58],[738,82],[738,177],[720,191],[541,191],[523,177]]),
    P([[96,289],[117,264],[273,264],[293,285],[293,391],[278,409],[111,409],[96,392]]),
    P([[319,290],[337,269],[366,269],[391,292],[443,292],[471,269],[495,269],[510,290],[510,391],[495,409],[334,409],[319,391]]),
    P([[543,285],[563,264],[719,264],[739,287],[739,392],[722,409],[559,409],[543,392]]),
    P([[357,202],[374,181],[391,174],[443,174],[461,183],[480,204],[488,225],[480,246],[459,268],[440,282],[394,282],[374,269],[356,248],[348,225]]),
    P([[94,208],[352,208],[352,244],[94,244]]),
    P([[483,208],[742,208],[742,244],[483,244]]),
    P([[187,184],[224,184],[224,213],[187,213]]),
    P([[170,239],[215,239],[215,269],[170,269]]),
    P([[613,184],[648,184],[648,213],[613,213]]),
    P([[611,239],[654,239],[654,269],[611,269]]),
    P([[309,102],[342,102],[342,139],[309,139]]),
    P([[494,102],[525,102],[525,139],[494,139]]),
    P([[293,324],[321,324],[321,362],[293,362]]),
    P([[509,324],[545,324],[545,362],[509,362]]),
    P([[397,158],[439,158],[439,181],[397,181]]),
    P([[397,277],[440,277],[440,298],[397,298]])
  ],
  // Each enabled collider can be reconfigured independently. Artwork still baked in.
  furniture:[
    R('ec2-servers',139,42,148,39),R('ec2-left-console',138,158,40,22),R('ec2-right-console',232,151,42,29),
    R('database-tanks',369,39,100,39),R('database-console-left',359,140,31,22),R('database-console-center',401,137,34,21),R('database-console-right',448,140,30,22),
    R('network-racks',552,40,149,42),R('network-left-console',556,155,40,25),R('network-right-console',655,151,42,29),
    R('security-desks',108,260,170,44),R('security-chair',184,295,18,15),R('security-console',129,372,39,32),R('security-crate',219,378,41,27),
    R('storage-left-shelf',334,289,49,46),R('storage-right-shelf',461,306,42,27),R('storage-forklift',470,354,31,22),R('storage-crate-rack',353,378,65,28),R('storage-right-crate',438,378,46,28),
    R('power-reactor',562,260,174,49),R('power-left-console',577,370,41,34),R('power-right-console',677,370,41,34),
    R('meeting-table-and-chairs',382,181,72,63)
  ]
};
