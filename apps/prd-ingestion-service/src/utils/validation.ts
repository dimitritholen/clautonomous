import Joi from 'joi';
import { UploadPRDRequest, AnalyzePRDRequest, UpdateStatusRequest } from '../types/prd.types';

export const uploadPRDSchema = Joi.object<UploadPRDRequest>({
  title: Joi.string().min(1).max(200).required().messages({
    'string.empty': 'Title is required',
    'string.min': 'Title must be at least 1 character long',
    'string.max': 'Title cannot exceed 200 characters',
  }),
  content: Joi.string().min(10).max(1000000).required().messages({
    'string.empty': 'Content is required',
    'string.min': 'Content must be at least 10 characters long',
    'string.max': 'Content cannot exceed 1MB',
  }),
  format: Joi.string().valid('text', 'markdown', 'pdf').required().messages({
    'any.only': 'Format must be one of: text, markdown, pdf',
  }),
  metadata: Joi.object().optional(),
});

export const analyzePRDSchema = Joi.object<AnalyzePRDRequest>({
  forceReprocess: Joi.boolean().optional().default(false),
});

export const updateStatusSchema = Joi.object<UpdateStatusRequest>({
  status: Joi.string().valid('uploaded', 'processing', 'analyzed', 'failed').required().messages({
    'any.only': 'Status must be one of: uploaded, processing, analyzed, failed',
  }),
  error: Joi.string().optional(),
});

export const paginationSchema = Joi.object({
  page: Joi.number().integer().min(1).optional().default(1),
  limit: Joi.number().integer().min(1).max(100).optional().default(10),
});

export const searchSchema = Joi.object({
  q: Joi.string().required(),
  page: Joi.number().integer().min(1).optional().default(1),
  limit: Joi.number().integer().min(1).max(100).optional().default(10),
});

export const prdIdSchema = Joi.object({
  id: Joi.string().uuid().required().messages({
    'string.uuid': 'Invalid PRD ID format',
  }),
});