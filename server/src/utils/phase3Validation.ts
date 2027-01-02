import { z } from 'zod';

export const candidateProfileSchema = z
  .object({
    fullName: z.string().trim().min(2).max(140).optional(),
    email: z.string().trim().email().max(180).optional(),
    mobile: z
      .string()
      .trim()
      .refine((v) => {
        const d = v.replace(/\D/g, '');
        return d.length >= 10 && d.length <= 15;
      }, 'Enter a valid 10–15 digit mobile number.')
      .optional(),
    address: z.string().trim().max(300).optional().or(z.literal('')),
    currentCity: z.string().trim().max(100).optional().or(z.literal('')),
    state: z.string().trim().max(100).optional().or(z.literal('')),
    country: z.string().trim().max(100).optional().or(z.literal('')),
    currentLocation: z.string().trim().max(160).optional().or(z.literal('')),
    totalExperienceYears: z.number().min(0).max(60).nullable().optional(),
    currentEmploymentStatus: z
      .enum(['employed', 'unemployed', 'student', 'notice_period', 'freelance', ''])
      .optional(),
    highestQualification: z.string().trim().max(140).optional().or(z.literal('')),
    preferredJobRole: z.string().trim().max(140).optional().or(z.literal('')),
    preferredIndustry: z.string().trim().max(140).optional().or(z.literal('')),
    linkedinUrl: z.string().trim().max(300).optional().or(z.literal('')),
    bio: z.string().trim().max(1200).optional().or(z.literal('')),
    additionalInfo: z.string().trim().max(2000).optional().or(z.literal('')),
    selectedResumeId: z.string().trim().min(1).max(64).optional(),
    replaceResumeId: z.string().trim().min(1).max(64).optional(),
  })
  .strict();

export const submitApplicationSchema = z
  .object({
    jobId: z.string().trim().min(1, 'Job vacancy ID is required.').max(120),
    jobTitle: z.string().trim().min(1, 'Job title is required.').max(200),
    company: z.string().trim().max(200).optional().or(z.literal('')),
    resumeRecordId: z.string().trim().min(1).optional(),
    submissionSource: z.enum(['web_portal', 'apply_form']).optional().default('web_portal'),
  })
  .strict();

export const adminVerificationActionSchema = z
  .object({
    action: z.enum([
      'existing_crm_candidate',
      'new_crm_candidate',
      'possible_duplicate',
      'reconcile_resolved',
    ]),
    crmCandidateId: z.string().trim().max(120).optional(),
    notes: z.string().trim().max(2000).optional().or(z.literal('')),
  })
  .strict();
