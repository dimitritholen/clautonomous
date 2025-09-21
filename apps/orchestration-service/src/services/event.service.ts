import { DomainEvent, EventMetadata } from '@ultrathink/shared-types';
import { DataStoreService } from './data-store.service';
import { randomUUID } from 'crypto';

export class EventService {
  constructor(private dataStore: DataStoreService) {}

  /**
   * Emit a domain event to the event bus
   */
  async emit(eventData: {
    type: string;
    aggregateId: string;
    aggregateType: string;
    data: Record<string, unknown>;
    metadata: EventMetadata;
  }): Promise<void> {
    const event: DomainEvent = {
      id: randomUUID(),
      type: eventData.type,
      aggregateId: eventData.aggregateId,
      aggregateType: eventData.aggregateType,
      data: eventData.data,
      metadata: {
        ...eventData.metadata,
        correlationId: eventData.metadata.correlationId || randomUUID(),
        traceId: eventData.metadata.traceId || randomUUID(),
      },
      timestamp: new Date(),
      version: 1,
    };

    try {
      // Store event in database for event sourcing
      await this.dataStore.createEvent(event);

      // In a real implementation, this would also publish to message queue
      // await this.messageQueue.publish(event);

      console.log('Event emitted:', {
        type: event.type,
        aggregateId: event.aggregateId,
        aggregateType: event.aggregateType,
      });

      // For MVP, we'll just log events and store them in database
      // Later this would integrate with Redis pub/sub or message queue
      await this.publishToEventBus(event);
    } catch (error) {
      console.error('Failed to emit event:', error);
      throw error;
    }
  }

  /**
   * Publish event to external event bus (Redis, Kafka, etc.)
   */
  private async publishToEventBus(event: DomainEvent): Promise<void> {
    // For MVP implementation, we'll mock this
    // In production, this would publish to Redis, Kafka, or other message queue

    if (process.env.MOCK_EXTERNAL_SERVICES === 'true') {
      console.log(`[MOCK] Publishing event to event bus:`, {
        id: event.id,
        type: event.type,
        aggregate: `${event.aggregateType}:${event.aggregateId}`,
      });
      return;
    }

    // Real implementation would look like:
    // await this.redisClient.publish('orchestration-events', JSON.stringify(event));
    // or
    // await this.kafkaProducer.send({
    //   topic: 'orchestration-events',
    //   messages: [{ value: JSON.stringify(event) }]
    // });
  }

  /**
   * Subscribe to events from other services
   */
  async subscribe(
    eventTypes: string[],
    handler: (event: DomainEvent) => Promise<void>
  ): Promise<void> {
    // For MVP implementation, we'll mock this
    if (process.env.MOCK_EXTERNAL_SERVICES === 'true') {
      console.log(`[MOCK] Subscribing to events:`, eventTypes);
      return;
    }

    // Real implementation would look like:
    // await this.redisClient.subscribe('orchestration-events');
    // this.redisClient.on('message', async (channel, message) => {
    //   const event = JSON.parse(message) as DomainEvent;
    //   if (eventTypes.includes(event.type)) {
    //     await handler(event);
    //   }
    // });
  }

  /**
   * Create workflow-specific events
   */
  async emitWorkflowEvent(
    workflowId: string,
    eventType: string,
    data: Record<string, unknown>,
    metadata?: Partial<EventMetadata>
  ): Promise<void> {
    await this.emit({
      type: eventType,
      aggregateId: workflowId,
      aggregateType: 'workflow',
      data,
      metadata: {
        source: 'orchestration-service',
        ...metadata,
      },
    });
  }

  /**
   * Create task-specific events
   */
  async emitTaskEvent(
    taskId: string,
    eventType: string,
    data: Record<string, unknown>,
    metadata?: Partial<EventMetadata>
  ): Promise<void> {
    await this.emit({
      type: eventType,
      aggregateId: taskId,
      aggregateType: 'task',
      data,
      metadata: {
        source: 'orchestration-service',
        ...metadata,
      },
    });
  }

  /**
   * Create project-specific events
   */
  async emitProjectEvent(
    projectId: string,
    eventType: string,
    data: Record<string, unknown>,
    metadata?: Partial<EventMetadata>
  ): Promise<void> {
    await this.emit({
      type: eventType,
      aggregateId: projectId,
      aggregateType: 'project',
      data,
      metadata: {
        source: 'orchestration-service',
        ...metadata,
      },
    });
  }

  /**
   * Handle incoming events from other services
   */
  async handleIncomingEvent(event: DomainEvent): Promise<void> {
    console.log('Handling incoming event:', {
      type: event.type,
      aggregateType: event.aggregateType,
      aggregateId: event.aggregateId,
    });

    try {
      switch (event.type) {
        case 'prd_processed':
          await this.handlePrdProcessedEvent(event);
          break;

        case 'task_completed':
          await this.handleTaskCompletedEvent(event);
          break;

        case 'agent_status_changed':
          await this.handleAgentStatusChangedEvent(event);
          break;

        default:
          console.log(`Unhandled event type: ${event.type}`);
      }
    } catch (error) {
      console.error('Error handling incoming event:', error);
      // In production, this would trigger retry logic or dead letter queue
    }
  }

  /**
   * Handle PRD processed event from PRD Ingestion Service
   */
  private async handlePrdProcessedEvent(event: DomainEvent): Promise<void> {
    const { projectId, prdId } = event.data;

    console.log(
      `PRD processed for project ${projectId}, triggering workflow creation`
    );

    // This would typically trigger workflow creation
    // For now, we'll just log the event
    await this.emitProjectEvent(
      projectId as string,
      'prd_ready_for_orchestration',
      { prdId },
      { causationId: event.id }
    );
  }

  /**
   * Handle task completed event
   */
  private async handleTaskCompletedEvent(event: DomainEvent): Promise<void> {
    const { taskId, projectId, agentId } = event.data;

    console.log(`Task ${taskId} completed by agent ${agentId}`);

    // Update agent status back to idle
    // In a real implementation, this would be handled by the workflow service
    await this.emitWorkflowEvent(
      projectId as string,
      'task_completion_processed',
      { taskId, agentId },
      { causationId: event.id }
    );
  }

  /**
   * Handle agent status changed event
   */
  private async handleAgentStatusChangedEvent(
    event: DomainEvent
  ): Promise<void> {
    const { agentId, oldStatus, newStatus } = event.data;

    console.log(
      `Agent ${agentId} status changed from ${oldStatus} to ${newStatus}`
    );

    // This could trigger task reassignment logic if an agent goes offline
    if (newStatus === 'error' || newStatus === 'maintenance') {
      await this.emit({
        type: 'agent_unavailable',
        aggregateId: agentId as string,
        aggregateType: 'agent',
        data: { oldStatus, newStatus },
        metadata: {
          source: 'orchestration-service',
          causationId: event.id,
        },
      });
    }
  }
}
