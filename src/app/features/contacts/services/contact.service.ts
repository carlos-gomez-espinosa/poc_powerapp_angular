import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import type { Contact, ContactCreateDto, ContactUpdateDto } from '../models/contact.model';
import type { ODataCollectionResponse } from '../../../core/models/odata-response.model';

@Injectable({ providedIn: 'root' })
export class ContactService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl =
    `${environment.dataverse.baseUrl}/api/data/${environment.dataverse.apiVersion}/contacts`;

  private readonly selectFields = [
    'contactid',
    'firstname',
    'lastname',
    'fullname',
    'emailaddress1',
    'telephone1',
    'jobtitle',
    'address1_city',
    'address1_stateorprovince',
    'createdon',
    'modifiedon',
  ].join(',');

  getContacts(
    top = 50,
    orderBy = 'fullname asc',
    searchTerm?: string
  ): Observable<ODataCollectionResponse<Contact>> {
    let params = new HttpParams()
      .set('$select', this.selectFields)
      .set('$orderby', orderBy)
      .set('$count', 'true')
      .set('$top', top.toString());

    if (searchTerm?.trim()) {
      params = params.set('$filter', this.buildSearchFilter(searchTerm.trim()));
    }

    return this.http.get<ODataCollectionResponse<Contact>>(this.baseUrl, { params });
  }

  getContact(id: string): Observable<Contact> {
    const params = new HttpParams().set('$select', this.selectFields);
    return this.http.get<Contact>(`${this.baseUrl}(${id})`, { params });
  }

  createContact(dto: ContactCreateDto): Observable<Contact> {
    return this.http.post<Contact>(this.baseUrl, dto);
  }

  updateContact(id: string, dto: ContactUpdateDto): Observable<Contact> {
    return this.http.patch<Contact>(`${this.baseUrl}(${id})`, dto);
  }

  deleteContact(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}(${id})`);
  }

  private buildSearchFilter(term: string): string {
    const escaped = term.replace(/'/g, "''");
    return [
      `contains(fullname,'${escaped}')`,
      `contains(emailaddress1,'${escaped}')`,
      `contains(telephone1,'${escaped}')`,
      `contains(jobtitle,'${escaped}')`,
      `contains(address1_city,'${escaped}')`,
    ].join(' or ');
  }
}
