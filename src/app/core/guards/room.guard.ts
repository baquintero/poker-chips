import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { RoomService } from '../services/room.service';
import { AuthService } from '../services/auth.service';
import { RealtimeService } from '../services/realtime.service';

export const roomGuard: CanActivateFn = async (route) => {
  const roomId = route.paramMap.get('id');
  const router = inject(Router);
  if (!roomId) return router.createUrlTree(['/']);

  const auth = inject(AuthService);
  const rooms = inject(RoomService);
  const realtime = inject(RealtimeService);

  try {
    await auth.ensureSession();
    if (rooms.room()?.id !== roomId) {
      await rooms.loadRoom(roomId);
    }
    if (!rooms.room()) return router.createUrlTree(['/']);
    realtime.attach(roomId);
    return true;
  } catch {
    return router.createUrlTree(['/']);
  }
};
