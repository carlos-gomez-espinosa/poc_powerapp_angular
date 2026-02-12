export interface Contact {
  contactid: string;
  firstname: string | null;
  lastname: string | null;
  fullname: string | null;
  emailaddress1: string | null;
  telephone1: string | null;
  jobtitle: string | null;
  address1_city: string | null;
  address1_stateorprovince: string | null;
  createdon: string;
  modifiedon: string;
}

export interface ContactCreateDto {
  firstname: string;
  lastname: string;
  emailaddress1?: string;
  telephone1?: string;
  jobtitle?: string;
  address1_city?: string;
  address1_stateorprovince?: string;
}

export interface ContactUpdateDto extends Partial<ContactCreateDto> {}
