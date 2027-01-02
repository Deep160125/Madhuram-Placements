import { z } from 'zod';
import { EMPLOYMENT_STATUSES } from '../models/employment.model.ts';

const isoDateString = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}/, 'Date must be formatted as YYYY-MM-DD.');

export const createEmploymentSchema = z
  .object({
    candidateIdentityId: z.string().trim().min(12, 'Valid candidate identity ID is required.'),
    employerName: z.string().trim().min(2, 'Employer name is required.').max(180),
    jobTitle: z.string().trim().min(2, 'Job title is required.').max(180),
    department: z.string().trim().max(120).optional().or(z.literal('')),
    employmentType: z.string().trim().max(80).optional().or(z.literal('')),
    joiningDate: isoDateString,
    employmentStatus: z.enum(EMPLOYMENT_STATUSES).optional().default('Joined'),
    internalRemarks: z.string().trim().max(2000).optional().or(z.literal('')),
  })
  .strict();

export const updateEmploymentSchema = z
  .object({
    employerName: z.string().trim().min(2).max(180).optional(),
    jobTitle: z.string().trim().min(2).max(180).optional(),
    department: z.string().trim().max(120).optional().or(z.literal('')),
    employmentType: z.string().trim().max(80).optional().or(z.literal('')),
    employmentStatus: z.enum(EMPLOYMENT_STATUSES).optional(),
    internalRemarks: z.string().trim().max(2000).optional().or(z.literal('')),
  })
  .strict();

export const configureProbationSchema = z
  .object({
    probationStartDate: isoDateString.optional(),
    probationDurationDays: z.number().int().min(1).max(730),
    internalRemarks: z.string().trim().max(2000).optional().or(z.literal('')),
  })
  .strict();

export const extendProbationSchema = z
  .object({
    additionalDays: z.number().int().min(1).max(365),
    newExpectedCompletionDate: isoDateString.optional(),
    reason: z.string().trim().min(5, 'Extension reason is required.').max(1000),
    internalRemarks: z.string().trim().max(1000).optional().or(z.literal('')),
  })
  .strict();

export const completeProbationSchema = z
  .object({
    actualCompletionDate: isoDateString.optional(),
    internalRemarks: z.string().trim().max(2000).optional().or(z.literal('')),
    explicitlyConfirmed: z.literal(true, {
      errorMap: () => ({ message: 'Explicit HR confirmation is required.' }),
    }),
  })
  .strict();

export const failProbationSchema = z
  .object({
    failureReason: z.string().trim().min(5, 'Failure reason is required.').max(1500),
    internalRemarks: z.string().trim().max(2000).optional().or(z.literal('')),
  })
  .strict();

export const resignProbationSchema = z
  .object({
    resignationDate: isoDateString,
    internalRemarks: z.string().trim().max(2000).optional().or(z.literal('')),
  })
  .strict();
