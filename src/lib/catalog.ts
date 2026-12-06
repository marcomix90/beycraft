import type { PartType } from './types';

export interface CatalogEntry {
  id: string;
  type: PartType;
  name: string;
  abbr?: string;
}

// Built-in Beyblade X parts (Takara Tomy names). Missing parts can be added in the app.
// IDs must stay stable: saved combos refer to them.

const blades = [
  'Dran Sword', 'Hells Scythe', 'Wizard Arrow', 'Knight Shield', 'Knight Lance',
  'Shark Edge', 'Leon Claw', 'Viper Tail', 'Rhino Horn', 'Dran Dagger',
  'Hells Chain', 'Phoenix Wing', 'Wyvern Gale', 'Unicorn Sting', 'Sphinx Cowl',
  'Tyranno Beat', 'Weiss Tiger', 'Cobalt Dragoon', 'Black Shell', 'Crimson Garuda',
  'Talon Ptera', 'Roar Tyranno', 'Savage Bear', 'Bite Croc', 'Knife Shinobi',
  'Tricera Press', 'Samurai Saber', 'Phoenix Feather', 'Dran Buster', 'Hells Hammer',
  'Wizard Rod', 'Shinobi Shadow', 'Leon Crest', 'Phoenix Rudder', 'Silver Wolf',
  'Samurai Calibur', 'Knight Mail', 'Impact Drake', 'Ghost Circle', 'Golem Rock',
  'Scorpio Spear', 'Shelter Drake', 'Aero Pegasus', 'Gill Shark', 'Yell Kong',
  'Meteor Dragoon', 'Mummy Curse', 'Croc Crunch',
];

const ratchets = [
  '0-70', '0-80', '1-60', '1-70', '1-80', '2-60', '2-70', '2-80',
  '3-60', '3-70', '3-80', '3-85', '4-50', '4-55', '4-60', '4-70', '4-80',
  '5-60', '5-70', '5-80', '6-60', '6-70', '6-80', '7-55', '7-60', '7-70', '7-80',
  '9-60', '9-65', '9-70', '9-80', 'M-85',
];

const bits: [string, string][] = [
  ['Flat', 'F'], ['Low Flat', 'LF'], ['Gear Flat', 'GF'], ['Under Flat', 'UF'],
  ['Ball', 'B'], ['Gear Ball', 'GB'], ['Disk Ball', 'DB'], ['Free Ball', 'FB'],
  ['Taper', 'T'], ['High Taper', 'HT'],
  ['Needle', 'N'], ['High Needle', 'HN'], ['Gear Needle', 'GN'], ['Metal Needle', 'MN'], ['Under Needle', 'UN'],
  ['Point', 'P'], ['Gear Point', 'GP'], ['Trans Point', 'TP'],
  ['Orb', 'O'], ['Low Orb', 'LO'],
  ['Spike', 'S'], ['Bound Spike', 'BS'],
  ['Rush', 'R'], ['Low Rush', 'LR'], ['Rubber Accel', 'RA'], ['Accel', 'A'],
  ['Hexa', 'H'], ['Quake', 'Q'], ['Cyclone', 'C'], ['Dot', 'D'], ['Glide', 'G'],
  ['Level', 'L'], ['Elevate', 'E'], ['Unite', 'U'], ['Kick', 'K'], ['Vortex', 'V'],
  ['Wedge', 'W'], ['Merge', 'M'], ['Zap', 'Z'], ['Jolt', 'J'], ['Ignition', 'I'],
];

export const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

export const CATALOG: CatalogEntry[] = [
  ...blades.map((name) => ({ id: `blade:${slug(name)}`, type: 'blade' as const, name })),
  ...ratchets.map((name) => ({ id: `ratchet:${slug(name)}`, type: 'ratchet' as const, name })),
  ...bits.map(([name, abbr]) => ({ id: `bit:${slug(name)}`, type: 'bit' as const, name, abbr })),
];
