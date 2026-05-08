export type HandStatus = 'active' | 'completed';
export type RoundName = 'preflop' | 'flop' | 'turn' | 'river' | 'showdown';

export const ROUND_ORDER: RoundName[] = ['preflop', 'flop', 'turn', 'river'];
export const ROUND_LABELS: Record<RoundName, string> = {
  preflop: 'Pre-flop',
  flop: 'Flop',
  turn: 'Turn',
  river: 'River',
  showdown: 'Showdown',
};

export interface Hand {
  id: string;
  room_id: string;
  hand_number: number;
  pot: number;
  status: HandStatus;
  current_round: RoundName;
  /** Legacy: holds the FIRST winner when split. Use `winner_ids` for the full set. */
  winner_id: string | null;
  winner_ids: string[];
  started_at: string;
  ended_at: string | null;
}
