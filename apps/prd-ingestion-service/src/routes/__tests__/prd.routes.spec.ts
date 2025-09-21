import request from 'supertest';
import express from 'express';
import { prdRoutes } from '../prd.routes';
import { dataStore } from '../../services/data-store.service';

const app = express();
app.use(express.json());
app.use((req, res, next) => {
  req.requestId = 'test-request-id';
  next();
});
app.use('/api/prd', prdRoutes);

describe('PRD Routes', () => {
  beforeEach(async () => {
    await dataStore.clearAll();
  });

  describe('POST /api/prd/upload', () => {
    it('should upload PRD successfully', async () => {
      const uploadData = {
        title: 'Test PRD',
        content: 'The system must provide authentication.',
        format: 'text',
        metadata: { source: 'test' },
      };

      const response = await request(app)
        .post('/api/prd/upload')
        .send(uploadData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.id).toBeDefined();
      expect(response.body.data.status).toBe('uploaded');
    });

    it('should validate upload data', async () => {
      const invalidData = {
        title: '', // Invalid: empty title
        content: 'test',
        format: 'invalid', // Invalid format
      };

      const response = await request(app)
        .post('/api/prd/upload')
        .send(invalidData)
        .expect(400);

      expect(response.body.error).toBe('Validation failed');
      expect(response.body.details).toBeDefined();
    });

    it('should require content', async () => {
      const invalidData = {
        title: 'Test PRD',
        // Missing content
        format: 'text',
      };

      await request(app)
        .post('/api/prd/upload')
        .send(invalidData)
        .expect(400);
    });
  });

  describe('GET /api/prd/:id', () => {
    it('should retrieve PRD by ID', async () => {
      // First upload a PRD
      const uploadData = {
        title: 'Test PRD',
        content: 'The system must work.',
        format: 'text',
      };

      const uploadResponse = await request(app)
        .post('/api/prd/upload')
        .send(uploadData)
        .expect(201);

      const prdId = uploadResponse.body.data.id;

      // Then retrieve it
      const response = await request(app)
        .get(`/api/prd/${prdId}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.id).toBe(prdId);
      expect(response.body.data.title).toBe(uploadData.title);
    });

    it('should return 404 for non-existent PRD', async () => {
      const response = await request(app)
        .get('/api/prd/00000000-0000-0000-0000-000000000000')
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('PRD not found');
    });

    it('should validate PRD ID format', async () => {
      await request(app)
        .get('/api/prd/invalid-id')
        .expect(400);
    });
  });

  describe('GET /api/prd', () => {
    it('should return paginated PRDs', async () => {
      // Upload multiple PRDs
      const uploadPromises = Array.from({ length: 5 }, (_, i) =>
        request(app)
          .post('/api/prd/upload')
          .send({
            title: `Test PRD ${i + 1}`,
            content: `The system must work ${i + 1}.`,
            format: 'text',
          })
      );

      await Promise.all(uploadPromises);

      const response = await request(app)
        .get('/api/prd?page=1&limit=3')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(3);
      expect(response.body.pagination.page).toBe(1);
      expect(response.body.pagination.limit).toBe(3);
      expect(response.body.pagination.total).toBe(5);
    });

    it('should use default pagination', async () => {
      await request(app)
        .post('/api/prd/upload')
        .send({
          title: 'Test PRD',
          content: 'The system must work.',
          format: 'text',
        });

      const response = await request(app)
        .get('/api/prd')
        .expect(200);

      expect(response.body.pagination.page).toBe(1);
      expect(response.body.pagination.limit).toBe(10);
    });
  });

  describe('POST /api/prd/:id/analyze', () => {
    it('should analyze PRD successfully', async () => {
      // Upload PRD first
      const uploadResponse = await request(app)
        .post('/api/prd/upload')
        .send({
          title: 'Test PRD',
          content: 'The system must provide authentication. The system should log activities.',
          format: 'text',
        });

      const prdId = uploadResponse.body.data.id;

      // Analyze it
      const response = await request(app)
        .post(`/api/prd/${prdId}/analyze`)
        .send({})
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.status).toBe('analyzed');
      expect(response.body.data.requirementsCount).toBeGreaterThan(0);
    });

    it('should handle force reprocess', async () => {
      // Upload and analyze PRD
      const uploadResponse = await request(app)
        .post('/api/prd/upload')
        .send({
          title: 'Test PRD',
          content: 'The system must work.',
          format: 'text',
        });

      const prdId = uploadResponse.body.data.id;

      await request(app)
        .post(`/api/prd/${prdId}/analyze`)
        .send({});

      // Force reprocess
      const response = await request(app)
        .post(`/api/prd/${prdId}/analyze`)
        .send({ forceReprocess: true })
        .expect(200);

      expect(response.body.success).toBe(true);
    });
  });

  describe('GET /api/prd/:id/requirements', () => {
    it('should return requirements for analyzed PRD', async () => {
      // Upload and analyze PRD
      const uploadResponse = await request(app)
        .post('/api/prd/upload')
        .send({
          title: 'Test PRD',
          content: 'The system must authenticate users. The system should log activities.',
          format: 'text',
        });

      const prdId = uploadResponse.body.data.id;

      await request(app)
        .post(`/api/prd/${prdId}/analyze`)
        .send({});

      // Get requirements
      const response = await request(app)
        .get(`/api/prd/${prdId}/requirements`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeInstanceOf(Array);
      expect(response.body.metadata.total).toBeGreaterThan(0);
    });

    it('should filter requirements by category', async () => {
      // Upload and analyze PRD
      const uploadResponse = await request(app)
        .post('/api/prd/upload')
        .send({
          title: 'Test PRD',
          content: 'The system must authenticate users. The system should log activities.',
          format: 'text',
        });

      const prdId = uploadResponse.body.data.id;

      await request(app)
        .post(`/api/prd/${prdId}/analyze`)
        .send({});

      // Get must requirements
      const response = await request(app)
        .get(`/api/prd/${prdId}/requirements?category=must`)
        .expect(200);

      expect(response.body.success).toBe(true);
      response.body.data.forEach((req: any) => {
        expect(req.category).toBe('must');
      });
    });
  });

  describe('PUT /api/prd/:id/status', () => {
    it('should update PRD status', async () => {
      // Upload PRD first
      const uploadResponse = await request(app)
        .post('/api/prd/upload')
        .send({
          title: 'Test PRD',
          content: 'The system must work.',
          format: 'text',
        });

      const prdId = uploadResponse.body.data.id;

      // Update status
      const response = await request(app)
        .put(`/api/prd/${prdId}/status`)
        .send({ status: 'processing' })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.status).toBe('processing');
    });

    it('should validate status values', async () => {
      const uploadResponse = await request(app)
        .post('/api/prd/upload')
        .send({
          title: 'Test PRD',
          content: 'The system must work.',
          format: 'text',
        });

      const prdId = uploadResponse.body.data.id;

      await request(app)
        .put(`/api/prd/${prdId}/status`)
        .send({ status: 'invalid-status' })
        .expect(400);
    });
  });

  describe('DELETE /api/prd/:id', () => {
    it('should delete PRD successfully', async () => {
      // Upload PRD first
      const uploadResponse = await request(app)
        .post('/api/prd/upload')
        .send({
          title: 'Test PRD',
          content: 'The system must work.',
          format: 'text',
        });

      const prdId = uploadResponse.body.data.id;

      // Delete it
      const response = await request(app)
        .delete(`/api/prd/${prdId}`)
        .expect(200);

      expect(response.body.success).toBe(true);

      // Verify it's deleted
      await request(app)
        .get(`/api/prd/${prdId}`)
        .expect(404);
    });
  });

  describe('GET /api/prd/search', () => {
    it('should search PRDs', async () => {
      // Upload test PRDs
      await request(app)
        .post('/api/prd/upload')
        .send({
          title: 'Authentication System',
          content: 'The system must provide login.',
          format: 'text',
        });

      await request(app)
        .post('/api/prd/upload')
        .send({
          title: 'Payment System',
          content: 'The system must process payments.',
          format: 'text',
        });

      // Search for authentication
      const response = await request(app)
        .get('/api/prd/search?q=authentication')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].title).toBe('Authentication System');
    });

    it('should require search query', async () => {
      const response = await request(app)
        .get('/api/prd/search');

      expect([400, 500].includes(response.status)).toBe(true);
    });
  });

  describe('GET /api/prd/:id/status', () => {
    it('should return processing status', async () => {
      const uploadResponse = await request(app)
        .post('/api/prd/upload')
        .send({
          title: 'Test PRD',
          content: 'The system must work.',
          format: 'text',
        });

      const prdId = uploadResponse.body.data.id;

      const response = await request(app)
        .get(`/api/prd/${prdId}/status`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.status).toBe('uploaded');
      expect(response.body.data.progress).toBe(25);
    });
  });

  describe('GET /api/prd/stats', () => {
    it('should return PRD statistics', async () => {
      // Upload some test PRDs
      await request(app)
        .post('/api/prd/upload')
        .send({
          title: 'Test PRD 1',
          content: 'The system must work.',
          format: 'text',
        });

      await request(app)
        .post('/api/prd/upload')
        .send({
          title: 'Test PRD 2',
          content: 'The system should be fast.',
          format: 'text',
        });

      const response = await request(app)
        .get('/api/prd/stats')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.totalPRDs).toBe(2);
      expect(response.body.data.prdsByStatus).toBeDefined();
    });
  });

  describe('error handling', () => {
    it('should handle malformed JSON', async () => {
      const response = await request(app)
        .post('/api/prd/upload')
        .set('Content-Type', 'application/json')
        .send('{invalid-json}');

      // Should either be 400 (validation error) or other error status
      expect([400, 500].includes(response.status)).toBe(true);
    });

    it('should handle large payloads gracefully', async () => {
      const largeContent = 'A'.repeat(50 * 1024 * 1024); // 50MB

      const response = await request(app)
        .post('/api/prd/upload')
        .send({
          title: 'Large PRD',
          content: largeContent,
          format: 'text',
        })
        .expect(413);
    }, 10000); // Increase timeout for this test
  });
});