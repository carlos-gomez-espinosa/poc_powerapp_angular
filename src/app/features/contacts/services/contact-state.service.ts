import { Injectable, inject, signal, computed, linkedSignal } from '@angular/core';
import { Observable, tap, map, catchError, of } from 'rxjs';
import { ContactService } from './contact.service';
import type { Contact, ContactCreateDto, ContactUpdateDto } from '../models/contact.model';

@Injectable({ providedIn: 'root' })
export class ContactStateService {
  private readonly contactService = inject(ContactService);

  private readonly _contacts = signal<Contact[]>([]);
  private readonly _totalCount = signal(0);
  private readonly _loading = signal(false);
  private readonly _error = signal<string | null>(null);

  readonly contacts = this._contacts.asReadonly();
  readonly totalCount = this._totalCount.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();

  readonly hasContacts = computed(() => this._contacts().length > 0);
  readonly isEmpty = computed(() => !this._loading() && this._contacts().length === 0);

  readonly selectedContact = linkedSignal<Contact[], Contact | null>({
    source: this._contacts,
    computation: () => null,
  });

  loadContacts(top = 50, orderBy = 'fullname asc', searchTerm?: string): void {
    this._loading.set(true);
    this._error.set(null);

    this.contactService.getContacts(top, orderBy, searchTerm).subscribe({
      next: (response) => {
        this._contacts.set(response.value);
        this._totalCount.set(response['@odata.count'] ?? response.value.length);
        this._loading.set(false);
      },
      error: (err) => {
        this._error.set(this.extractError(err, 'Failed to load contacts'));
        this._loading.set(false);
      },
    });
  }

  createContact(dto: ContactCreateDto): Observable<boolean> {
    this._loading.set(true);
    this._error.set(null);

    return this.contactService.createContact(dto).pipe(
      tap(() => this.loadContacts()),
      map(() => true),
      catchError((err) => {
        this._error.set(this.extractError(err, 'Failed to create contact'));
        this._loading.set(false);
        return of(false);
      }),
    );
  }

  updateContact(id: string, dto: ContactUpdateDto): Observable<boolean> {
    this._loading.set(true);
    this._error.set(null);

    return this.contactService.updateContact(id, dto).pipe(
      tap(() => this.loadContacts()),
      map(() => true),
      catchError((err) => {
        this._error.set(this.extractError(err, 'Failed to update contact'));
        this._loading.set(false);
        return of(false);
      }),
    );
  }

  deleteContact(id: string): Observable<boolean> {
    this._loading.set(true);
    this._error.set(null);

    return this.contactService.deleteContact(id).pipe(
      tap(() => this.loadContacts()),
      map(() => true),
      catchError((err) => {
        this._error.set(this.extractError(err, 'Failed to delete contact'));
        this._loading.set(false);
        return of(false);
      }),
    );
  }

  private extractError(err: any, fallback: string): string {
    // OData error format
    const odataMsg = err?.error?.error?.message;
    if (odataMsg) return odataMsg;

    // Standard HTTP error
    const httpMsg = err?.message || err?.statusText;
    if (httpMsg) return `${fallback}: ${httpMsg}`;

    return fallback;
  }
}
