export type PartType = 'blade' | 'ratchet' | 'bit';

export interface Part {
  id: string;
  type: PartType;
  name: string;
  /** Short form used in combo names, e.g. "F" for Flat. Bits only. */
  abbr?: string;
  /** How many copies of this part we own. 0 = not owned. */
  owned: number;
  /** Added by the user, not part of the built-in catalog. */
  custom?: boolean;
  /**
   * Physical versions of the same part (e.g. colours of a ratchet), each with its own
   * count and photo. If present, `owned` is the sum of the variants. A combo does not
   * store the variant: it only matters in the collection and while crafting.
   */
  variants?: PartVariant[];
}

export interface PartVariant {
  /** Short id, unique within the part. Photo key: `${partId}#${variantId}`. */
  id: string;
  /** Free text, e.g. "rot". */
  label: string;
  owned: number;
}

/** User photo of a part, stored separately so the parts list stays light. */
export interface PartImage {
  partId: string;
  blob: Blob;
  updatedAt: number;
}

export interface Combo {
  id: string;
  /** Optional nickname; otherwise the name is derived from the parts. */
  name?: string;
  bladeId: string;
  ratchetId: string;
  bitId: string;
  favorite: boolean;
  createdAt: number;
}

export interface Arena {
  /** Prefixed with "arena:" so photos can share the image table with parts. */
  id: string;
  name: string;
  createdAt: number;
  /** No longer offered for new times and tournaments; kept for history. */
  archived?: boolean;
}

export interface TimeRun {
  id: string;
  ms: number;
  /** Every time belongs to an arena (older data is assigned to the first one). */
  arenaId: string;
  comboId?: string;
  player?: string;
  createdAt: number;
}

export interface Player {
  id: string;
  name: string;
  comboId?: string;
}

/** One pairing in the bracket. a/b are player ids; null means empty (bye or not decided yet). */
export interface Match {
  a: string | null;
  b: string | null;
  winsA: number;
  winsB: number;
  winner: string | null;
  /** Arena this match is played in (not set for byes). */
  arenaId?: string;
}

/** random = balanced random arena per match; fixed = every match in `arenaId`. */
export type ArenaMode = 'random' | 'fixed';

export interface Tournament {
  id: string;
  name: string;
  winsNeeded: number;
  arenaMode: ArenaMode;
  /** The arena for mode "fixed". */
  arenaId?: string;
  players: Player[];
  /** rounds[0] is the first round; the last round holds the final. */
  rounds: Match[][];
  championId: string | null;
  createdAt: number;
  finishedAt?: number;
}
