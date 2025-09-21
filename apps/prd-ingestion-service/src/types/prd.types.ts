import { ProjectRequirementDocument, ExtractedRequirement } from '@ultrathink/shared-types';

// Extend the base PRD type for ingestion service needs
export interface PRD extends Omit<ProjectRequirementDocument, 'processedAt'> {
  status: PRDStatus;
  analyzedAt?: Date;
  requirements?: Requirement[];
  error?: string;
}

export type PRDStatus = 'uploaded' | 'processing' | 'analyzed' | 'failed';

// Extend the base requirement type with ingestion-specific fields
export interface Requirement extends ExtractedRequirement {
  prdId: string;
  category: RequirementCategory;
  estimatedEffort: EffortEstimate;
  acceptanceCriteria: string[];
}

export type RequirementCategory = 'must' | 'should' | 'could' | 'wont';
export type EffortEstimate = 'small' | 'medium' | 'large';

// Input/Output types for API
export interface UploadPRDRequest {
  title: string;
  content: string;
  format: 'text' | 'markdown' | 'pdf';
  metadata?: Record<string, unknown>;
}

export interface UploadPRDResponse {
  id: string;
  status: PRDStatus;
  message: string;
}

export interface AnalyzePRDRequest {
  forceReprocess?: boolean;
}

export interface AnalyzePRDResponse {
  id: string;
  status: PRDStatus;
  requirementsCount: number;
  analysisStartedAt: Date;
}

export interface UpdateStatusRequest {
  status: PRDStatus;
  error?: string;
}

// Text processing types
export interface TextSection {
  heading: string;
  content: string;
  level: number;
  startIndex: number;
  endIndex: number;
}

export interface ProcessingResult {
  sections: TextSection[];
  requirements: Requirement[];
  metadata: {
    totalWords: number;
    totalSections: number;
    processingDuration: number;
    confidence: number;
  };
}

// Event types for integration
export interface PRDEvent {
  type: PRDEventType;
  prdId: string;
  data: Record<string, unknown>;
  timestamp: Date;
}

export type PRDEventType =
  | 'prd.uploaded'
  | 'prd.analysis.started'
  | 'prd.analysis.completed'
  | 'prd.analysis.failed'
  | 'prd.requirements.extracted';