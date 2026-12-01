export type EventCategory =
  | 'Technical'
  | 'Cultural'
  | 'Sports'
  | 'Parliamentary'
  | 'Literary'
  | 'Social Welfare';

export type EventStatus = 'upcoming' | 'past';

export type CouncilWing =
  | 'Faculty Leadership'
  | 'Executive Council'
  | 'Secretariat & Operations'
  | 'Committee Heads';

export type AccentTone = 'navy' | 'gold' | 'slate' | 'forest';

export type FormFieldType =
  | 'text'
  | 'email'
  | 'tel'
  | 'number'
  | 'select'
  | 'textarea'
  | 'checkbox';

export interface FormFieldDefinition {
  id: string;
  label: string;
  type: FormFieldType;
  required: boolean;
  placeholder?: string;
  options?: string[];
}

export interface SrcEvent {
  id: string;
  title: string;
  category: EventCategory;
  status: EventStatus;
  date: string;
  time?: string;
  venue: string;
  summary: string;
  description: string;
  coverImage?: string;
  highlights?: string[];
  attendeesCount?: number;
  featured: boolean;
  createdBy?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RegistrationForm {
  id: string;
  eventId: string;
  title: string;
  formType: string;
  description?: string;
  isOpen: boolean;
  deadline?: string;
  maxCapacity?: number;
  fields: FormFieldDefinition[];
  googleSheetId?: string;
  googleSheetName?: string;
  googleSheetUrl?: string;
  appsScriptWebhookUrl?: string;
  createdBy?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudentRegistration {
  id: string;
  eventId: string;
  formId: string;
  formTitle: string;
  studentName: string;
  email: string;
  phone: string;
  department: string;
  year: string;
  rollNumber: string;
  answers: Record<string, string | boolean>;
  status: 'confirmed' | 'waitlisted' | 'cancelled';
  sheetSynced: boolean;
  sheetSyncedAt?: string;
  createdAt?: unknown;
}

export interface TeamMember {
  id: string;
  name: string;
  post: string;
  wing: CouncilWing;
  department: string;
  year?: string;
  bio?: string;
  order: number;
  initials: string;
  accentTone: AccentTone;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export const EVENT_CATEGORIES: EventCategory[] = [
  'Technical',
  'Cultural',
  'Sports',
  'Parliamentary',
  'Literary',
  'Social Welfare',
];

export const COUNCIL_WINGS: CouncilWing[] = [
  'Faculty Leadership',
  'Executive Council',
  'Secretariat & Operations',
  'Committee Heads',
];

export const FORM_TYPE_SUGGESTIONS: string[] = [
  'Participant Entry',
  'Team Registration',
  'Volunteer & Hospitality',
  'Workshop Attendee',
  'Audience Pass',
  'Parliamentary Delegate',
  'Paper / Project Presenter',
  'Custom Form',
];

export const JIT_DEPARTMENTS: string[] = [
  'Computer Science & Engineering',
  'Artificial Intelligence & Machine Learning',
  'Electronics & Telecommunication',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Civil Engineering',
  'Master of Business Administration (MBA)',
  'First Year Engineering (FY)',
];
