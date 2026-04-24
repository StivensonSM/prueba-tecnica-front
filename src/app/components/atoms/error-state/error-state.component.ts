import { Component, input } from '@angular/core';

@Component({
  selector: 'app-error-state',
  template: `
    <div class="error-state" role="alert" aria-live="assertive">
      <span class="error-state__icon" aria-hidden="true">&#9888;</span>
      <p class="error-state__message">{{ message() }}</p>
    </div>
  `,
  styles: [`
    .error-state {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      padding: 0.75rem 1rem;
      background: #fff5f5;
      border: 1px solid #fed7d7;
      border-radius: 8px;
      color: #c53030;
      font-size: 0.875rem;
    }
    .error-state__icon { font-size: 1.1rem; }
    .error-state__message { margin: 0; }
  `],
})
export class ErrorStateComponent {
  message = input('Something went wrong. Please try again.');
}
