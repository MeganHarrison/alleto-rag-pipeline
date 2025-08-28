import { Project, Meeting, ProjectAssignment } from './types';

export class ProjectAssigner {
  constructor(private projectContext: any) {}

  async assignProject(meeting: Meeting): Promise<ProjectAssignment> {
    const signals = this.extractSignals(meeting);
    const scores = this.calculateProjectScores(signals);
    
    // Find best match
    const bestMatch = scores.reduce((best, current) => 
      current.score > best.score ? current : best
    );
    
    return {
      projectId: bestMatch.projectId,
      confidence: bestMatch.confidence,
      signals: bestMatch.signals,
      context: {
        projectPhase: bestMatch.project.current_phase,
        teamMembers: bestMatch.project.team_members,
        recentActivity: bestMatch.project.last_activity
      }
    };
  }

  private extractSignals(meeting: Meeting): any {
    return {
      title: meeting.title.toLowerCase(),
      participants: meeting.participants.map(p => p.toLowerCase()),
      keywords: this.extractKeywords(meeting.transcript_text),
      mentions: this.extractProjectMentions(meeting.transcript_text),
      date: new Date(meeting.date)
    };
  }

  private calculateProjectScores(signals: any): any[] {
    return this.projectContext.projects.map((project: Project) => {
      let score = 0;
      const matchedSignals = [];
      
      // Title matching
      if (signals.title.includes(project.name.toLowerCase())) {
        score += 30;
        matchedSignals.push('title_match');
      }
      
      // Participant matching
      const participantMatches = signals.participants.filter((p: string) =>
        project.team_members.some((tm: string) => tm.toLowerCase().includes(p))
      );
      if (participantMatches.length > 0) {
        score += 10 * participantMatches.length;
        matchedSignals.push(`participants_${participantMatches.length}`);
      }
      
      // Keyword matching
      const keywordMatches = signals.keywords.filter((k: string) =>
        project.keywords.includes(k)
      );
      score += 5 * keywordMatches.length;
      if (keywordMatches.length > 0) {
        matchedSignals.push(`keywords_${keywordMatches.length}`);
      }
      
      // Direct mentions
      if (signals.mentions.includes(project.name.toLowerCase())) {
        score += 50;
        matchedSignals.push('direct_mention');
      }
      
      // Calculate confidence (0-1)
      const maxPossibleScore = 100;
      const confidence = Math.min(score / maxPossibleScore, 1);
      
      return {
        projectId: project.id,
        project,
        score,
        confidence,
        signals: matchedSignals
      };
    });
  }

  private extractKeywords(text: string): string[] {
    // Extract domain-specific keywords
    const keywords = [];
    const commonTerms = ['meeting', 'discuss', 'about', 'the', 'and', 'or'];
    
    const words = text.toLowerCase()
      .split(/\s+/)
      .filter(w => w.length > 4 && !commonTerms.includes(w));
    
    // Get most frequent terms
    const frequency: Record<string, number> = {};
    words.forEach(word => {
      frequency[word] = (frequency[word] || 0) + 1;
    });
    
    return Object.entries(frequency)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20)
      .map(([word]) => word);
  }

  private extractProjectMentions(text: string): string[] {
    const mentions = [];
    const lowerText = text.toLowerCase();
    
    this.projectContext.projects.forEach((project: Project) => {
      if (lowerText.includes(project.name.toLowerCase())) {
        mentions.push(project.name.toLowerCase());
      }
      // Check aliases
      project.aliases?.forEach((alias: string) => {
        if (lowerText.includes(alias.toLowerCase())) {
          mentions.push(project.name.toLowerCase());
        }
      });
    });
    
    return [...new Set(mentions)];
  }
}
