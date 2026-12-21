import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';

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

  it('9, 10, 11, 12. supports full CRUD, requirement status change, unverifiable quote flag, and checklist deletion', async () => {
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

    // Clean up
    const delRes = await request(app).delete(`/api/analyses/${id}`);
    expect(delRes.status).toBe(204);
  });
});
