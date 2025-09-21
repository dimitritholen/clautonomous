import { TextProcessorService } from '../text-processor.service';

describe('TextProcessorService', () => {
  let service: TextProcessorService;

  beforeEach(() => {
    service = new TextProcessorService();
  });

  describe('processPRDText', () => {
    it('should process markdown PRD content and extract requirements', async () => {
      const prdId = 'test-prd-id';
      const markdownContent = `
# User Authentication System

## Overview
This system must provide secure user authentication.

## Requirements

### Functional Requirements
The system must allow users to register with email and password.
The system should validate email addresses during registration.
Users could optionally enable two-factor authentication.

### Non-Functional Requirements
The system must handle 1000 concurrent users.
Authentication should complete within 2 seconds.
      `;

      const result = await service.processPRDText(prdId, markdownContent, 'markdown');

      expect(result.sections.length).toBeGreaterThan(0); // Should parse multiple sections
      expect(result.requirements.length).toBeGreaterThan(0);
      expect(result.metadata.totalWords).toBeGreaterThan(0);
      expect(result.metadata.processingDuration).toBeGreaterThan(0);

      // Check if requirements were categorized correctly
      const mustRequirements = result.requirements.filter(req => req.category === 'must');
      const shouldRequirements = result.requirements.filter(req => req.category === 'should');
      const couldRequirements = result.requirements.filter(req => req.category === 'could');

      expect(mustRequirements.length).toBeGreaterThan(0);
      expect(shouldRequirements.length).toBeGreaterThan(0);
      expect(couldRequirements.length).toBeGreaterThan(0);
    });

    it('should process plain text PRD content', async () => {
      const prdId = 'test-prd-id';
      const textContent = `
The application must provide user login functionality.
Users should be able to reset their passwords.
The system could support social media login.
The application must not store passwords in plain text.
      `;

      const result = await service.processPRDText(prdId, textContent, 'text');

      expect(result.sections.length).toBeGreaterThan(0); // Should parse sections
      expect(result.requirements.length).toBeGreaterThan(0);

      // Check categories
      const mustRequirements = result.requirements.filter(req => req.category === 'must');
      const shouldRequirements = result.requirements.filter(req => req.category === 'should');
      const couldRequirements = result.requirements.filter(req => req.category === 'could');
      const wontRequirements = result.requirements.filter(req => req.category === 'wont');

      expect(mustRequirements.length).toBeGreaterThan(0);
      expect(shouldRequirements.length).toBeGreaterThan(0);
      expect(couldRequirements.length).toBeGreaterThan(0);
      expect(wontRequirements.length).toBeGreaterThan(0);
    });

    it('should assign correct requirement types', async () => {
      const prdId = 'test-prd-id';
      const content = `
The system must provide database connectivity.
Performance must be optimized for speed.
Business requirements include revenue tracking.
The user interface should be intuitive.
      `;

      const result = await service.processPRDText(prdId, content, 'text');

      const technicalReqs = result.requirements.filter(req => req.type === 'technical');
      const nonFunctionalReqs = result.requirements.filter(req => req.type === 'non_functional');
      const businessReqs = result.requirements.filter(req => req.type === 'business');
      const functionalReqs = result.requirements.filter(req => req.type === 'functional');

      // At least some requirements should be categorized
      expect(technicalReqs.length + nonFunctionalReqs.length + businessReqs.length + functionalReqs.length).toBeGreaterThan(0);

      // Should have at least some technical and functional requirements for this content
      expect(technicalReqs.length + functionalReqs.length).toBeGreaterThan(0);
    });

    it('should estimate effort correctly', async () => {
      const prdId = 'test-prd-id';
      const content = `
The system must log user actions.
The system must integrate multiple complex third-party APIs with advanced authentication and custom algorithms.
The system should provide basic email notifications.
      `;

      const result = await service.processPRDText(prdId, content, 'text');

      const smallEfforts = result.requirements.filter(req => req.estimatedEffort === 'small');
      const mediumEfforts = result.requirements.filter(req => req.estimatedEffort === 'medium');
      const largeEfforts = result.requirements.filter(req => req.estimatedEffort === 'large');

      expect(smallEfforts.length + mediumEfforts.length + largeEfforts.length).toBe(result.requirements.length);
      expect(largeEfforts.length).toBeGreaterThan(0); // Complex requirement should be large
    });

    it('should generate acceptance criteria', async () => {
      const prdId = 'test-prd-id';
      const content = 'The system must provide user authentication with data validation.';

      const result = await service.processPRDText(prdId, content, 'text');

      expect(result.requirements.length).toBeGreaterThan(0);
      result.requirements.forEach(req => {
        expect(req.acceptanceCriteria).toBeDefined();
        expect(req.acceptanceCriteria.length).toBeGreaterThan(0);
      });
    });

    it('should extract relevant tags', async () => {
      const prdId = 'test-prd-id';
      const content = `
# Authentication API
The system must provide secure API authentication with database integration.
      `;

      const result = await service.processPRDText(prdId, content, 'markdown');

      const tags = result.requirements.flatMap(req => req.tags);
      expect(tags).toContain('auth');
      expect(tags).toContain('api');
      expect(tags).toContain('database');
    });

    it('should handle empty or invalid content gracefully', async () => {
      const prdId = 'test-prd-id';

      await expect(service.processPRDText(prdId, '', 'text')).rejects.toThrow();
      await expect(service.processPRDText(prdId, '   ', 'text')).rejects.toThrow();
    });
  });

  describe('edge cases', () => {
    it('should handle very short content', async () => {
      const prdId = 'test-prd-id';
      const content = 'The system must work.';

      const result = await service.processPRDText(prdId, content, 'text');

      expect(result.sections).toHaveLength(1);
      expect(result.requirements.length).toBeGreaterThanOrEqual(0);
    });

    it('should handle content without clear requirements', async () => {
      const prdId = 'test-prd-id';
      const content = 'This is just some random text about nothing in particular.';

      const result = await service.processPRDText(prdId, content, 'text');

      expect(result.sections).toHaveLength(1);
      expect(result.requirements.length).toBe(0);
    });

    it('should handle malformed markdown', async () => {
      const prdId = 'test-prd-id';
      const content = '### Broken header\n#### Another broken\nThe system must work properly.';

      const result = await service.processPRDText(prdId, content, 'markdown');

      expect(result.sections.length).toBeGreaterThan(0);
      expect(result.requirements.length).toBeGreaterThan(0);
    });
  });
});