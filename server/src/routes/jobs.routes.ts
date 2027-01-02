import { Router } from 'express';
import { fetchJobsFromCrm, fetchOptionsFromCrm } from '../services/crm/crmAdapter.ts';

const router = Router();

/**
 * GET /api/jobs/options
 * Backend proxy placeholder for confirmed CRM Options API (`/api/options`).
 * Placed before `/:jobId` so "options" is never matched as a vacancy ID.
 */
router.get('/options', async (_req, res) => {
  const result = await fetchOptionsFromCrm();
  if (!result.ok) {
    const status = result.code === 'CRM_NOT_CONFIGURED' ? 503 : result.code === 'CRM_TIMEOUT' ? 504 : 502;
    res.status(status).json({
      ok: false,
      code: result.code,
      message: result.message,
      options: null,
    });
    return;
  }
  res.json({ ok: true, options: result.options });
});

/**
 * GET /api/jobs
 * Backend proxy for the existing CRM Job Vacancies API.
 * Never exposes CRM credentials or invents fake live vacancies.
 */
router.get('/', async (req, res) => {
  const result = await fetchJobsFromCrm();
  if (!result.ok) {
    const status = result.code === 'CRM_NOT_CONFIGURED' ? 503 : result.code === 'CRM_TIMEOUT' ? 504 : 502;
    res.status(status).json({
      ok: false,
      code: result.code,
      message: result.message,
      jobs: [],
    });
    return;
  }

  const keyword = String(req.query.keyword ?? '').trim().toLowerCase();
  const location = String(req.query.location ?? '').trim().toLowerCase();
  const filtered = result.jobs.filter((job) => {
    const okKw =
      !keyword ||
      `${job.title} ${job.company ?? ''} ${job.description ?? ''} ${(job.requiredSkills ?? []).join(' ')}`
        .toLowerCase()
        .includes(keyword);
    const okLoc = !location || (job.location ?? '').toLowerCase().includes(location);
    return okKw && okLoc;
  });

  res.json({ ok: true, count: filtered.length, jobs: filtered });
});

/**
 * GET /api/jobs/:jobId
 */
router.get('/:jobId', async (req, res) => {
  const result = await fetchJobsFromCrm();
  if (!result.ok) {
    const status = result.code === 'CRM_NOT_CONFIGURED' ? 503 : 502;
    res.status(status).json({ ok: false, code: result.code, message: result.message });
    return;
  }

  const job = result.jobs.find((j) => j.jobId === req.params.jobId);
  if (!job) {
    res.status(404).json({ ok: false, code: 'JOB_NOT_FOUND', message: 'Vacancy not found.' });
    return;
  }
  res.json({ ok: true, job });
});

export default router;
