export const STATION_V71 = {
  "id": "cloud-station-v7-1",
  "name": "Cloud Station 01 - V7.1",
  "mapAssetPath": "/assets/maps/cloud-station-v7-1-clean.png",
  "gameplayAssetPath": "/assets/maps/cloud-station-v7-1-clean.png",
  "world": {
    "width": 1945,
    "height": 809
  },
  "player": {
    "width": 48,
    "height": 64,
    "speed": 220,
    "spawn": {
      "x": 1015,
      "y": 515
    },
    "feetHitbox": {
      "offsetY": 23,
      "radius": 8
    }
  },
  "rooms": [
    {
      "id": "ec2",
      "name": "EC2 Server",
      "task": "Server recovery"
    },
    {
      "id": "network",
      "name": "Network",
      "task": "Cable repair"
    },
    {
      "id": "security",
      "name": "Security",
      "task": "Access code"
    },
    {
      "id": "meetingHub",
      "name": "Meeting Hub",
      "task": "Emergency meeting"
    },
    {
      "id": "power",
      "name": "Power",
      "task": "Emergency repair"
    },
    {
      "id": "database",
      "name": "Database",
      "task": "RDS access"
    },
    {
      "id": "storage",
      "name": "Storage",
      "task": "File storage"
    }
  ],
  "vents": [
    {
      "id": "vent-ec2",
      "roomId": "ec2",
      "x": 140,
      "y": 260,
      "width": 34,
      "height": 22,
      "enabled": true,
      "connectsTo": [
        "vent-security"
      ]
    },
    {
      "id": "vent-security",
      "roomId": "security",
      "x": 154,
      "y": 711,
      "width": 34,
      "height": 22,
      "enabled": true,
      "connectsTo": [
        "vent-ec2"
      ]
    },
    {
      "id": "vent-storage",
      "roomId": "storage",
      "x": 1003,
      "y": 761,
      "width": 34,
      "height": 22,
      "enabled": true,
      "connectsTo": [
        "vent-power"
      ]
    },
    {
      "id": "vent-power",
      "roomId": "power",
      "x": 1500,
      "y": 701,
      "width": 34,
      "height": 22,
      "enabled": true,
      "connectsTo": [
        "vent-storage"
      ]
    }
  ],
  "walkable": [
    [
      [
        54,
        106
      ],
      [
        110,
        58
      ],
      [
        602,
        58
      ],
      [
        650,
        102
      ],
      [
        650,
        252
      ],
      [
        604,
        294
      ],
      [
        104,
        294
      ],
      [
        54,
        246
      ]
    ],
    [
      [
        744,
        80
      ],
      [
        822,
        0
      ],
      [
        1201,
        0
      ],
      [
        1279,
        74
      ],
      [
        1279,
        144
      ],
      [
        1239,
        190
      ],
      [
        1183,
        184
      ],
      [
        1103,
        154
      ],
      [
        926,
        154
      ],
      [
        842,
        188
      ],
      [
        790,
        192
      ],
      [
        744,
        150
      ]
    ],
    [
      [
        1364,
        102
      ],
      [
        1414,
        58
      ],
      [
        1839,
        58
      ],
      [
        1889,
        106
      ],
      [
        1889,
        250
      ],
      [
        1843,
        294
      ],
      [
        1416,
        294
      ],
      [
        1364,
        250
      ]
    ],
    [
      [
        50,
        533
      ],
      [
        110,
        481
      ],
      [
        565,
        481
      ],
      [
        622,
        531
      ],
      [
        622,
        713
      ],
      [
        573,
        763
      ],
      [
        108,
        763
      ],
      [
        50,
        707
      ]
    ],
    [
      [
        684,
        563
      ],
      [
        720,
        529
      ],
      [
        796,
        571
      ],
      [
        910,
        618
      ],
      [
        1119,
        618
      ],
      [
        1235,
        571
      ],
      [
        1312,
        529
      ],
      [
        1348,
        565
      ],
      [
        1348,
        744
      ],
      [
        1281,
        800
      ],
      [
        748,
        800
      ],
      [
        684,
        738
      ]
    ],
    [
      [
        1404,
        529
      ],
      [
        1452,
        481
      ],
      [
        1835,
        481
      ],
      [
        1889,
        533
      ],
      [
        1889,
        711
      ],
      [
        1837,
        763
      ],
      [
        1452,
        763
      ],
      [
        1404,
        713
      ]
    ],
    [
      [
        750,
        308
      ],
      [
        798,
        244
      ],
      [
        876,
        204
      ],
      [
        950,
        182
      ],
      [
        1083,
        182
      ],
      [
        1161,
        206
      ],
      [
        1237,
        250
      ],
      [
        1279,
        310
      ],
      [
        1295,
        370
      ],
      [
        1279,
        431
      ],
      [
        1237,
        495
      ],
      [
        1161,
        549
      ],
      [
        1083,
        583
      ],
      [
        950,
        583
      ],
      [
        876,
        557
      ],
      [
        798,
        501
      ],
      [
        750,
        445
      ],
      [
        730,
        380
      ]
    ],
    [
      [
        86,
        348
      ],
      [
        714,
        348
      ],
      [
        714,
        423
      ],
      [
        86,
        423
      ]
    ],
    [
      [
        1313,
        348
      ],
      [
        1863,
        348
      ],
      [
        1863,
        423
      ],
      [
        1313,
        423
      ]
    ],
    [
      [
        293,
        280
      ],
      [
        417,
        280
      ],
      [
        417,
        362
      ],
      [
        293,
        362
      ]
    ],
    [
      [
        293,
        411
      ],
      [
        417,
        411
      ],
      [
        417,
        495
      ],
      [
        293,
        495
      ]
    ],
    [
      [
        1574,
        280
      ],
      [
        1704,
        280
      ],
      [
        1704,
        362
      ],
      [
        1574,
        362
      ]
    ],
    [
      [
        1574,
        411
      ],
      [
        1704,
        411
      ],
      [
        1704,
        495
      ],
      [
        1574,
        495
      ]
    ],
    [
      [
        642,
        64
      ],
      [
        752,
        64
      ],
      [
        752,
        110
      ],
      [
        642,
        110
      ]
    ],
    [
      [
        1273,
        64
      ],
      [
        1372,
        64
      ],
      [
        1372,
        110
      ],
      [
        1273,
        110
      ]
    ],
    [
      [
        612,
        661
      ],
      [
        704,
        661
      ],
      [
        704,
        719
      ],
      [
        612,
        719
      ]
    ],
    [
      [
        1325,
        661
      ],
      [
        1412,
        661
      ],
      [
        1412,
        719
      ],
      [
        1325,
        719
      ]
    ],
    [
      [
        696,
        348
      ],
      [
        762,
        348
      ],
      [
        762,
        423
      ],
      [
        696,
        423
      ]
    ],
    [
      [
        1271,
        348
      ],
      [
        1339,
        348
      ],
      [
        1339,
        423
      ],
      [
        1271,
        423
      ]
    ],
    [
      [
        952,
        136
      ],
      [
        1081,
        136
      ],
      [
        1081,
        206
      ],
      [
        952,
        206
      ]
    ],
    [
      [
        950,
        573
      ],
      [
        1081,
        573
      ],
      [
        1081,
        657
      ],
      [
        950,
        657
      ]
    ]
  ],
  "furniture": [
    {
      "id": "ec2-left-console",
      "x": 162,
      "y": 170,
      "w": 128,
      "h": 80,
      "enabled": true
    },
    {
      "id": "ec2-right-console",
      "x": 449,
      "y": 160,
      "w": 130,
      "h": 92,
      "enabled": true
    },
    {
      "id": "ec2-wall-console",
      "x": 58,
      "y": 92,
      "w": 38,
      "h": 78,
      "enabled": true
    },
    {
      "id": "database-left-console",
      "x": 826,
      "y": 68,
      "w": 96,
      "h": 78,
      "enabled": true
    },
    {
      "id": "database-center-console",
      "x": 950,
      "y": 70,
      "w": 126,
      "h": 70,
      "enabled": true
    },
    {
      "id": "database-right-console",
      "x": 1099,
      "y": 68,
      "w": 104,
      "h": 78,
      "enabled": true
    },
    {
      "id": "network-console",
      "x": 1452,
      "y": 170,
      "w": 120,
      "h": 82,
      "enabled": true
    },
    {
      "id": "network-racks",
      "x": 1718,
      "y": 152,
      "w": 112,
      "h": 114,
      "enabled": true
    },
    {
      "id": "network-wall-console",
      "x": 1847,
      "y": 92,
      "w": 40,
      "h": 80,
      "enabled": true
    },
    {
      "id": "security-desks",
      "x": 126,
      "y": 481,
      "w": 465,
      "h": 120,
      "enabled": true
    },
    {
      "id": "security-chair",
      "x": 331,
      "y": 569,
      "w": 48,
      "h": 48,
      "enabled": true
    },
    {
      "id": "security-wall-console",
      "x": 56,
      "y": 629,
      "w": 44,
      "h": 90,
      "enabled": true
    },
    {
      "id": "storage-left-shelf",
      "x": 742,
      "y": 624,
      "w": 132,
      "h": 124,
      "enabled": true
    },
    {
      "id": "storage-right-shelf",
      "x": 1163,
      "y": 624,
      "w": 132,
      "h": 124,
      "enabled": true
    },
    {
      "id": "power-reactor",
      "x": 1454,
      "y": 481,
      "w": 397,
      "h": 134,
      "enabled": true
    },
    {
      "id": "power-wall-console",
      "x": 1845,
      "y": 629,
      "w": 44,
      "h": 90,
      "enabled": true
    },
    {
      "id": "meeting-table-and-chairs",
      "shape": "ellipse",
      "x": 876,
      "y": 226,
      "w": 279,
      "h": 232,
      "enabled": true
    }
  ]
};
