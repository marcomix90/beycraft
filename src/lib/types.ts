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

export interface TimeRun {
  id: string;
  ms: number;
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
}

export interface Tournament {
  id: string;
  name: string;
  winsNeeded: number;
  players: Player[];
  /** rounds[0] is the first round; the last round holds the final. */
  rounds: Match[][];
  championId: string | null;
  createdAt: number;
  finishedAt?: number;
}
