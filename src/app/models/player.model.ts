export interface Player {
  id: string;
  room_id: string;
  user_id: string;
  display_name: string;
  chips: number;
  seat_number: number;
  is_host: boolean;
  is_eliminated: boolean;
  rebuy_count: number;
  joined_at: string;
}
