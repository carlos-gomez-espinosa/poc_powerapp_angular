import { Component, inject, signal, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { Button } from 'primeng/button';
import { Dialog } from 'primeng/dialog';
import { InputText } from 'primeng/inputtext';
import { Tag } from 'primeng/tag';
import { ProgressBar } from 'primeng/progressbar';
import { Avatar } from 'primeng/avatar';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ContactStateService } from '../services/contact-state.service';
import { ContactForm } from '../contact-form/contact-form';
import type { Contact, ContactCreateDto, ContactUpdateDto } from '../models/contact.model';

@Component({
  selector: 'app-contact-list',
  imports: [
    FormsModule,
    TableModule,
    Button,
    Dialog,
    InputText,
    Tag,
    ProgressBar,
    Avatar,
    ContactForm,
  ],
  template: `
    <!-- Page header -->
    <div class="page-header">
      <div class="page-header-text">
        <h1 class="page-title">Contacts</h1>
        <p class="page-subtitle">
          Manage your Dataverse contacts
          @if (state.totalCount(); as count) {
            <span class="contact-count">{{ count }}</span>
          }
        </p>
      </div>
      <p-button
        label="New Contact"
        icon="pi pi-plus"
        (click)="openNewDialog()"
        styleClass="btn-new-contact"
      />
    </div>

    @if (state.loading()) {
      <p-progressbar mode="indeterminate" styleClass="loading-bar" />
    }

    <!-- Search bar -->
    <div class="search-bar">
      <div class="search-input-wrap">
        <i class="pi pi-search search-icon"></i>
        <input
          type="text"
          pInputText
          placeholder="Search by name, email, phone, job title or city..."
          [(ngModel)]="searchTerm"
          (keyup.enter)="search()"
          class="search-input"
        />
        @if (searchTerm()) {
          <button class="search-clear" (click)="clearSearch()">
            <i class="pi pi-times"></i>
          </button>
        }
      </div>
    </div>

    @if (state.error(); as error) {
      <div class="error-banner">
        <i class="pi pi-exclamation-circle"></i>
        <span>{{ error }}</span>
      </div>
    }

    <!-- Table -->
    <div class="table-wrap">
      <p-table
        [value]="state.contacts()"
        [paginator]="true"
        [rows]="10"
        [rowsPerPageOptions]="[10, 25, 50]"
        [showCurrentPageReport]="true"
        currentPageReportTemplate="Showing {first} to {last} of {totalRecords}"
        [sortField]="'fullname'"
        [sortOrder]="1"
        [tableStyle]="{ 'min-width': '60rem' }"
      >
        <ng-template #header>
          <tr>
            <th pSortableColumn="fullname" style="width: 22%">
              Name <p-sortIcon field="fullname" />
            </th>
            <th pSortableColumn="emailaddress1" style="width: 22%">
              Email <p-sortIcon field="emailaddress1" />
            </th>
            <th style="width: 14%">Phone</th>
            <th pSortableColumn="jobtitle" style="width: 18%">
              Job Title <p-sortIcon field="jobtitle" />
            </th>
            <th pSortableColumn="address1_city" style="width: 14%">
              City <p-sortIcon field="address1_city" />
            </th>
            <th style="width: 10%; text-align: center">Actions</th>
          </tr>
        </ng-template>
        <ng-template #body let-contact>
          <tr>
            <td>
              <div class="contact-name-cell">
                <p-avatar
                  [label]="getInitials(contact)"
                  shape="circle"
                  size="normal"
                  [style]="{
                    background: getAvatarColor(contact),
                    color: '#fff',
                    'font-family': 'var(--font-display)',
                    'font-size': '0.75rem',
                    'font-weight': '600',
                    width: '34px',
                    height: '34px'
                  }"
                />
                <span class="contact-name">{{ contact.fullname }}</span>
              </div>
            </td>
            <td>
              @if (contact.emailaddress1) {
                <span class="cell-email">{{ contact.emailaddress1 }}</span>
              } @else {
                <span class="cell-empty">&mdash;</span>
              }
            </td>
            <td>
              @if (contact.telephone1) {
                <span>{{ contact.telephone1 }}</span>
              } @else {
                <span class="cell-empty">&mdash;</span>
              }
            </td>
            <td>
              @if (contact.jobtitle) {
                <p-tag [value]="contact.jobtitle" [rounded]="true" severity="secondary" />
              } @else {
                <span class="cell-empty">&mdash;</span>
              }
            </td>
            <td>
              @if (contact.address1_city) {
                <span>{{ contact.address1_city }}</span>
              } @else {
                <span class="cell-empty">&mdash;</span>
              }
            </td>
            <td>
              <div class="action-buttons">
                <button class="action-btn action-btn-edit" (click)="openEditDialog(contact)" title="Edit">
                  <i class="pi pi-pencil"></i>
                </button>
                <button class="action-btn action-btn-delete" (click)="confirmDelete(contact)" title="Delete">
                  <i class="pi pi-trash"></i>
                </button>
              </div>
            </td>
          </tr>
        </ng-template>
        <ng-template #emptymessage>
          <tr>
            <td colspan="6">
              <div class="empty-state">
                @if (state.loading()) {
                  <i class="pi pi-spin pi-spinner empty-icon"></i>
                  <p class="empty-title">Loading contacts...</p>
                } @else {
                  <i class="pi pi-users empty-icon"></i>
                  <p class="empty-title">No contacts found</p>
                  <p class="empty-subtitle">Try adjusting your search or create a new contact.</p>
                }
              </div>
            </td>
          </tr>
        </ng-template>
      </p-table>
    </div>

    <p-dialog
      [(visible)]="dialogVisible"
      [header]="editingContact() ? 'Edit Contact' : 'New Contact'"
      [modal]="true"
      [style]="{ width: '580px' }"
      [breakpoints]="{ '960px': '75vw', '640px': '95vw' }"
    >
      <app-contact-form
        [contact]="editingContact()"
        (saved)="onSave($event)"
        (cancelled)="dialogVisible.set(false)"
      />
    </p-dialog>
  `,
  styles: `
    /* Page header */
    .page-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      margin-bottom: 1.5rem;
    }
    .page-title {
      font-family: var(--font-display);
      font-size: 1.75rem;
      font-weight: 700;
      color: var(--errea-text);
      margin: 0;
      letter-spacing: -0.02em;
    }
    .page-subtitle {
      font-size: 0.9rem;
      color: var(--errea-text-secondary);
      margin: 0.25rem 0 0;
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    .contact-count {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: var(--errea-blue-muted);
      color: var(--errea-blue);
      font-family: var(--font-display);
      font-weight: 600;
      font-size: 0.75rem;
      padding: 0.15rem 0.6rem;
      border-radius: 999px;
    }
    :host ::ng-deep .btn-new-contact {
      background: linear-gradient(135deg, var(--errea-blue) 0%, var(--errea-blue-light) 100%) !important;
      border: none !important;
      box-shadow: 0 4px 14px rgba(5, 0, 255, 0.25) !important;
    }
    :host ::ng-deep .btn-new-contact:hover {
      box-shadow: 0 6px 20px rgba(5, 0, 255, 0.35) !important;
    }

    /* Loading */
    :host ::ng-deep .loading-bar {
      position: fixed;
      top: 67px;
      left: 0;
      right: 0;
      z-index: 99;
      height: 3px !important;
      border-radius: 0 !important;
    }

    /* Search */
    .search-bar {
      margin-bottom: 1.25rem;
    }
    .search-input-wrap {
      position: relative;
      max-width: 480px;
    }
    .search-icon {
      position: absolute;
      left: 0.875rem;
      top: 50%;
      transform: translateY(-50%);
      color: var(--errea-text-secondary);
      font-size: 0.875rem;
      pointer-events: none;
    }
    .search-input {
      width: 100%;
      padding-left: 2.5rem !important;
      padding-right: 2.5rem !important;
      background: var(--errea-surface) !important;
      border: 1px solid var(--errea-border) !important;
    }
    .search-clear {
      position: absolute;
      right: 0.5rem;
      top: 50%;
      transform: translateY(-50%);
      background: none;
      border: none;
      color: var(--errea-text-secondary);
      cursor: pointer;
      width: 28px;
      height: 28px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 6px;
      transition: all 0.15s;
    }
    .search-clear:hover {
      background: var(--errea-raspberry-muted);
      color: var(--errea-raspberry);
    }

    /* Error */
    .error-banner {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.875rem 1.25rem;
      background: var(--errea-raspberry-muted);
      color: var(--errea-raspberry);
      border-radius: var(--errea-radius-sm);
      margin-bottom: 1.25rem;
      font-weight: 500;
      font-size: 0.875rem;
      border-left: 3px solid var(--errea-raspberry);
    }

    /* Table container */
    .table-wrap {
      animation: fadeInUp 0.4s ease-out both;
    }
    @keyframes fadeInUp {
      from { opacity: 0; transform: translateY(8px); }
      to { opacity: 1; transform: translateY(0); }
    }

    /* Contact name cell */
    .contact-name-cell {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }
    .contact-name {
      font-weight: 500;
      color: var(--errea-text);
    }
    .cell-email {
      color: var(--errea-text-secondary);
      font-size: 0.875rem;
    }
    .cell-empty {
      color: #d1d5db;
    }

    /* Action buttons */
    .action-buttons {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.25rem;
    }
    .action-btn {
      width: 34px;
      height: 34px;
      border-radius: 8px;
      border: none;
      background: transparent;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.875rem;
      transition: all 0.15s ease;
    }
    .action-btn-edit {
      color: var(--errea-blue);
    }
    .action-btn-edit:hover {
      background: var(--errea-blue-muted);
    }
    .action-btn-delete {
      color: var(--errea-raspberry);
    }
    .action-btn-delete:hover {
      background: var(--errea-raspberry-muted);
    }

    /* Empty state */
    .empty-state {
      text-align: center;
      padding: 3rem 1rem;
    }
    .empty-icon {
      font-size: 2.5rem;
      color: #d1d5db;
      margin-bottom: 1rem;
    }
    .empty-title {
      font-family: var(--font-display);
      font-weight: 600;
      font-size: 1.1rem;
      color: var(--errea-text);
      margin: 0 0 0.25rem;
    }
    .empty-subtitle {
      color: var(--errea-text-secondary);
      font-size: 0.875rem;
      margin: 0;
    }
  `,
})
export class ContactList implements OnInit {
  protected readonly state = inject(ContactStateService);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly messageService = inject(MessageService);

