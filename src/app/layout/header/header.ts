import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Button } from 'primeng/button';
import { Avatar } from 'primeng/avatar';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive, Button, Avatar],
  template: `
    <header class="header">
      <div class="header-inner">
        <div class="header-left">
          <div class="brand">
            <div class="brand-icon">
              <i class="pi pi-th-large"></i>
            </div>
            <div class="brand-text">
              <span class="brand-name">Contacts</span>
              <span class="brand-sub">Dataverse Hub</span>
            </div>
          </div>
          <nav class="nav-links">
            <a routerLink="/contacts" routerLinkActive="active" class="nav-link">
              <i class="pi pi-users"></i>
              Contacts
            </a>
          </nav>
        </div>
        <div class="header-right">
          @if (authService.isLoggedIn()) {
            <div class="user-section">
              <p-avatar
                [label]="authService.displayName().charAt(0).toUpperCase()"
                shape="circle"
                size="normal"
                styleClass="user-avatar"
              />
              <span class="user-name">{{ authService.displayName() }}</span>
              <p-button
                icon="pi pi-sign-out"
                severity="secondary"
                [text]="true"
                [rounded]="true"
                (click)="authService.logout()"
              />
            </div>
          } @else {
            <p-button
              label="Sign In"
              icon="pi pi-sign-in"
              (click)="authService.login()"
            />
          }
        </div>
      </div>
      <div class="header-accent"></div>
    </header>
  `,
  styles: `
    .header {
      background: #ffffff;
      position: sticky;
      top: 0;
      z-index: 100;
      box-shadow: 0 1px 3px rgba(0,0,0,0.04);
    }
    .header-inner {
      max-width: 1280px;
      margin: 0 auto;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 1.5rem;
      height: 64px;
    }
    .header-accent {
      height: 3px;
      background: linear-gradient(90deg, var(--errea-blue) 0%, var(--errea-raspberry) 100%);
    }
    .header-left {
      display: flex;
      align-items: center;
      gap: 2.5rem;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }
    .brand-icon {
      width: 36px;
      height: 36px;
      border-radius: 10px;
      background: linear-gradient(135deg, var(--errea-blue) 0%, var(--errea-blue-light) 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-size: 1rem;
    }
    .brand-text {
      display: flex;
      flex-direction: column;
      line-height: 1.2;
    }
    .brand-name {
      font-family: var(--font-display);
      font-weight: 700;
      font-size: 1.1rem;
      color: var(--errea-text);
    }
    .brand-sub {
      font-family: var(--font-display);
      font-size: 0.7rem;
      font-weight: 500;
      color: var(--errea-text-secondary);
      letter-spacing: 0.02em;
    }
    .nav-links {
      display: flex;
      gap: 0.25rem;
    }
    .nav-link {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.5rem 1rem;
      font-family: var(--font-display);
      font-weight: 500;
      font-size: 0.875rem;
      color: var(--errea-text-secondary);
      text-decoration: none;
      border-radius: 8px;
      transition: all 0.2s ease;
    }
    .nav-link:hover {
      color: var(--errea-blue);
      background: var(--errea-blue-muted);
    }
    .nav-link.active {
      color: var(--errea-blue);
      background: var(--errea-blue-muted);
    }
    .header-right {
      display: flex;
      align-items: center;
    }
    .user-section {
      display: flex;
      align-items: center;
      gap: 0.625rem;
    }
    .user-name {
      font-family: var(--font-display);
      font-weight: 500;
      font-size: 0.875rem;
      color: var(--errea-text);
    }
    :host ::ng-deep .user-avatar {
      background: linear-gradient(135deg, var(--errea-raspberry) 0%, var(--errea-raspberry-light) 100%) !important;
      color: white !important;
      font-size: 0.85rem !important;
    }
  `,
})
export class Header {
  protected readonly authService = inject(AuthService);
}
