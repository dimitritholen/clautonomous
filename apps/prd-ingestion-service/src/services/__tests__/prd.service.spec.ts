import { PRDService } from '../prd.service';
import { dataStore } from '../data-store.service';
import { eventService } from '../event.service';

describe('PRDService', () => {
  let service: PRDService;

  beforeEach(async () => {
    service = new PRDService();
    // Clear data store before each test
    await dataStore.clearAll();
  });

  describe('uploadPRD', () => {
    it('should upload PRD successfully', async () => {
      const uploadRequest = {
        title: 'Test PRD',
        content: 'The system must provide user authentication.',
        format: 'text' as const,
        metadata: { source: 'test' },
      };

      const result = await service.uploadPRD(uploadRequest, 'test-user');

      expect(result.id).toBeDefined();
      expect(result.title).toBe(uploadRequest.title);
      expect(result.content).toBe(uploadRequest.content);
      expect(result.format).toBe(uploadRequest.format);
      expect(result.status).toBe('uploaded');
      expect(result.userId).toBe('test-user');
      expect(result.uploadedAt).toBeDefined();
    });

    it('should emit upload event', async () => {
      const uploadRequest = {
        title: 'Test PRD',
        content: 'The system must work.',
        format: 'text' as const,
      };

      const emitSpy = jest.spyOn(eventService, 'emitPRDUploaded').mockResolvedValue();

      const result = await service.uploadPRD(uploadRequest, 'test-user');

      expect(emitSpy).toHaveBeenCalledWith(result.id, result.title, result.format);

      emitSpy.mockRestore();
    });
  });

  describe('getPRDById', () => {
    it('should retrieve PRD by ID', async () => {
      const uploadRequest = {
        title: 'Test PRD',
        content: 'The system must work.',
        format: 'text' as const,
      };

      const uploaded = await service.uploadPRD(uploadRequest, 'test-user');
      const retrieved = await service.getPRDById(uploaded.id);

      expect(retrieved).toEqual(uploaded);
    });

    it('should return null for non-existent PRD', async () => {
      const result = await service.getPRDById('non-existent-id');
      expect(result).toBeNull();
    });
  });

  describe('analyzePRD', () => {
    it('should analyze PRD and extract requirements', async () => {
      const uploadRequest = {
        title: 'Test PRD',
        content: `
# Authentication System
The system must provide user login.
The system should support password reset.
The system could integrate with social media.
        `,
        format: 'markdown' as const,
      };

      const uploaded = await service.uploadPRD(uploadRequest, 'test-user');
      const analyzed = await service.analyzePRD(uploaded.id, {});

      expect(analyzed.status).toBe('analyzed');
      expect(analyzed.analyzedAt).toBeDefined();
      expect(analyzed.requirements).toBeDefined();
      expect(analyzed.requirements!.length).toBeGreaterThan(0);
    });

    it('should not reanalyze if already analyzed and not forced', async () => {
      const uploadRequest = {
        title: 'Test PRD',
        content: 'The system must work.',
        format: 'text' as const,
      };

      const uploaded = await service.uploadPRD(uploadRequest, 'test-user');
      const firstAnalysis = await service.analyzePRD(uploaded.id, {});
      const secondAnalysis = await service.analyzePRD(uploaded.id, { forceReprocess: false });

      expect(firstAnalysis.analyzedAt).toEqual(secondAnalysis.analyzedAt);
    });

    it('should reanalyze if forced', async () => {
      const uploadRequest = {
        title: 'Test PRD',
        content: 'The system must work.',
        format: 'text' as const,
      };

      const uploaded = await service.uploadPRD(uploadRequest, 'test-user');
      const firstAnalysis = await service.analyzePRD(uploaded.id, {});

      // Wait a bit to ensure different timestamps
      await new Promise(resolve => setTimeout(resolve, 10));

      const secondAnalysis = await service.analyzePRD(uploaded.id, { forceReprocess: true });

      expect(firstAnalysis.analyzedAt!.getTime()).toBeLessThan(secondAnalysis.analyzedAt!.getTime());
    });

    it('should emit analysis events', async () => {
      const uploadRequest = {
        title: 'Test PRD',
        content: 'The system must provide authentication.',
        format: 'text' as const,
      };

      const emitStartedSpy = jest.spyOn(eventService, 'emitAnalysisStarted').mockResolvedValue();
      const emitCompletedSpy = jest.spyOn(eventService, 'emitAnalysisCompleted').mockResolvedValue();
      const emitRequirementsSpy = jest.spyOn(eventService, 'emitRequirementsExtracted').mockResolvedValue();

      const uploaded = await service.uploadPRD(uploadRequest, 'test-user');
      await service.analyzePRD(uploaded.id, {});

      expect(emitStartedSpy).toHaveBeenCalledWith(uploaded.id);
      expect(emitCompletedSpy).toHaveBeenCalled();
      expect(emitRequirementsSpy).toHaveBeenCalled();

      emitStartedSpy.mockRestore();
      emitCompletedSpy.mockRestore();
      emitRequirementsSpy.mockRestore();
    });

    it('should handle analysis failure', async () => {
      const uploadRequest = {
        title: 'Test PRD',
        content: '',
        format: 'text' as const,
      };

      const uploaded = await service.uploadPRD(uploadRequest, 'test-user');

      await expect(service.analyzePRD(uploaded.id, {})).rejects.toThrow();

      const prd = await service.getPRDById(uploaded.id);
      expect(prd!.status).toBe('failed');
      expect(prd!.error).toBeDefined();
    });

    it('should throw error for non-existent PRD', async () => {
      await expect(service.analyzePRD('non-existent-id', {})).rejects.toThrow('PRD not found');
    });
  });

  describe('getRequirements', () => {
    it('should return requirements for analyzed PRD', async () => {
      const uploadRequest = {
        title: 'Test PRD',
        content: 'The system must provide authentication. The system should log activities.',
        format: 'text' as const,
      };

      const uploaded = await service.uploadPRD(uploadRequest, 'test-user');
      await service.analyzePRD(uploaded.id, {});
      const requirements = await service.getRequirements(uploaded.id);

      expect(requirements.length).toBeGreaterThan(0);
    });

    it('should throw error for non-existent PRD', async () => {
      await expect(service.getRequirements('non-existent-id')).rejects.toThrow('PRD not found');
    });
  });

  describe('getRequirementsByCategory', () => {
    it('should filter requirements by category', async () => {
      const uploadRequest = {
        title: 'Test PRD',
        content: `
The system must provide authentication.
The system should log activities.
The system could support themes.
        `,
        format: 'text' as const,
      };

      const uploaded = await service.uploadPRD(uploadRequest, 'test-user');
      await service.analyzePRD(uploaded.id, {});

      const mustRequirements = await service.getRequirementsByCategory(uploaded.id, 'must');
      const shouldRequirements = await service.getRequirementsByCategory(uploaded.id, 'should');
      const couldRequirements = await service.getRequirementsByCategory(uploaded.id, 'could');

      expect(mustRequirements.every(req => req.category === 'must')).toBe(true);
      expect(shouldRequirements.every(req => req.category === 'should')).toBe(true);
      expect(couldRequirements.every(req => req.category === 'could')).toBe(true);
    });
  });

  describe('updatePRDStatus', () => {
    it('should update PRD status', async () => {
      const uploadRequest = {
        title: 'Test PRD',
        content: 'The system must work.',
        format: 'text' as const,
      };

      const uploaded = await service.uploadPRD(uploadRequest, 'test-user');
      const updated = await service.updatePRDStatus(uploaded.id, 'processing');

      expect(updated.status).toBe('processing');
    });

    it('should update status with error', async () => {
      const uploadRequest = {
        title: 'Test PRD',
        content: 'The system must work.',
        format: 'text' as const,
      };

      const uploaded = await service.uploadPRD(uploadRequest, 'test-user');
      const updated = await service.updatePRDStatus(uploaded.id, 'failed', 'Test error');

      expect(updated.status).toBe('failed');
      expect(updated.error).toBe('Test error');
    });

    it('should throw error for non-existent PRD', async () => {
      await expect(service.updatePRDStatus('non-existent-id', 'processing')).rejects.toThrow('PRD not found');
    });
  });

  describe('deletePRD', () => {
    it('should delete existing PRD', async () => {
      const uploadRequest = {
        title: 'Test PRD',
        content: 'The system must work.',
        format: 'text' as const,
      };

      const uploaded = await service.uploadPRD(uploadRequest, 'test-user');
      const deleted = await service.deletePRD(uploaded.id);

      expect(deleted).toBe(true);

      const retrieved = await service.getPRDById(uploaded.id);
      expect(retrieved).toBeNull();
    });

    it('should throw error for non-existent PRD', async () => {
      await expect(service.deletePRD('non-existent-id')).rejects.toThrow('PRD not found');
    });
  });

  describe('searchPRDs', () => {
    it('should search PRDs by title and content', async () => {
      const uploadRequest1 = {
        title: 'Authentication System',
        content: 'The system must provide login.',
        format: 'text' as const,
      };

      const uploadRequest2 = {
        title: 'Payment System',
        content: 'The system must process payments.',
        format: 'text' as const,
      };

      await service.uploadPRD(uploadRequest1, 'test-user');
      await service.uploadPRD(uploadRequest2, 'test-user');

      const authResults = await service.searchPRDs('authentication');
      const paymentResults = await service.searchPRDs('payment');

      expect(authResults.prds.length).toBe(1);
      expect(authResults.prds[0].title).toBe('Authentication System');

      expect(paymentResults.prds.length).toBe(1);
      expect(paymentResults.prds[0].title).toBe('Payment System');
    });
  });

  describe('getProcessingStatus', () => {
    it('should return correct status for uploaded PRD', async () => {
      const uploadRequest = {
        title: 'Test PRD',
        content: 'The system must work.',
        format: 'text' as const,
      };

      const uploaded = await service.uploadPRD(uploadRequest, 'test-user');
      const status = await service.getProcessingStatus(uploaded.id);

      expect(status.status).toBe('uploaded');
      expect(status.progress).toBe(25);
      expect(status.message).toContain('ready for analysis');
    });

    it('should return correct status for analyzed PRD', async () => {
      const uploadRequest = {
        title: 'Test PRD',
        content: 'The system must work.',
        format: 'text' as const,
      };

      const uploaded = await service.uploadPRD(uploadRequest, 'test-user');
      await service.analyzePRD(uploaded.id, {});
      const status = await service.getProcessingStatus(uploaded.id);

      expect(status.status).toBe('analyzed');
      expect(status.progress).toBe(100);
      expect(status.message).toContain('Analysis complete');
    });
  });

  describe('getStats', () => {
    it('should return correct statistics', async () => {
      const uploadRequest1 = {
        title: 'Test PRD 1',
        content: 'The system must work.',
        format: 'text' as const,
      };

      const uploadRequest2 = {
        title: 'Test PRD 2',
        content: 'The system should be fast.',
        format: 'text' as const,
      };

      const uploaded1 = await service.uploadPRD(uploadRequest1, 'test-user');
      const uploaded2 = await service.uploadPRD(uploadRequest2, 'test-user');
      await service.analyzePRD(uploaded1.id, {});

      const stats = await service.getStats();

      expect(stats.totalPRDs).toBe(2);
      expect(stats.prdsByStatus.uploaded).toBe(1);
      expect(stats.prdsByStatus.analyzed).toBe(1);
      expect(stats.totalRequirements).toBeGreaterThan(0);
    });
  });
});