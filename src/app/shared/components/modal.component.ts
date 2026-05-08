import { ChangeDetectionStrategy, Component, EventEmitter, Output, input } from '@angular/core';
import { trigger, transition, style, animate } from '@angular/animations';

@Component({
  selector: 'app-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  animations: [
    trigger('backdrop', [
      transition(':enter', [style({ opacity: 0 }), animate('180ms ease-out', style({ opacity: 1 }))]),
      transition(':leave', [animate('140ms ease-in', style({ opacity: 0 }))]),
    ]),
    trigger('panel', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(16px) scale(.96)' }),
        animate('220ms cubic-bezier(.2,.9,.3,1.2)', style({ opacity: 1, transform: 'translateY(0) scale(1)' })),
      ]),
      transition(':leave', [
        animate('150ms ease-in', style({ opacity: 0, transform: 'translateY(8px) scale(.98)' })),
      ]),
    ]),
  ],
  template: `
    <div
      class="fixed inset-0 z-50 modal-backdrop flex items-center justify-center p-4"
      @backdrop
      (click)="onBackdrop($event)"
    >
      <div class="ink-card w-full max-w-md p-6 relative" @panel (click)="$event.stopPropagation()">
        @if (title()) {
          <h2 class="font-display text-2xl gold-text mb-4">{{ title() }}</h2>
        }
        <ng-content />
      </div>
    </div>
  `,
})
export class ModalComponent {
  title = input<string>('');
  @Output() closed = new EventEmitter<void>();

  onBackdrop(_e: MouseEvent) {
    this.closed.emit();
  }
}
