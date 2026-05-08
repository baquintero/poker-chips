import { RoundName } from './hand.model';

export type BetAction = 'bet' | 'call' | 'raise' | 'check' | 'fold';

export interface Bet {
  id: string;
  hand_id: string;
  player_id: string;
  amount: number;
  action: BetAction;
  round: RoundName;
  created_at: string;
}
