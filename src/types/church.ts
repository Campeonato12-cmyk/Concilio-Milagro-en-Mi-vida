import type { Timestamp } from 'firebase/firestore';

export const AGE_GROUPS = ['Niño', 'Adolescente', 'Joven', 'Adulto', 'Adulto Mayor'] as const;
export type AgeGroup = (typeof AGE_GROUPS)[number];

export const FIRST_SERVICE_TYPES = [
  'Culto de Viernes',
  'Culto de Domingo',
  'Jóvenes',
  'Grupos de Amigos',
  'Red de Líderes',
  'Especial',
] as const;
export type FirstServiceType = (typeof FIRST_SERVICE_TYPES)[number];

export const VISITOR_STATUSES = ['Nuevo', 'En Seguimiento', 'Consolidado', 'Inactivo'] as const;
export type VisitorStatus = (typeof VISITOR_STATUSES)[number];

export const FOLLOWUP_TYPES = [
  'Visita Posterior - Viernes',
  'Visita Posterior - Domingo',
  'Llamada',
  'Mensaje WhatsApp',
  'Visita en Hogar',
  'Grupo de Amigos',
  'Jóvenes',
] as const;
export type FollowupType = (typeof FOLLOWUP_TYPES)[number];

export const WORSHIP_DAY_TYPES = ['Viernes', 'Domingo'] as const;
export type WorshipDayType = (typeof WORSHIP_DAY_TYPES)[number];

export const ACTIVITY_CATEGORIES = [
  'Jóvenes',
  'Grupos de Amigos',
  'Red de Líderes',
  'Especial',
] as const;
export type ActivityCategory = (typeof ACTIVITY_CATEGORIES)[number];

export const ACTIVITY_STATUSES = ['Planificada', 'Confirmada', 'Realizada', 'Cancelada'] as const;
export type ActivityStatus = (typeof ACTIVITY_STATUSES)[number];

// Synchronized verbatim with firebase-blueprint.json maxLength limits
export const FIELD_LIMITS = {
  displayName: 120,
  churchName: 140,
  currencySymbol: 8,
  fullName: 120,
  phone: 40,
  email: 120,
  invitedBy: 120,
  assignedLeader: 120,
  prayerRequest: 500,
  leaderName: 120,
  notes: 500,
  serviceTitle: 140,
  preacher: 120,
  activityTitle: 140,
  responsibleLeader: 120,
  location: 120,
  time: 10,
} as const;

export const DATE_REGEX = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
export const MONTH_REGEX = /^[0-9]{4}-[0-9]{2}$/;

export function clampStr(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function clampNum(value: number, min = 0): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, value);
}

export interface UserProfile {
  uid: string;
  displayName: string;
  churchName: string;
  currencySymbol: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Visitor {
  id: string;
  ownerId: string;
  fullName: string;
  phone: string;
  email: string;
  ageGroup: AgeGroup;
  firstVisitDate: string;
  firstServiceType: FirstServiceType;
  invitedBy: string;
  assignedLeader: string;
  prayerRequest: string;
  status: VisitorStatus;
  visitsCount: number;
  lastVisitDate: string;
  nextReminderDate: string;
  reminderDismissedAt: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Followup {
  id: string;
  ownerId: string;
  visitorId: string;
  date: string;
  type: FollowupType;
  attendedService: boolean;
  leaderName: string;
  notes: string;
  createdAt?: Timestamp;
}

export interface WorshipService {
  id: string;
  ownerId: string;
  date: string;
  monthKey: string;
  dayType: WorshipDayType;
  title: string;
  preacher: string;
  totalAttendance: number;
  leadersCount: number;
  firstTimeVisitorsCount: number;
  offeringAmount: number;
  titheAmount: number;
  notes: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ChurchActivity {
  id: string;
  ownerId: string;
  date: string;
  time: string;
  monthKey: string;
  category: ActivityCategory;
  title: string;
  responsibleLeader: string;
  location: string;
  status: ActivityStatus;
  expectedAttendance: number;
  actualAttendance: number;
  leadersPresent: number;
  specialOffering: number;
  notes: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type AppView = 'dashboard' | 'visitors' | 'services' | 'activities' | 'reports';
