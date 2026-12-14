export interface SpeechEvaluationResponse {
  grammarScore: number;
  vocabularyScore: number;
  fluencyScore: number;
  pronunciationScore: number;
  overallScore: number;
  grammarFeedback: string;
  vocabularyFeedback: string;
  suggestions: string[];
  metrics: {
    wordCount: number;
    sentenceCount: number;
    wpm: number;
    fillerCount: number;
  };
  engine: 'gemini' | 'local-nlp';
}

export interface ConversationResponse {
  reply: string;
  grammarCorrection: string;
  betterSentence: string;
  recommendedVocab: string[];
  engine: 'gemini' | 'local-nlp';
}

export interface InterviewTurnResponse {
  relevanceScore: number;
  clarityScore: number;
  grammarScore: number;
  structureScore: number;
  overallScore: number;
  feedback: string;
  followUpQuestion: string | null;
  engine: 'gemini' | 'local-nlp';
}

export interface GdTurnResponse {
  participants: { name: string; role: string; message: string }[];
  qualityScore: number;
  relevanceScore: number;
  reasoningScore: number;
  overallScore: number;
  suggestions: string[];
  engine: 'gemini' | 'local-nlp';
}

export interface DebateTurnResponse {
  aiStance: 'Supporting' | 'Opposing';
  counterargument: string;
  reasoningScore: number;
  clarityScore: number;
  relevanceScore: number;
  vocabularyScore: number;
  overallScore: number;
  feedback: string;
  engine: 'gemini' | 'local-nlp';
}

export interface SituationTurnResponse {
  characterReply: string;
  feedback: string;
  suggestedUpgrade: string;
  score: number;
  engine: 'gemini' | 'local-nlp';
}

export interface CoachPlanResponse {
  summary: string;
  weakAreas: string[];
  dailyPlan: { title: string; module: string; reason: string }[];
  motivation: string;
  engine: 'gemini' | 'local-nlp';
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`Request failed (${res.status})`);
  }
  return (await res.json()) as T;
}

export const aiClient = {
  async getStatus(): Promise<{ geminiConfigured: boolean; mode: string }> {
    try {
      const res = await fetch('/api/ai/status');
      if (!res.ok) return { geminiConfigured: false, mode: 'offline' };
      return (await res.json()) as { geminiConfigured: boolean; mode: string };
    } catch {
      return { geminiConfigured: false, mode: 'offline' };
    }
  },

  evaluateSpeech(payload: {
    topic: string;
    transcript: string;
    durationSeconds: number;
    targetWords?: string[];
  }): Promise<SpeechEvaluationResponse> {
    return postJson<SpeechEvaluationResponse>('/api/ai/evaluate-speech', payload);
  },

  sendConversationTurn(payload: {
    scenario: string;
    personality: string;
    difficulty: string;
    history: { role: string; text: string }[];
    userMessage: string;
  }): Promise<ConversationResponse> {
    return postJson<ConversationResponse>('/api/ai/conversation', payload);
  },

  evaluateInterviewTurn(payload: {
    type: string;
    question: string;
    answer: string;
    turnIndex: number;
  }): Promise<InterviewTurnResponse> {
    return postJson<InterviewTurnResponse>('/api/ai/interview', payload);
  },

  runGdTurn(payload: {
    topic: string;
    phase: string;
    userArgument: string;
  }): Promise<GdTurnResponse> {
    return postJson<GdTurnResponse>('/api/ai/gd', payload);
  },

  runDebateTurn(payload: {
    topic: string;
    userStance: 'Supporting' | 'Opposing';
    round: number;
    userArgument: string;
  }): Promise<DebateTurnResponse> {
    return postJson<DebateTurnResponse>('/api/ai/debate', payload);
  },

  runSituationTurn(payload: {
    scenario: string;
    userResponse: string;
  }): Promise<SituationTurnResponse> {
    return postJson<SituationTurnResponse>('/api/ai/situation', payload);
  },

  getPersonalCoachPlan(snapshot: Record<string, unknown>): Promise<CoachPlanResponse> {
    return postJson<CoachPlanResponse>('/api/ai/coach', snapshot);
  },
};

export function speakTextAloud(text: string): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'en-US';
    utter.rate = 0.96;
    window.speechSynthesis.speak(utter);
  }
}
