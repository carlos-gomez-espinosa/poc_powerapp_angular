import { Component } from '@angular/core';

@Component({
  selector: 'app-login-failed',
  template: `
    <div class="flex flex-col items-center justify-center min-h-[60vh]">
      <i class="pi pi-exclamation-triangle text-6xl text-orange-500 mb-4"></i>
      <h2 class="text-2xl font-bold mb-2">Login Failed</h2>
      <p class="text-gray-600">
        Authentication was unsuccessful. Please try again or contact your administrator.
      </p>
    </div>
  `,
})
export class LoginFailed {}
