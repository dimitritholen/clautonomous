import { randomUUID } from 'crypto';
import { PRD, Requirement } from '../types/prd.types';

/**
 * In-memory data store for PRDs and requirements
 * This is a temporary implementation until database integration is complete
 */
export class DataStoreService {
  private prds: Map<string, PRD> = new Map();
  private requirements: Map<string, Requirement[]> = new Map();

  /**
   * Create a new PRD
   */
  public async createPRD(prdData: Omit<PRD, 'id' | 'uploadedAt'>): Promise<PRD> {
    const prd: PRD = {
      ...prdData,
      id: randomUUID(),
      uploadedAt: new Date(),
    };

    this.prds.set(prd.id, prd);
    return prd;
  }

  /**
   * Get PRD by ID
   */
  public async getPRDById(id: string): Promise<PRD | null> {
    return this.prds.get(id) || null;
  }

  /**
   * Update PRD
   */
  public async updatePRD(id: string, updates: Partial<PRD>): Promise<PRD | null> {
    const prd = this.prds.get(id);
    if (!prd) return null;

    const updatedPRD = { ...prd, ...updates };
    this.prds.set(id, updatedPRD);
    return updatedPRD;
  }

  /**
   * Delete PRD
   */
  public async deletePRD(id: string): Promise<boolean> {
    const deleted = this.prds.delete(id);
    if (deleted) {
      this.requirements.delete(id);
    }
    return deleted;
  }

  /**
   * Get all PRDs with pagination
   */
  public async getAllPRDs(page: number = 1, limit: number = 10): Promise<{
    prds: PRD[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const allPRDs = Array.from(this.prds.values());
    const total = allPRDs.length;
    const totalPages = Math.ceil(total / limit);
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;

    const prds = allPRDs
      .sort((a, b) => b.uploadedAt.getTime() - a.uploadedAt.getTime())
      .slice(startIndex, endIndex);

    return {
      prds,
      total,
      page,
      totalPages,
    };
  }

  /**
   * Save requirements for a PRD
   */
  public async saveRequirements(prdId: string, requirements: Requirement[]): Promise<void> {
    this.requirements.set(prdId, requirements);

    // Update PRD with requirements
    const prd = this.prds.get(prdId);
    if (prd) {
      prd.requirements = requirements;
      this.prds.set(prdId, prd);
    }
  }

  /**
   * Get requirements for a PRD
   */
  public async getRequirements(prdId: string): Promise<Requirement[]> {
    return this.requirements.get(prdId) || [];
  }

  /**
   * Get requirements by category
   */
  public async getRequirementsByCategory(
    prdId: string,
    category: 'must' | 'should' | 'could' | 'wont'
  ): Promise<Requirement[]> {
    const requirements = this.requirements.get(prdId) || [];
    return requirements.filter(req => req.category === category);
  }

  /**
   * Search PRDs by title or content
   */
  public async searchPRDs(query: string, page: number = 1, limit: number = 10): Promise<{
    prds: PRD[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const lowerQuery = query.toLowerCase();
    const allPRDs = Array.from(this.prds.values());

    const filteredPRDs = allPRDs.filter(prd =>
      prd.title.toLowerCase().includes(lowerQuery) ||
      prd.content.toLowerCase().includes(lowerQuery)
    );

    const total = filteredPRDs.length;
    const totalPages = Math.ceil(total / limit);
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;

    const prds = filteredPRDs
      .sort((a, b) => b.uploadedAt.getTime() - a.uploadedAt.getTime())
      .slice(startIndex, endIndex);

    return {
      prds,
      total,
      page,
      totalPages,
    };
  }

  /**
   * Get PRD statistics
   */
  public async getStats(): Promise<{
    totalPRDs: number;
    prdsByStatus: Record<string, number>;
    totalRequirements: number;
    averageRequirementsPerPRD: number;
  }> {
    const allPRDs = Array.from(this.prds.values());
    const totalPRDs = allPRDs.length;

    const prdsByStatus = allPRDs.reduce((acc, prd) => {
      acc[prd.status] = (acc[prd.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const totalRequirements = Array.from(this.requirements.values())
      .reduce((sum, reqs) => sum + reqs.length, 0);

    const averageRequirementsPerPRD = totalPRDs > 0 ? totalRequirements / totalPRDs : 0;

    return {
      totalPRDs,
      prdsByStatus,
      totalRequirements,
      averageRequirementsPerPRD: Math.round(averageRequirementsPerPRD * 100) / 100,
    };
  }

  /**
   * Clear all data (for testing)
   */
  public async clearAll(): Promise<void> {
    this.prds.clear();
    this.requirements.clear();
  }
}

// Singleton instance
export const dataStore = new DataStoreService();