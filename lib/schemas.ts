import { z } from 'zod';

export const telemetryIngestSchema = z.object({
  user_id: z.string().min(1, 'user_id is required'),
  session_id: z.string().min(1, 'session_id is required'),
  event_type: z.string().min(1, 'event_type is required'),
  device_id: z.string().min(1, 'device_id is required'),

  // Compatible with all Zod versions
  ip_address: z.string().optional().nullable(),

  location: z.string().optional().nullable(),

  is_new_device: z.boolean().optional().default(false),
  is_new_location: z.boolean().optional().default(false),
});

export const transactionIngestSchema = z.object({
  user_id: z.string().min(1, 'user_id is required'),
  session_id: z.string().min(1, 'session_id is required'),
  amount: z.number().positive('amount must be greater than zero'),
  beneficiary_id: z.string().min(1, 'beneficiary_id is required'),
  is_new_beneficiary: z.boolean().optional().default(false),
});

export const riskDecisionSchema = z.object({
  user_id: z.string().min(1, 'user_id is required'),

  session_id: z.string().optional().nullable(),

  risk_score: z.number().min(0).max(100),

  confidence_score: z.number().min(0).max(100),

  action: z.enum([
    'allow',
    'step_up',
    'block',
  ]),

  reasoning: z.string().optional().nullable(),

  preferred_language: z.string().optional().default('en'),

  customer_facing_message: z.string().optional().nullable(),
});

export const feedbackSchema = z.object({
  decision_id: z.string().uuid('decision_id must be a valid UUID'),
  customer_confirmed: z.boolean(),
});

export const correlateRequestSchema = z
  .object({
    session_id: z.string().optional(),
    employee_id: z.string().optional(),
    preferred_language: z.string().optional().default('en'),
  })
  .refine(
    (data) => !!(data.session_id || data.employee_id),
    {
      message: 'Either session_id or employee_id must be provided',
      path: ['session_id'],
    }
  );

export const groqResponseSchema = z.object({
  confidence_score: z.number().min(0).max(100),

  reasoning: z.string().min(
    5,
    'Reasoning must be at least 5 characters long'
  ),

  recommended_action: z.enum([
    'allow',
    'step_up',
    'block',
  ]),

  customer_facing_message: z.string().min(
    5,
    'Customer facing message must be at least 5 characters long'
  ),
});

export const privilegedAccessSchema = z.object({
  employee_id: z.string().min(1, 'employee_id is required'),

  role: z.string().min(1, 'role is required'),

  action_type: z.string().min(1, 'action_type is required'),

  records_accessed: z
    .number()
    .int()
    .nonnegative('records_accessed must be non-negative'),

  access_time: z.string(),

  is_off_hours: z.boolean().optional().default(false),
});

export const auditQuerySchema = z.object({
  user_id: z.string().optional(),

  action: z
    .enum([
      'allow',
      'step_up',
      'block',
    ])
    .optional(),

  date_from: z.string().optional(),

  date_to: z.string().optional(),

  page: z.string().optional().default('1'),

  limit: z.string().optional().default('10'),
});