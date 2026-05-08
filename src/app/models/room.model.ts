export type RoomStatus = 'waiting' | 'playing' | 'ended';

export interface Room {
  id: string;
  code: string;
  host_id: string;
  name: string;
  initial_chips: number;
  status: RoomStatus;
  allow_rebuy: boolean;
  created_at: string;
}
