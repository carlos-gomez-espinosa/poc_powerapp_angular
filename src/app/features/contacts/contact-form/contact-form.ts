import { Component, signal, input, output, effect } from '@angular/core';
import { form, required, email, FormField } from '@angular/forms/signals';
import { Button } from 'primeng/button';
import type { Contact, ContactCreateDto, ContactUpdateDto } from '../models/contact.model';

interface ContactFormModel {
  firstname: string;
  lastname: string;
  emailaddress1: string;
  telephone1: string;
  jobtitle: string;
  address1_city: string;
  address1_stateorprovince: string;
}

@Component({
  selector: 'app-contact-form',
  imports: [FormField, Button],
  template: `
    <form (submit)="onSubmit($event)" class="contact-form">
      <div class="form-grid">
        <div class="form-field">
          <label for="firstname" class="form-label">
            First Name <span class="required">*</span>
          </label>
          <input
            id="firstname"
            type="text"
            [formField]="contactForm.firstname"
            class="form-input"
            placeholder="John"
          />
          @if (contactForm.firstname().touched() && contactForm.firstname().invalid()) {
            <span class="form-error">
              <i class="pi pi-exclamation-circle"></i> First name is required
            </span>
          }
        </div>

        <div class="form-field">
          <label for="lastname" class="form-label">
            Last Name <span class="required">*</span>
          </label>
          <input
            id="lastname"
            type="text"
            [formField]="contactForm.lastname"
            class="form-input"
            placeholder="Doe"
          />
          @if (contactForm.lastname().touched() && contactForm.lastname().invalid()) {
            <span class="form-error">
              <i class="pi pi-exclamation-circle"></i> Last name is required
            </span>
          }
        </div>

        <div class="form-field">
          <label for="emailaddress1" class="form-label">
            <i class="pi pi-envelope form-label-icon"></i> Email
          </label>
          <input
            id="emailaddress1"
            type="email"
            [formField]="contactForm.emailaddress1"
            class="form-input"
            placeholder="john.doe@company.com"
          />
          @if (contactForm.emailaddress1().touched() && contactForm.emailaddress1().invalid()) {
            <span class="form-error">
              <i class="pi pi-exclamation-circle"></i> Please enter a valid email
            </span>
          }
        </div>

        <div class="form-field">
          <label for="telephone1" class="form-label">
            <i class="pi pi-phone form-label-icon"></i> Phone
          </label>
          <input
            id="telephone1"
            type="tel"
            [formField]="contactForm.telephone1"
            class="form-input"
            placeholder="+1 (555) 000-0000"
          />
        </div>

        <div class="form-field">
          <label for="jobtitle" class="form-label">
            <i class="pi pi-briefcase form-label-icon"></i> Job Title
          </label>
          <input
            id="jobtitle"
            type="text"
            [formField]="contactForm.jobtitle"
            class="form-input"
            placeholder="Software Engineer"
          />
        </div>

        <div class="form-field">
          <label for="address1_city" class="form-label">
            <i class="pi pi-map-marker form-label-icon"></i> City
          </label>
          <input
            id="address1_city"
            type="text"
            [formField]="contactForm.address1_city"
            class="form-input"
            placeholder="Madrid"
          />
        </div>

        <div class="form-field form-field-full">
          <label for="address1_stateorprovince" class="form-label">
            State / Province
          </label>
          <input
            id="address1_stateorprovince"
            type="text"
            [formField]="contactForm.address1_stateorprovince"
            class="form-input"
            placeholder="Comunidad de Madrid"
          />
        </div>
      </div>

      <div class="form-actions">
        <p-button
          label="Cancel"
          severity="secondary"
          [outlined]="true"
          icon="pi pi-times"
          (click)="cancelled.emit()"
        />
        <p-button
          label="Save Contact"
          icon="pi pi-check"
          type="submit"
          [disabled]="contactForm().invalid()"
          styleClass="btn-save"
        />
      </div>
    </form>
  `,
  styles: `
    .contact-form {
      padding-top: 0.5rem;
    }
    .form-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1.25rem;
    }
    .form-field-full {
      grid-column: 1 / -1;
    }
    .form-label {
      display: flex;
      align-items: center;
      gap: 0.375rem;
      font-family: var(--font-display);
      font-weight: 500;
      font-size: 0.8rem;
      color: var(--errea-text-secondary);
      margin-bottom: 0.375rem;
      letter-spacing: 0.01em;
    }
    .form-label-icon {
      font-size: 0.75rem;
      opacity: 0.7;
    }
    .required {
      color: var(--errea-raspberry);
      font-weight: 600;
    }
    .form-input {
      width: 100%;
      padding: 0.625rem 0.875rem;
      font-family: var(--font-body);
      font-size: 0.9rem;
      color: var(--errea-text);
      border: 1px solid var(--errea-border);
      border-radius: 8px;
      background: var(--errea-surface);
      outline: none;
      transition: all 0.2s ease;
    }
    .form-input::placeholder {
      color: #c4c8cf;
    }
    .form-input:focus {
      border-color: var(--errea-blue);
      box-shadow: 0 0 0 3px var(--errea-blue-muted);
    }
    .form-error {
      display: flex;
      align-items: center;
      gap: 0.375rem;
      margin-top: 0.375rem;
      font-size: 0.78rem;
      color: var(--errea-raspberry);
      font-weight: 500;
    }
    .form-error i {
      font-size: 0.7rem;
    }
    .form-actions {
      display: flex;
      justify-content: flex-end;
      gap: 0.75rem;
      margin-top: 2rem;
      padding-top: 1.25rem;
      border-top: 1px solid var(--errea-border-light);
    }
    :host ::ng-deep .btn-save {
      background: linear-gradient(135deg, var(--errea-blue) 0%, var(--errea-blue-light) 100%) !important;
      border: none !important;
    }
  `,
})
export class ContactForm {
  readonly contact = input<Contact | null>(null);
  readonly saved = output<ContactCreateDto | ContactUpdateDto>();
  readonly cancelled = output<void>();

  protected readonly model = signal<ContactFormModel>({
    firstname: '',
    lastname: '',
    emailaddress1: '',
    telephone1: '',
    jobtitle: '',
    address1_city: '',
    address1_stateorprovince: '',
  });

  protected readonly contactForm = form(this.model, (contact) => {
    required(contact.firstname);
    required(contact.lastname);
    email(contact.emailaddress1);
  });

  constructor() {
    effect(() => {
      const c = this.contact();
      if (c) {
        this.model.set({
          firstname: c.firstname ?? '',
          lastname: c.lastname ?? '',
          emailaddress1: c.emailaddress1 ?? '',
          telephone1: c.telephone1 ?? '',
          jobtitle: c.jobtitle ?? '',
          address1_city: c.address1_city ?? '',
          address1_stateorprovince: c.address1_stateorprovince ?? '',
        });
      }
    });
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    if (this.contactForm().valid()) {
      const value = this.model();
      const dto: ContactCreateDto = {
        firstname: value.firstname,
        lastname: value.lastname,
        ...(value.emailaddress1 && { emailaddress1: value.emailaddress1 }),
        ...(value.telephone1 && { telephone1: value.telephone1 }),
        ...(value.jobtitle && { jobtitle: value.jobtitle }),
        ...(value.address1_city && { address1_city: value.address1_city }),
        ...(value.address1_stateorprovince && {
          address1_stateorprovince: value.address1_stateorprovince,
        }),
      };
      this.saved.emit(dto);
    }
  }
}
