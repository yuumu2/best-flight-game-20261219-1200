export const aircraft = [
  {
    id: 'kelpie',
    name: 'Kelpie',
    registry: 'NR-074',
    description: 'Single-prop light utility',
    engines: 1,
    mass: 1240,
    thrust: 5250,
    handling: 1.18,
    capacity: 135,
    burn: 0.265,
    stall: 26,
    lift: 0.77,
    drag: 2.03,
    brake: 4.7,
    winch: 5800,
    cargoLimit: 390,
    gear: 5.4,
    trimSpeed: 38,
    groundSpan: 28,
    liftReserve: 3.2,
  },
  {
    id: 'skua',
    name: 'Skua',
    registry: 'NR-206',
    description: 'Twin-prop heavy hauler',
    engines: 2,
    mass: 2190,
    thrust: 8900,
    handling: 0.82,
    capacity: 220,
    burn: 0.415,
    stall: 30,
    lift: 1.14,
    drag: 2.55,
    brake: 5.7,
    winch: 8800,
    cargoLimit: 630,
    gear: 6.3,
    trimSpeed: 42,
    groundSpan: 33,
    liftReserve: 3.7,
  },
];

export function configureAircraft(base, refit) {
  const changes = refit?.changes ?? {};
  const configured = { ...base };
  for (const [key, amount] of Object.entries(changes)) {
    configured[key] += amount;
  }
  return configured;
}
