export const refits = [
  {
    name: 'Auxiliary Cell',
    icon: 'cell',
    price: 390,
    changes: { mass: 31, capacity: 43 },
  },
  {
    name: 'Alloy Drum',
    icon: 'drum',
    price: 440,
    changes: { mass: -24, capacity: -9, winch: 700 },
  },
  {
    name: 'Short-Field Shoes',
    icon: 'gear',
    price: 365,
    changes: { mass: 21, capacity: -8, brake: 1.7, gear: 1.2 },
  },
  {
    name: 'Long Range Cell',
    icon: 'cell',
    price: 460,
    changes: { mass: 45, capacity: 64, handling: -0.08 },
  },
  {
    name: 'Cold-Wind Spool',
    icon: 'drum',
    price: 510,
    changes: { mass: 38, capacity: -12, winch: 1250 },
  },
  {
    name: 'Fabric Controls',
    icon: 'wing',
    price: 360,
    changes: { mass: -37, capacity: -17, handling: 0.16 },
  },
  {
    name: 'Clip-Tip Wing',
    icon: 'wing',
    price: 420,
    changes: { mass: -29, capacity: -24, handling: 0.24, stall: 2 },
  },
  {
    name: 'Feathering Prop',
    icon: 'prop',
    price: 460,
    changes: { mass: 11, capacity: -5, thrust: 510, burn: -0.025 },
  },
  {
    name: 'Tundra Struts',
    icon: 'gear',
    price: 400,
    changes: { mass: 49, capacity: -11, gear: 2.1 },
  },
  {
    name: 'Crossfeed Tank',
    icon: 'cell',
    price: 420,
    changes: { mass: 26, capacity: 36, burn: -0.014 },
  },
  {
    name: 'Heavy Recovery Drum',
    icon: 'drum',
    price: 550,
    changes: { mass: 52, capacity: -19, winch: 1700 },
  },
  {
    name: 'Magnesium Hub',
    icon: 'prop',
    price: 490,
    changes: { mass: -32, capacity: -10, thrust: 330 },
  },
];

export const feats = [
  {
    name: 'Brass Thread',
    test: (r) => r.delivered && r.kind === 'drop',
  },
  {
    name: 'Hook of the North',
    test: (r) => r.kind === 'snatch' && r.delivered,
  },
  {
    name: 'Water Carrier',
    test: (r) => r.kind === 'scoop' && r.delivered,
  },
  {
    name: 'On the Numbers',
    test: (r) => r.grade === 'S',
  },
  {
    name: 'Dry Cuffs',
    test: (r) => r.peak < 0.45 && r.delivered,
  },
  {
    name: 'Wire Singer',
    test: (r) => r.peak > 0.75 && !r.snapped && r.delivered,
  },
  {
    name: 'Dead Reckoning',
    test: (r) => r.fuel < 12 && r.grade !== 'F',
  },
  {
    name: 'Second Circuit',
    test: (r) => r.goArounds > 0 && r.grade !== 'F',
  },
  {
    name: 'White Weather',
    test: (r) => r.pressure < 981 && r.delivered,
  },
  {
    name: 'Twin Time',
    test: (r) => r.aircraft === 'skua' && r.delivered,
  },
  {
    name: 'Straight Tracks',
    test: (r) => r.offset < 4 && r.grade !== 'F',
  },
  {
    name: 'Lift Home',
    test: (r) => r.completed >= 6,
  },
];

export const radioCards = [
  {
    title: 'Beyond the headland',
    options: [
      {
        name: 'Take the dispatch ballast',
        credits: 125,
        mass: 45,
        fuel: -3,
        pressure: -4,
      },
      {
        name: 'Buy the lee corridor',
        credits: -80,
        mass: -25,
        fuel: 0,
        pressure: 3,
        alternate: true,
      },
    ],
  },
  {
    title: 'Return through the narrows',
    options: [
      {
        name: 'Accept the weather supplement',
        credits: 155,
        mass: 35,
        fuel: -4,
        pressure: -5,
      },
      {
        name: 'Request the wind report',
        credits: -65,
        mass: -30,
        fuel: -1,
        pressure: 4,
      },
    ],
  },
];

export const radio = {
  launch: 'Maren Lind · Freight is cleared. Keep the load out of the swell.',
  transit: 'Maren Lind · You are at the work gate. I have two routes for you.',
  payout: 'Maren Lind · Pay out the wire. Keep an eye on the gust strip.',
  latch: 'Maren Lind · Load is on. Climb smoothly and bring the wire in.',
  dip: 'Maren Lind · Bucket is full. Climb toward the fire.',
  drop: 'Maren Lind · Good release. The deck crew has it.',
  recovery: 'Maren Lind · Runway bearing two-seven-zero. Mind the crosswind.',
  jettison: 'Maren Lind · Load written off. Base pay stands. Bring her home.',
  snap: 'Maren Lind · Cable parted. Fly the recovery approach.',
  touchdown: 'Maren Lind · Wheels down. Hold the centreline and brake.',
  goAround: 'Maren Lind · Go around approved. Rejoin the approach.',
  emergency: 'Maren Lind · Kestrel will patch the airframe and issue reserve fuel.',
  circuit: 'Maren Lind · Work site is astern. I’ll vector you back for another pass.',
  stowed: 'Maren Lind · Wire is housed. Keep the nose steady into the flare.',
  miss: 'Maren Lind · Clear the deck and come around again. The ring is still open.',
};