  protected readonly searchTerm = signal('');
  protected readonly dialogVisible = signal(false);
  protected readonly editingContact = signal<Contact | null>(null);

  private readonly avatarColors = [
    '#0500FF', '#E63462', '#7c79ff', '#ff5a85',
    '#0891b2', '#059669', '#d97706', '#7c3aed',
  ];

  ngOnInit(): void {
    this.state.loadContacts();
  }

  protected getInitials(contact: Contact): string {
    const f = contact.firstname?.charAt(0) ?? '';
    const l = contact.lastname?.charAt(0) ?? '';
    return (f + l).toUpperCase() || '?';
  }

  protected getAvatarColor(contact: Contact): string {
    const name = contact.fullname ?? '';
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return this.avatarColors[Math.abs(hash) % this.avatarColors.length];
  }

  protected openNewDialog(): void {
    this.editingContact.set(null);
    this.dialogVisible.set(true);
  }

  protected openEditDialog(contact: Contact): void {
    this.editingContact.set(contact);
    this.dialogVisible.set(true);
  }

  protected onSave(dto: ContactCreateDto | ContactUpdateDto): void {
    const editing = this.editingContact();
    const operation$ = editing
      ? this.state.updateContact(editing.contactid, dto)
      : this.state.createContact(dto as ContactCreateDto);

    operation$.subscribe((success) => {
      if (success) {
        this.messageService.add({
          severity: 'success',
          summary: editing ? 'Updated' : 'Created',
          detail: `Contact ${editing ? 'updated' : 'created'} successfully`,
        });
        this.dialogVisible.set(false);
      } else {
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: this.state.error() ?? 'Operation failed',
        });
      }
    });
  }

  protected confirmDelete(contact: Contact): void {
    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${contact.fullname}?`,
      header: 'Confirm Delete',
      icon: 'pi pi-exclamation-triangle',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.state.deleteContact(contact.contactid).subscribe((success) => {
          if (success) {
            this.messageService.add({
              severity: 'success',
              summary: 'Deleted',
              detail: 'Contact deleted successfully',
            });
          } else {
            this.messageService.add({
              severity: 'error',
              summary: 'Error',
              detail: this.state.error() ?? 'Delete failed',
            });
          }
        });
      },
    });
  }

  protected search(): void {
    this.state.loadContacts(50, 'fullname asc', this.searchTerm());
  }

  protected clearSearch(): void {
    this.searchTerm.set('');
    this.state.loadContacts();
  }
}
