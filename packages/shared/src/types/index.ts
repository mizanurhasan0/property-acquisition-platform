import type {
  ContactMessageStatus,
  AdminRole,
  ContactMethod,
  LeadActivityAction,
  LeadSource,
  LeadStatus,
  OwnerType,
  PropertyCondition,
  PropertyType,
  UploadKind,
} from "../constants";

export interface LeadFileDto {
  url: string;
  publicId: string;
  kind: UploadKind;
  originalName: string;
  mimeType: string;
  size: number;
}
export interface LeadNoteDto {
  _id: string;
  text: string;
  isFollowUp: boolean;
  authorName: string;
  createdAt: string;
}
export interface StatusHistoryDto {
  from: LeadStatus | null;
  to: LeadStatus;
  changedBy: string;
  note?: string;
  at: string;
}

export interface LeadDto {
  _id: string;
  leadNumber: string;
  status: LeadStatus;
  source: LeadSource;
  property: {
    type: PropertyType;
    address: {
      street: string;
      houseNumber: string;
      postalCode: string;
      city: string;
      country: string;
    };
    livingArea: number;
    unitCount: number;
    constructionYear: number;
    condition: PropertyCondition;
    description?: string;
  };
  rental: {
    isRented: boolean;
    tenantCount?: number;
    monthlyRent?: number;
    agreementInformation?: string;
  };
  owner: {
    type: OwnerType;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    preferredContactMethod: ContactMethod;
  };
  message?: string;
  files: LeadFileDto[];
  notes: LeadNoteDto[];
  consents: { privacyAccepted: boolean; marketingAccepted: boolean; acceptedAt: string };
  statusHistory: StatusHistoryDto[];
  createdAt: string;
  updatedAt: string;
}
export type LeadListItemDto = Pick<LeadDto, "_id" | "leadNumber" | "status" | "createdAt"> & {
  propertyType: PropertyType;
  city: string;
  ownerName: string;
  ownerEmail: string;
};

export interface LeadActivityDto {
  _id: string;
  leadId: string;
  action: LeadActivityAction;
  previousStatus?: LeadStatus;
  newStatus?: LeadStatus;
  note?: string;
  performedBy: string;
  createdAt: string;
}
export interface LeadDetailDto {
  lead: LeadDto;
  activities: LeadActivityDto[];
}

/** Public confirmation after submission: no private data. */
export interface CreateLeadResultDto {
  leadNumber: string;
  createdAt: string;
}

export interface AdminDto {
  _id: string;
  name: string;
  email: string;
  role: AdminRole;
  lastLoginAt?: string;
}
export interface AuthSessionDto {
  admin: AdminDto;
  csrfToken: string;
}

export interface CountBucket {
  key: string;
  count: number;
}
export interface AnalyticsOverviewDto {
  totalLeads: number;
  newLeads: number;
  underReview: number;
  qualified: number;
  converted: number;
  conversionRate: number;
}
export interface AnalyticsLeadsDto {
  monthly: { month: string; count: number }[];
  byStatus: CountBucket[];
  byPropertyType: CountBucket[];
  byCity: CountBucket[];
  bySource: CountBucket[];
  conversionRate: number;
  totalLeads: number;
}

export interface ContactMessageDto {
  _id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: ContactMessageStatus;
  createdAt: string;
}
