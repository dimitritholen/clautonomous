import { PRDEvent, PRDEventType } from '../types/prd.types';

/**
 * Event service for emitting PRD-related events
 * This integrates with the orchestration service
 */
export class EventService {
  /**
   * Emit a PRD-related event
   */
  public async emit(type: PRDEventType, prdId: string, data: Record<string, unknown> = {}): Promise<void> {
    const event: PRDEvent = {
      type,
      prdId,
      data: {
        ...data,
        service: 'prd-ingestion-service',
        timestamp: new Date().toISOString(),
      },
      timestamp: new Date(),
    };

    try {
      // Log the event for now - this will be replaced with actual event bus integration
      console.log('Event emitted:', {
        type: event.type,
        prdId: event.prdId,
        data: event.data,
      });

      // TODO: Integrate with @ultrathink/event-bus when available
      // await eventBus.publish(event);

      // For now, we'll store events in memory for debugging
      this.storeEvent(event);
    } catch (error) {
      console.error('Failed to emit event:', error);
      // Don't throw error - event emission failure shouldn't break the main flow
    }
  }

  /**
   * Emit PRD uploaded event
   */
  public async emitPRDUploaded(prdId: string, title: string, format: string): Promise<void> {
    await this.emit('prd.uploaded', prdId, {
      title,
      format,
      action: 'PRD has been uploaded and is ready for analysis',
    });
  }

  /**
   * Emit analysis started event
   */
  public async emitAnalysisStarted(prdId: string): Promise<void> {
    await this.emit('prd.analysis.started', prdId, {
      action: 'PRD analysis has been initiated',
    });
  }

  /**
   * Emit analysis completed event
   */
  public async emitAnalysisCompleted(
    prdId: string,
    requirementsCount: number,
    processingDuration: number
  ): Promise<void> {
    await this.emit('prd.analysis.completed', prdId, {
      requirementsCount,
      processingDuration,
      action: 'PRD analysis has been completed successfully',
    });
  }

  /**
   * Emit analysis failed event
   */
  public async emitAnalysisFailed(prdId: string, error: string): Promise<void> {
    await this.emit('prd.analysis.failed', prdId, {
      error,
      action: 'PRD analysis has failed',
    });
  }

  /**
   * Emit requirements extracted event
   */
  public async emitRequirementsExtracted(
    prdId: string,
    requirements: { total: number; byCategory: Record<string, number> }
  ): Promise<void> {
    await this.emit('prd.requirements.extracted', prdId, {
      requirementsBreakdown: requirements,
      action: 'Requirements have been extracted from PRD',
    });
  }

  // In-memory event storage for debugging (remove when event bus is integrated)
  private events: PRDEvent[] = [];

  private storeEvent(event: PRDEvent): void {
    this.events.push(event);
    // Keep only last 100 events
    if (this.events.length > 100) {
      this.events = this.events.slice(-100);
    }
  }

  /**
   * Get recent events (for debugging)
   */
  public getRecentEvents(limit: number = 10): PRDEvent[] {
    return this.events.slice(-limit).reverse();
  }

  /**
   * Get events for specific PRD (for debugging)
   */
  public getEventsForPRD(prdId: string): PRDEvent[] {
    return this.events.filter(event => event.prdId === prdId);
  }
}

// Singleton instance
export const eventService = new EventService();