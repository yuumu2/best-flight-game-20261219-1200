export const sectors = [
  {
    id: 'shelf',
    name: 'Skerry Shelf',
    pressure: 1018,
    falling: 0.13,
    wind: 5,
    bearing: 270,
    rocks: ['#435b64', '#60747a', '#81908d'],
    water: '#173240',
    dispatchFrequency: '122.4',
    runway: 'Kestrel Narrows Aerodrome',
    runwayLength: 770,
    landmarks: [
      {
        name: 'Kestrel Narrows Aerodrome',
        kind: 'runway',
      },
      {
        name: 'Gannet Rock Light',
        kind: 'lighthouse',
      },
      {
        name: 'Wreck of Helga',
        kind: 'wreck',
      },
      {
        name: 'Trawler Ingrid',
        kind: 'working vessel',
      },
    ],
  },
  {
    id: 'fjords',
    name: 'Iron Fjords',
    pressure: 1001,
    falling: 0.19,
    wind: 8,
    bearing: 270,
    rocks: ['#384a59', '#526672', '#79878b'],
    water: '#182e3a',
    dispatchFrequency: '122.7',
    runway: 'Valkyrie Cliff Strip RWY 27',
    runwayLength: 730,
    landmarks: [
      {
        name: 'Valkyrie Cliff Strip RWY 27',
        kind: 'runway',
      },
      {
        name: 'Blackglass Tarn',
        kind: 'lake',
      },
      {
        name: 'Anvil Ledge',
        kind: 'ledge',
      },
      {
        name: 'Watchtower Pump Rig',
        kind: 'rig',
      },
      {
        name: 'Rig Sigrid Service Pad',
        kind: 'rig',
      },
    ],
  },
  {
    id: 'rigline',
    name: 'Pack-Ice Rigline',
    pressure: 984,
    falling: 0.24,
    wind: 12,
    bearing: 270,
    rocks: ['#405766', '#697e8d', '#a3b5bd'],
    water: '#203c4b',
    dispatchFrequency: '123.1',
    runway: 'Frostcap Service Strip',
    runwayLength: 690,
    landmarks: [
      {
        name: 'Rig Borealis-7',
        kind: 'rig',
      },
      {
        name: 'Narwhal Leads',
        kind: 'ice',
      },
      {
        name: 'Frostcap Service Strip',
        kind: 'runway',
      },
      {
        name: 'Whaleback Skerry',
        kind: 'skerry',
      },
    ],
  },
];
