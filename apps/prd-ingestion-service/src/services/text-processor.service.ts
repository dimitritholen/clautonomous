import { randomUUID } from 'crypto';
import {
  TextSection,
  ProcessingResult,
  Requirement,
  RequirementCategory,
  EffortEstimate
} from '../types/prd.types';

export class TextProcessorService {
  /**
   * Process PRD text and extract requirements
   */
  public async processPRDText(
    prdId: string,
    content: string,
    format: 'text' | 'markdown' | 'pdf'
  ): Promise<ProcessingResult> {
    const startTime = Date.now();

    // Validate input
    if (!content || content.trim().length === 0) {
      throw new Error('Content cannot be empty');
    }

    try {
      // Parse content into sections
      const sections = this.parseSections(content, format);

      // Extract requirements from sections
      const requirements = this.extractRequirements(prdId, sections);

      // Calculate metadata
      const processingDuration = Date.now() - startTime;
      const totalWords = this.countWords(content);

      return {
        sections,
        requirements,
        metadata: {
          totalWords,
          totalSections: sections.length,
          processingDuration,
          confidence: this.calculateConfidence(requirements),
        },
      };
    } catch (error) {
      console.error('Text processing failed:', error);
      throw new Error(`Failed to process PRD text: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Parse content into logical sections
   */
  private parseSections(content: string, format: 'text' | 'markdown' | 'pdf'): TextSection[] {
    const sections: TextSection[] = [];

    if (format === 'markdown') {
      return this.parseMarkdownSections(content);
    } else {
      // For text and PDF, use simple paragraph-based parsing
      return this.parseTextSections(content);
    }
  }

  /**
   * Parse markdown content into sections based on headers
   */
  private parseMarkdownSections(content: string): TextSection[] {
    const sections: TextSection[] = [];
    const lines = content.split('\n');
    let currentSection: TextSection | null = null;
    let currentIndex = 0;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const headerMatch = line.match(/^(#{1,6})\s+(.+)$/);

      if (headerMatch) {
        // Save previous section
        if (currentSection) {
          currentSection.endIndex = currentIndex;
          sections.push(currentSection);
        }

        // Start new section
        currentSection = {
          heading: headerMatch[2].trim(),
          content: '',
          level: headerMatch[1].length,
          startIndex: currentIndex,
          endIndex: 0,
        };
      } else if (currentSection && line.trim()) {
        currentSection.content += line + '\n';
      }

      currentIndex += line.length + 1;
    }

    // Add final section
    if (currentSection) {
      currentSection.endIndex = currentIndex;
      sections.push(currentSection);
    }

    return sections;
  }

  /**
   * Parse plain text into sections based on double line breaks or keywords
   */
  private parseTextSections(content: string): TextSection[] {
    const sections: TextSection[] = [];
    const paragraphs = content.split(/\n\s*\n/);
    let currentIndex = 0;

    paragraphs.forEach((paragraph, index) => {
      const trimmed = paragraph.trim();
      if (trimmed.length > 0) {
        // Try to detect if this is a heading (all caps, short, ends with colon, etc.)
        const isHeading = this.detectHeading(trimmed);

        sections.push({
          heading: isHeading ? trimmed : `Section ${index + 1}`,
          content: isHeading ? '' : trimmed,
          level: isHeading ? 1 : 2,
          startIndex: currentIndex,
          endIndex: currentIndex + trimmed.length,
        });
      }
      currentIndex += paragraph.length + 2; // +2 for \n\n
    });

    return sections;
  }

  /**
   * Detect if a line of text is likely a heading
   */
  private detectHeading(text: string): boolean {
    // Short text, all caps, or ends with colon
    return (
      text.length < 50 &&
      (text === text.toUpperCase() ||
       text.endsWith(':') ||
       /^[A-Z][a-z\s]+$/.test(text))
    );
  }

  /**
   * Extract requirements from parsed sections
   */
  private extractRequirements(prdId: string, sections: TextSection[]): Requirement[] {
    const requirements: Requirement[] = [];

    sections.forEach(section => {
      const sectionRequirements = this.extractFromSection(prdId, section);
      requirements.push(...sectionRequirements);
    });

    return requirements;
  }

  /**
   * Extract requirements from a single section
   */
  private extractFromSection(prdId: string, section: TextSection): Requirement[] {
    const requirements: Requirement[] = [];
    const content = section.content.toLowerCase();

    // Look for requirement indicators
    const requirementPatterns = [
      /(?:must|shall|required?|need(?:s|ed)?)\s+(?:to\s+)?([^.!?]+)/gi,
      /(?:should|ought\s+to|expected?\s+to)\s+([^.!?]+)/gi,
      /(?:could|might|may|optional(?:ly)?)\s+([^.!?]+)/gi,
      /(?:will\s+not|won't|shall\s+not|must\s+not)\s+([^.!?]+)/gi,
    ];

    const categoryMap: RequirementCategory[] = ['must', 'should', 'could', 'wont'];

    requirementPatterns.forEach((pattern, index) => {
      const matches = [...section.content.matchAll(pattern)];

      matches.forEach(match => {
        const description = match[1]?.trim();
        if (description && description.length > 10) {
          requirements.push({
            id: randomUUID(),
            prdId,
            type: this.determineRequirementType(description),
            description: description.charAt(0).toUpperCase() + description.slice(1),
            priority: this.determinePriority(categoryMap[index]),
            confidence: this.calculateMatchConfidence(match[0]),
            dependencies: [],
            tags: this.extractTags(section.heading, description),
            category: categoryMap[index],
            estimatedEffort: this.estimateEffort(description),
            acceptanceCriteria: this.generateAcceptanceCriteria(description),
          });
        }
      });
    });

    return requirements;
  }

  /**
   * Determine requirement type based on content
   */
  private determineRequirementType(description: string): 'functional' | 'non_functional' | 'technical' | 'business' {
    const lowerDesc = description.toLowerCase();

    if (lowerDesc.includes('performance') || lowerDesc.includes('security') ||
        lowerDesc.includes('scalability') || lowerDesc.includes('reliability')) {
      return 'non_functional';
    }

    if (lowerDesc.includes('database') || lowerDesc.includes('api') ||
        lowerDesc.includes('architecture') || lowerDesc.includes('technology')) {
      return 'technical';
    }

    if (lowerDesc.includes('business') || lowerDesc.includes('revenue') ||
        lowerDesc.includes('cost') || lowerDesc.includes('market')) {
      return 'business';
    }

    return 'functional';
  }

  /**
   * Determine priority based on category
   */
  private determinePriority(category: RequirementCategory): 'low' | 'medium' | 'high' | 'critical' {
    switch (category) {
      case 'must': return 'critical';
      case 'should': return 'high';
      case 'could': return 'medium';
      case 'wont': return 'low';
      default: return 'medium';
    }
  }

  /**
   * Calculate confidence score for a match
   */
  private calculateMatchConfidence(matchText: string): number {
    // Higher confidence for longer, more specific matches
    const baseConfidence = 0.6;
    const lengthBonus = Math.min(matchText.length / 100, 0.3);
    const specificityBonus = (matchText.match(/\b(specific|exactly|precisely|must)\b/gi) || []).length * 0.05;

    return Math.min(baseConfidence + lengthBonus + specificityBonus, 1.0);
  }

  /**
   * Extract relevant tags from heading and description
   */
  private extractTags(heading: string, description: string): string[] {
    const tags: string[] = [];
    const text = (heading + ' ' + description).toLowerCase();

    // Common domain tags
    const domainTags = ['auth', 'api', 'ui', 'database', 'security', 'performance', 'mobile', 'web'];
    domainTags.forEach(tag => {
      if (text.includes(tag)) {
        tags.push(tag);
      }
    });

    return [...new Set(tags)]; // Remove duplicates
  }

  /**
   * Estimate effort based on description complexity
   */
  private estimateEffort(description: string): EffortEstimate {
    const complexity = this.calculateComplexity(description);

    if (complexity < 0.3) return 'small';
    if (complexity < 0.7) return 'medium';
    return 'large';
  }

  /**
   * Calculate complexity score for effort estimation
   */
  private calculateComplexity(description: string): number {
    let complexity = 0;

    // Length factor
    complexity += Math.min(description.length / 200, 0.4);

    // Complexity keywords
    const complexityKeywords = ['integrate', 'complex', 'advanced', 'multiple', 'custom', 'algorithm'];
    complexityKeywords.forEach(keyword => {
      if (description.toLowerCase().includes(keyword)) {
        complexity += 0.15;
      }
    });

    // Technical terms increase complexity
    const technicalTerms = ['api', 'database', 'encryption', 'authentication', 'architecture'];
    technicalTerms.forEach(term => {
      if (description.toLowerCase().includes(term)) {
        complexity += 0.1;
      }
    });

    return Math.min(complexity, 1.0);
  }

  /**
   * Generate acceptance criteria based on description
   */
  private generateAcceptanceCriteria(description: string): string[] {
    const criteria: string[] = [];

    // Basic validation criteria
    criteria.push(`Given the requirement "${description.substring(0, 50)}...", when implemented, then it should function as described`);

    // Add specific criteria based on content
    const lowerDesc = description.toLowerCase();
    if (lowerDesc.includes('user')) {
      criteria.push('User interface should be intuitive and user-friendly');
    }
    if (lowerDesc.includes('data')) {
      criteria.push('Data should be validated and stored securely');
    }
    if (lowerDesc.includes('performance')) {
      criteria.push('Performance requirements should be met within acceptable limits');
    }

    return criteria;
  }

  /**
   * Calculate overall confidence score
   */
  private calculateConfidence(requirements: Requirement[]): number {
    if (requirements.length === 0) return 0;

    const avgConfidence = requirements.reduce((sum, req) => sum + req.confidence, 0) / requirements.length;
    return Math.round(avgConfidence * 100) / 100;
  }

  /**
   * Count words in text
   */
  private countWords(text: string): number {
    return text.split(/\s+/).filter(word => word.length > 0).length;
  }
}