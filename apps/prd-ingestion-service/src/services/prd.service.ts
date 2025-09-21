import { randomUUID } from 'crypto';
import {
  PRD,
  Requirement,
  UploadPRDRequest,
  AnalyzePRDRequest,
  ProcessingResult,
} from '../types/prd.types';
import { dataStore } from './data-store.service';
import { TextProcessorService } from './text-processor.service';
import { eventService } from './event.service';

export class PRDService {
  private textProcessor = new TextProcessorService();

  /**
   * Upload a new PRD document
   */
  public async uploadPRD(request: UploadPRDRequest, userId: string): Promise<PRD> {
    try {
      const prd = await dataStore.createPRD({
        title: request.title,
        description: request.title, // Use title as description for now
        content: request.content,
        format: request.format,
        metadata: request.metadata || {},
        status: 'uploaded',
        userId,
      });

      // Emit upload event
      await eventService.emitPRDUploaded(prd.id, prd.title, prd.format);

      return prd;
    } catch (error) {
      console.error('Failed to upload PRD:', error);
      throw new Error(`Failed to upload PRD: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get PRD by ID
   */
  public async getPRDById(id: string): Promise<PRD | null> {
    return await dataStore.getPRDById(id);
  }

  /**
   * Get all PRDs with pagination
   */
  public async getAllPRDs(page: number = 1, limit: number = 10) {
    return await dataStore.getAllPRDs(page, limit);
  }

  /**
   * Analyze PRD and extract requirements
   */
  public async analyzePRD(id: string, request: AnalyzePRDRequest): Promise<PRD> {
    const prd = await dataStore.getPRDById(id);
    if (!prd) {
      throw new Error('PRD not found');
    }

    // Check if already analyzed and not forcing reprocess
    if (prd.status === 'analyzed' && !request.forceReprocess) {
      return prd;
    }

    try {
      // Update status to processing
      await dataStore.updatePRD(id, { status: 'processing' });
      await eventService.emitAnalysisStarted(id);

      // Process the PRD text - only support text, markdown, pdf for now
      const supportedFormat = prd.format === 'audio_transcript' ? 'text' : prd.format;
      const processingResult = await this.textProcessor.processPRDText(
        id,
        prd.content,
        supportedFormat as 'text' | 'markdown' | 'pdf'
      );

      // Save requirements
      await dataStore.saveRequirements(id, processingResult.requirements);

      // Update PRD status
      const updatedPRD = await dataStore.updatePRD(id, {
        status: 'analyzed',
        analyzedAt: new Date(),
        requirements: processingResult.requirements,
      });

      // Emit completion events
      await eventService.emitAnalysisCompleted(
        id,
        processingResult.requirements.length,
        processingResult.metadata.processingDuration
      );

      await eventService.emitRequirementsExtracted(id, {
        total: processingResult.requirements.length,
        byCategory: this.groupRequirementsByCategory(processingResult.requirements),
      });

      return updatedPRD!;
    } catch (error) {
      console.error('PRD analysis failed:', error);

      // Update status to failed
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      await dataStore.updatePRD(id, {
        status: 'failed',
        error: errorMessage,
      });

      await eventService.emitAnalysisFailed(id, errorMessage);

      throw new Error(`PRD analysis failed: ${errorMessage}`);
    }
  }

  /**
   * Get requirements for a PRD
   */
  public async getRequirements(id: string): Promise<Requirement[]> {
    const prd = await dataStore.getPRDById(id);
    if (!prd) {
      throw new Error('PRD not found');
    }

    return await dataStore.getRequirements(id);
  }

  /**
   * Get requirements by category
   */
  public async getRequirementsByCategory(
    id: string,
    category: 'must' | 'should' | 'could' | 'wont'
  ): Promise<Requirement[]> {
    const prd = await dataStore.getPRDById(id);
    if (!prd) {
      throw new Error('PRD not found');
    }

    return await dataStore.getRequirementsByCategory(id, category);
  }

  /**
   * Update PRD status
   */
  public async updatePRDStatus(
    id: string,
    status: 'uploaded' | 'processing' | 'analyzed' | 'failed',
    error?: string
  ): Promise<PRD> {
    const prd = await dataStore.getPRDById(id);
    if (!prd) {
      throw new Error('PRD not found');
    }

    const updatedPRD = await dataStore.updatePRD(id, { status, error });
    if (!updatedPRD) {
      throw new Error('Failed to update PRD status');
    }

    return updatedPRD;
  }

  /**
   * Delete PRD
   */
  public async deletePRD(id: string): Promise<boolean> {
    const prd = await dataStore.getPRDById(id);
    if (!prd) {
      throw new Error('PRD not found');
    }

    return await dataStore.deletePRD(id);
  }

  /**
   * Search PRDs
   */
  public async searchPRDs(query: string, page: number = 1, limit: number = 10) {
    return await dataStore.searchPRDs(query, page, limit);
  }

  /**
   * Get PRD statistics
   */
  public async getStats() {
    return await dataStore.getStats();
  }

  /**
   * Get processing status for a PRD
   */
  public async getProcessingStatus(id: string): Promise<{
    status: string;
    progress: number;
    message: string;
    analyzedAt?: Date;
    error?: string;
  }> {
    const prd = await dataStore.getPRDById(id);
    if (!prd) {
      throw new Error('PRD not found');
    }

    let progress = 0;
    let message = '';

    switch (prd.status) {
      case 'uploaded':
        progress = 25;
        message = 'PRD uploaded, ready for analysis';
        break;
      case 'processing':
        progress = 50;
        message = 'Analyzing PRD content and extracting requirements';
        break;
      case 'analyzed':
        progress = 100;
        message = `Analysis complete. Found ${prd.requirements?.length || 0} requirements`;
        break;
      case 'failed':
        progress = 0;
        message = `Analysis failed: ${prd.error || 'Unknown error'}`;
        break;
    }

    return {
      status: prd.status,
      progress,
      message,
      analyzedAt: prd.analyzedAt,
      error: prd.error,
    };
  }

  /**
   * Group requirements by category for statistics
   */
  private groupRequirementsByCategory(requirements: Requirement[]): Record<string, number> {
    return requirements.reduce((acc, req) => {
      acc[req.category] = (acc[req.category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
  }

  /**
   * Get recent events for debugging
   */
  public getRecentEvents(limit: number = 10) {
    return eventService.getRecentEvents(limit);
  }

  /**
   * Get events for specific PRD
   */
  public getEventsForPRD(prdId: string) {
    return eventService.getEventsForPRD(prdId);
  }
}

// Singleton instance
export const prdService = new PRDService();