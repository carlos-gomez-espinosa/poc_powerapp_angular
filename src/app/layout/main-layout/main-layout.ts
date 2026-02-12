import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ConfirmationService, MessageService } from 'primeng/api';
import { Header } from '../header/header';
import { Toast } from 'primeng/toast';
import { ConfirmDialog } from 'primeng/confirmdialog';

@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, Header, Toast, ConfirmDialog],
  providers: [MessageService, ConfirmationService],
  template: `
    <div class="app-shell">
      <app-header />
      <main class="main-content">
        <router-outlet />
      </main>
    </div>
    <p-toast position="top-right" />
    <p-confirmdialog />
  `,
  styles: `
    .app-shell {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
    }
    .main-content {
      flex: 1;
      max-width: 1280px;
      width: 100%;
      margin: 0 auto;
      padding: 2rem 1.5rem;
      animation: fadeIn 0.3s ease-out;
    }
    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }
  `,
})
export class MainLayout {}
