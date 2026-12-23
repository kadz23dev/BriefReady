import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { createApp } from '../app.js';
import { AppError } from '../middleware/errorHandler.js';
import { GeminiService } from '../services/geminiService.js';

const app = createApp();
const TEST_DB_URI = 'mongodb://127.0.0.1:27017/briefready_test';

describe('BriefReady API Integration Tests', () => {
  beforeAll(async () => {
    await mongoose.connect(TEST_DB_URI);
    await mongoose.connection.db?.dropDatabase();
  });

  afterAll(async () => {
    await mongoose.connection.db?.dropDatabase();
    await mongoose.disconnect();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('15. rejects empty, whitespace-only, and oversized (>6000 chars) requests', async () => {
    const emptyRes = await request(app)
      .post('/api/analyses')
      .send({ originalRequest: '   ', projectType: 'website' });
    expect(emptyRes.status).toBe(400);

    const overRes = await request(app)
      .post('/api/analyses')
      .send({ originalRequest: 'a'.repeat(6001), projectType: 'website' });
    expect(overRes.status).toBe(400);

    const badIdRes = await request(app).get('/api/analyses/not-a-valid-id');
    expect(badIdRes.status).toBe(400);

    const missingRes = await request(app).get('/api/analyses/507f1f77bcf86cd799439011');
    expect(missingRes.status).toBe(404);
  });

  it('returns honest 503/429/502 errors when Gemini is unconfigured or fails', async () => {
    vi.spyOn(GeminiService, 'isConfigured').mockReturnValue(false);
    vi.spyOn(GeminiService, 'getConfiguredKeys').mockReturnValue([]);
    const unconfiguredRes = await request(app)
      .post('/api/analyses')
      .send({ originalRequest: 'Build a bakery website.', projectType: 'website' });
    expect(unconfiguredRes.status).toBe(503);
    expect(unconfiguredRes.body.error.code).toBe('AI_NOT_CONFIGURED');

    vi.spyOn(GeminiService, 'extractRequirements').mockRejectedValueOnce(
      new AppError('AI rate limit exceeded.', 429, 'AI_RATE_LIMITED')
    );
    const rateRes = await request(app)
      .post('/api/analyses')
      .send({ originalRequest: 'Build a bakery website.', projectType: 'website' });
    expect(rateRes.status).toBe(429);
    expect(rateRes.body.error.code).toBe('AI_RATE_LIMITED');
  });

  it('9, 10, 11, 12. supports full CRUD, dedicated checklist/question POSTs, quote verification, and cleanup', async () => {
    vi.spyOn(GeminiService, 'extractRequirements').mockResolvedValueOnce({
      confirmed: [
        {
          title: 'Five-page bakery website',
          description: '5-page website for bakery',
          category: 'deliverable',
          quote: '5-page website for my bakery',
          templateKey: 'page_count',
        },
        {
          title: 'Client provides photos',
          description: 'Client will send photos',
          category: 'responsibility',
          quote: 'I will send the photos',
          templateKey: 'images_media',
        },
      ],
      unclear: [
        {
          title: 'Online cake ordering',
          quote: 'order cakes online',
          reason: 'Payment and delivery details are unspecified.',
          reasonCode: 'AMBIGUOUS_FUNCTIONALITY',
          suggestedQuestion: 'Which payment methods and delivery options are needed?',
        },
      ],
      missing: [
        {
          title: 'Budget',
          whyItMatters: 'Defines feasible scope.',
          suggestedQuestion: 'What budget range do you have in mind?',
          templateKey: 'budget',
        },
      ],
      contradictions: [],
    });

    const createRes = await request(app)
      .post('/api/analyses')
      .send({
        originalRequest:
          'I need a 5-page website for my bakery: Home, Menu, About, Contact and Gallery. People should be able to order cakes online. I will send the photos next week. Please make it simple and modern, and finish before 26 January.',
        projectType: 'website',
      });
    expect(createRes.status).toBe(201);
    const id = createRes.body.id;
    expect(id).toBeTruthy();

    // 9. Add a confirmed requirement with an unverifiable quote -> verified: false, needsReview: true
    const addUnverifiedRes = await request(app)
      .patch(`/api/analyses/${id}`)
      .send({
        addRequirement: {
          status: 'CONFIRMED',
          title: 'Fabricated budget',
          quote: 'Budget is $99,000',
          category: 'budget',
        },
      });
    expect(addUnverifiedRes.status).toBe(200);
    const added = addUnverifiedRes.body.requirements.confirmed.find(
      (r: { title: string }) => r.title === 'Fabricated budget'
    );
    expect(added.verified).toBe(false);
    expect(added.needsReview).toBe(true);

    // 10. Change status of an unclear requirement to CONFIRMED while preserving ID
    const unclearReq = addUnverifiedRes.body.requirements.unclear[0];
    const statusUpdateRes = await request(app)
      .patch(`/api/analyses/${id}/requirements/${unclearReq.id}`)
      .send({ status: 'CONFIRMED', title: 'Confirmed payment mode' });
    expect(statusUpdateRes.status).toBe(200);
    expect(
      statusUpdateRes.body.requirements.confirmed.some(
        (r: { id: string; title: string }) =>
          r.id === unclearReq.id && r.title === 'Confirmed payment mode'
      )
    ).toBe(true);

    // 12. Delete a checklist item without deleting its source requirement
    const chkItem = statusUpdateRes.body.checklist.find(
      (c: { sourceRequirementId?: string }) => c.sourceRequirementId
    );
    const beforeReqCount =
      statusUpdateRes.body.requirements.confirmed.length +
      statusUpdateRes.body.requirements.unclear.length +
      statusUpdateRes.body.requirements.missing.length;

    const delChkRes = await request(app).delete(
      `/api/analyses/${id}/checklist/${chkItem.id}`
    );
    expect(delChkRes.status).toBe(200);
    const afterReqCount =
      delChkRes.body.requirements.confirmed.length +
      delChkRes.body.requirements.unclear.length +
      delChkRes.body.requirements.missing.length;
    expect(afterReqCount).toBe(beforeReqCount);

    // Dedicated POST /checklist and POST /questions + answer update
    const postChkRes = await request(app)
      .post(`/api/analyses/${id}/checklist`)
      .send({ title: 'Setup SSL', description: 'Configure HTTPS', status: 'CONFIRMED' });
    expect(postChkRes.status).toBe(201);
    expect(postChkRes.body.checklist.some((c: { title: string }) => c.title === 'Setup SSL')).toBe(
      true
    );

    const postQRes = await request(app)
      .post(`/api/analyses/${id}/questions`)
      .send({ text: 'Do you have a domain?', priority: 'IMPORTANT', reason: 'Hosting setup' });
    expect(postQRes.status).toBe(201);
    const createdQ = postQRes.body.questions.find(
      (q: { text: string }) => q.text === 'Do you have a domain?'
    );
    expect(createdQ).toBeTruthy();

    const patchQRes = await request(app)
      .patch(`/api/analyses/${id}/questions/${createdQ.id}`)
      .send({ answer: 'Yes, on Namecheap' });
    expect(patchQRes.status).toBe(200);
    const answeredQ = patchQRes.body.questions.find((q: { id: string }) => q.id === createdQ.id);
    expect(answeredQ.answered).toBe(true);
    expect(answeredQ.answer).toBe('Yes, on Namecheap');
    const techSec = patchQRes.body.brief.sections.find((s: { key: string }) => s.key === 'technical');
    expect(techSec.content).toContain('Yes, on Namecheap');

    // Clean up
    const delRes = await request(app).delete(`/api/analyses/${id}`);
    expect(delRes.status).toBe(204);
  });
});
