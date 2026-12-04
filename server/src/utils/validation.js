import { z } from 'zod';

export const ROLES = ['CITIZEN', 'DISPATCH_OFFICER', 'FIELD_TECHNICIAN', 'MUNICIPAL_ADMIN'];
export const CATEGORIES = ['POTHOLE', 'STREETLIGHT', 'WATER_LEAK', 'DRAINAGE', 'TRAFFIC_SIGNAL', 'ROAD_DEBRIS'];
export const SEVERITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
export const INCIDENT_STATUSES = [
  'SUBMITTED',
  'TRIAGED',
  'MERGED',
  'DISPATCHED',
  'IN_PROGRESS',
  'PENDING_CONFIRMATION',
  'CLOSED',
  'REOPENED',
  'REJECTED',
];
export const PRIORITIES = ['ROUTINE', 'URGENT', 'EMERGENCY'];
export const ORDER_STATUSES = ['ASSIGNED', 'ACCEPTED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];
export const CREW_SPECIALTIES = ['ROAD_REPAIR', 'ELECTRICAL', 'WATER_UTILITY', 'DRAINAGE_GENERAL'];
export const CREW_STATUSES = ['AVAILABLE', 'DEPLOYED', 'OFF_DUTY'];

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
  email: z.string().trim().email('Enter a valid email address').max(180),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
  phone: z.string().trim().max(30).optional().default(''),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const incidentCreateSchema = z.object({
  title: z.string().trim().min(5, 'Title must be at least 5 characters').max(160),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(2000),
  category: z.enum(CATEGORIES),
  severity: z.enum(SEVERITIES).default('MEDIUM'),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  addressLabel: z.string().trim().min(3, 'Address or landmark is required').max(255),
  zoneId: z.coerce.number().int().positive().optional(),
});

export const incidentUpdateSchema = z.object({
  title: z.string().trim().min(5).max(160).optional(),
  description: z.string().trim().min(10).max(2000).optional(),
  category: z.enum(CATEGORIES).optional(),
  severity: z.enum(SEVERITIES).optional(),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  addressLabel: z.string().trim().min(3).max(255).optional(),
  zoneId: z.coerce.number().int().positive().optional(),
  status: z.enum(['SUBMITTED', 'TRIAGED']).optional(),
  remarks: z.string().trim().max(500).optional(),
});

export const mergeSchema = z.object({
  masterIncidentId: z.coerce.number().int().positive(),
  remarks: z.string().trim().max(500).optional().default(''),
});

export const rejectSchema = z.object({
  reason: z.string().trim().min(5, 'Rejection reason must be at least 5 characters').max(500),
});

export const confirmSchema = z.object({
  action: z.enum(['CLOSE', 'REOPEN']),
  feedback: z.string().trim().max(1000).optional().default(''),
});

export const zoneCreateSchema = z.object({
  zoneCode: z.string().trim().min(2).max(20).transform((v) => v.toUpperCase()),
  name: z.string().trim().min(2).max(100),
  boundarySummary: z.string().trim().min(3).max(255),
  centerLat: z.coerce.number().min(-90).max(90),
  centerLng: z.coerce.number().min(-180).max(180),
  slaHours: z.coerce.number().int().min(4).max(720).default(48),
});

export const zoneUpdateSchema = zoneCreateSchema.partial();

export const crewCreateSchema = z.object({
  crewCode: z.string().trim().min(2).max(20).transform((v) => v.toUpperCase()),
  name: z.string().trim().min(2).max(100),
  specialty: z.enum(CREW_SPECIALTIES),
  zoneId: z.coerce.number().int().positive(),
  status: z.enum(CREW_STATUSES).default('AVAILABLE'),
  maxActiveOrders: z.coerce.number().int().min(1).max(20).default(3),
});

export const crewUpdateSchema = crewCreateSchema.partial();

export const dispatchCreateSchema = z.object({
  incidentId: z.coerce.number().int().positive(),
  crewId: z.coerce.number().int().positive(),
  priority: z.enum(PRIORITIES).default('ROUTINE'),
  dispatchNotes: z.string().trim().max(1000).optional().default(''),
  scheduledFor: z.string().trim().optional().nullable(),
});

export const dispatchStatusSchema = z.object({
  status: z.enum(['ACCEPTED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']),
  remarks: z.string().trim().max(1000).optional().default(''),
});

export const proofCreateSchema = z.object({
  proofType: z.enum(['BEFORE', 'AFTER']),
  caption: z.string().trim().max(255).optional().default(''),
  capturedLat: z.coerce.number().min(-90).max(90).optional().nullable(),
  capturedLng: z.coerce.number().min(-180).max(180).optional().nullable(),
});

export const adminUserUpdateSchema = z.object({
  role: z.enum(ROLES).optional(),
  crewId: z.coerce.number().int().positive().nullable().optional(),
  isActive: z.boolean().optional(),
});

export function formatZodError(err) {
  return err.issues.map((i) => ({
    field: i.path.join('.') || 'body',
    message: i.message,
  }));
}
