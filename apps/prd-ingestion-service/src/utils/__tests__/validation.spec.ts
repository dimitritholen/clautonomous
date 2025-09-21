import {
  uploadPRDSchema,
  analyzePRDSchema,
  updateStatusSchema,
  paginationSchema,
  prdIdSchema,
} from '../validation';

describe('Validation Schemas', () => {
  describe('uploadPRDSchema', () => {
    it('should validate valid upload data', () => {
      const validData = {
        title: 'Test PRD',
        content: 'The system must provide authentication functionality.',
        format: 'text',
        metadata: { source: 'test' },
      };

      const { error, value } = uploadPRDSchema.validate(validData);

      expect(error).toBeUndefined();
      expect(value).toEqual(validData);
    });

    it('should reject empty title', () => {
      const invalidData = {
        title: '',
        content: 'The system must work.',
        format: 'text',
      };

      const { error } = uploadPRDSchema.validate(invalidData);

      expect(error).toBeDefined();
      expect(error!.details[0].message).toContain('Title is required');
    });

    it('should reject title longer than 200 characters', () => {
      const invalidData = {
        title: 'A'.repeat(201),
        content: 'The system must work.',
        format: 'text',
      };

      const { error } = uploadPRDSchema.validate(invalidData);

      expect(error).toBeDefined();
      expect(error!.details[0].message).toContain('cannot exceed 200 characters');
    });

    it('should reject content shorter than 10 characters', () => {
      const invalidData = {
        title: 'Test PRD',
        content: 'Short',
        format: 'text',
      };

      const { error } = uploadPRDSchema.validate(invalidData);

      expect(error).toBeDefined();
      expect(error!.details[0].message).toContain('must be at least 10 characters');
    });

    it('should reject content longer than 1MB', () => {
      const invalidData = {
        title: 'Test PRD',
        content: 'A'.repeat(1000001),
        format: 'text',
      };

      const { error } = uploadPRDSchema.validate(invalidData);

      expect(error).toBeDefined();
      expect(error!.details[0].message).toContain('cannot exceed 1MB');
    });

    it('should reject invalid format', () => {
      const invalidData = {
        title: 'Test PRD',
        content: 'The system must work.',
        format: 'invalid',
      };

      const { error } = uploadPRDSchema.validate(invalidData);

      expect(error).toBeDefined();
      expect(error!.details[0].message).toContain('must be one of: text, markdown, pdf');
    });

    it('should require title, content, and format', () => {
      const invalidData = {
        metadata: { source: 'test' },
      };

      const { error } = uploadPRDSchema.validate(invalidData);

      expect(error).toBeDefined();
      expect(error!.details.length).toBeGreaterThanOrEqual(1); // At least one required field missing
    });

    it('should allow optional metadata', () => {
      const validData = {
        title: 'Test PRD',
        content: 'The system must work.',
        format: 'text',
      };

      const { error } = uploadPRDSchema.validate(validData);

      expect(error).toBeUndefined();
    });

    it('should validate all supported formats', () => {
      const formats = ['text', 'markdown', 'pdf'];

      formats.forEach(format => {
        const data = {
          title: 'Test PRD',
          content: 'The system must work.',
          format,
        };

        const { error } = uploadPRDSchema.validate(data);
        expect(error).toBeUndefined();
      });
    });
  });

  describe('analyzePRDSchema', () => {
    it('should validate with default forceReprocess', () => {
      const { error, value } = analyzePRDSchema.validate({});

      expect(error).toBeUndefined();
      expect(value.forceReprocess).toBe(false);
    });

    it('should validate with explicit forceReprocess', () => {
      const { error, value } = analyzePRDSchema.validate({ forceReprocess: true });

      expect(error).toBeUndefined();
      expect(value.forceReprocess).toBe(true);
    });

    it('should reject non-boolean forceReprocess', () => {
      const { error } = analyzePRDSchema.validate({ forceReprocess: 'not-boolean' });

      expect(error).toBeDefined();
    });

    it('should allow empty object', () => {
      const { error } = analyzePRDSchema.validate({});

      expect(error).toBeUndefined();
    });
  });

  describe('updateStatusSchema', () => {
    it('should validate valid status updates', () => {
      const validStatuses = ['uploaded', 'processing', 'analyzed', 'failed'];

      validStatuses.forEach(status => {
        const { error } = updateStatusSchema.validate({ status });
        expect(error).toBeUndefined();
      });
    });

    it('should reject invalid status', () => {
      const { error } = updateStatusSchema.validate({ status: 'invalid-status' });

      expect(error).toBeDefined();
      expect(error!.details[0].message).toContain('must be one of: uploaded, processing, analyzed, failed');
    });

    it('should require status', () => {
      const { error } = updateStatusSchema.validate({});

      expect(error).toBeDefined();
    });

    it('should allow optional error field', () => {
      const { error } = updateStatusSchema.validate({
        status: 'failed',
        error: 'Processing failed',
      });

      expect(error).toBeUndefined();
    });

    it('should validate status with error', () => {
      const validData = {
        status: 'failed',
        error: 'Analysis failed due to invalid content',
      };

      const { error, value } = updateStatusSchema.validate(validData);

      expect(error).toBeUndefined();
      expect(value).toEqual(validData);
    });
  });

  describe('paginationSchema', () => {
    it('should validate with default values', () => {
      const { error, value } = paginationSchema.validate({});

      expect(error).toBeUndefined();
      expect(value.page).toBe(1);
      expect(value.limit).toBe(10);
    });

    it('should validate custom page and limit', () => {
      const { error, value } = paginationSchema.validate({ page: 2, limit: 20 });

      expect(error).toBeUndefined();
      expect(value.page).toBe(2);
      expect(value.limit).toBe(20);
    });

    it('should reject negative page', () => {
      const { error } = paginationSchema.validate({ page: 0 });

      expect(error).toBeDefined();
    });

    it('should reject negative limit', () => {
      const { error } = paginationSchema.validate({ limit: 0 });

      expect(error).toBeDefined();
    });

    it('should reject limit greater than 100', () => {
      const { error } = paginationSchema.validate({ limit: 101 });

      expect(error).toBeDefined();
    });

    it('should reject non-integer values', () => {
      const { error: pageError } = paginationSchema.validate({ page: 1.5 });
      const { error: limitError } = paginationSchema.validate({ limit: 2.5 });

      expect(pageError).toBeDefined();
      expect(limitError).toBeDefined();
    });

    it('should convert string numbers to integers', () => {
      const { error, value } = paginationSchema.validate({ page: '2', limit: '20' });

      expect(error).toBeUndefined();
      expect(value.page).toBe(2);
      expect(value.limit).toBe(20);
    });
  });

  describe('prdIdSchema', () => {
    it('should validate valid UUID', () => {
      const validId = '123e4567-e89b-12d3-a456-426614174000';
      const { error, value } = prdIdSchema.validate({ id: validId });

      expect(error).toBeUndefined();
      expect(value.id).toBe(validId);
    });

    it('should reject invalid UUID format', () => {
      const invalidIds = [
        'not-a-uuid',
        '123',
        '123e4567-e89b-12d3-a456',
      ];

      invalidIds.forEach(id => {
        const { error } = prdIdSchema.validate({ id });
        expect(error).toBeDefined();
        expect(error!.details[0].message).toContain('Invalid PRD ID format');
      });
    });

    it('should require id field', () => {
      const { error } = prdIdSchema.validate({});

      expect(error).toBeDefined();
    });

    it('should reject non-string id', () => {
      const { error } = prdIdSchema.validate({ id: 123 });

      expect(error).toBeDefined();
    });
  });

  describe('edge cases', () => {
    it('should handle null and undefined values', () => {
      // Test a few schemas that should definitely reject null/undefined
      const { error: nullError } = uploadPRDSchema.validate(null);
      const { error: undefinedError } = uploadPRDSchema.validate(undefined);

      expect(nullError).toBeDefined();
      expect(undefinedError).toBeDefined();
    });

    it('should handle extra fields gracefully', () => {
      const dataWithExtra = {
        title: 'Test PRD',
        content: 'The system must work.',
        format: 'text',
        extraField: 'should be ignored',
      };

      const { error } = uploadPRDSchema.validate(dataWithExtra);

      expect(error).toBeDefined(); // Joi should reject unknown fields by default
    });

    it('should handle empty strings appropriately', () => {
      const emptyStringData = {
        title: '',
        content: '',
        format: '',
      };

      const { error } = uploadPRDSchema.validate(emptyStringData);

      expect(error).toBeDefined();
      expect(error!.details.length).toBeGreaterThan(0);
    });
  });
});