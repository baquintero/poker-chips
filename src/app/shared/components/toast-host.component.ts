import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ToastService } from '../../core/services/toast.service';
import { trigger, transition, style, animate } from '@angular/animations';

@Component({
  selector: 'app-toast-host',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  animations: [
    trigger('toast', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(-20px) scale(.95)' }),
        animate('220ms cubic-bezier(.2,.9,.3,1.2)', style({ opacity: 1, transform: 'translateY(0) scale(1)' })),
      ]),
      transition(':leave', [
        animate('160ms ease-in', style({ opacity: 0, transform: 'translateY(-12px)' })),
      ]),
    ]),
  ],
  template: `
    <div class="fixed top-4 left-1/2 -translate-x-1/2 z-[60] flex flex-col gap-2 pointer-events-none">
      @for (t of toasts.toasts(); track t.id) {
        <div
          class="toast pointer-events-auto"
          [class.error]="t.kind === 'error'"
          [class.success]="t.kind === 'success'"
          @toast
          (click)="toasts.dismiss(t.id)"
        >{{ t.message }}</div>
      }
    </div>
  `,
})
export class ToastHostComponent {
  protected toasts = inject(ToastService);
}
