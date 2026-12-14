const FILLER_WORDS = ['um', 'uh', 'ah', 'like', 'basically', 'actually', 'you know', 'literally', 'sort of', 'kind of'];

export function isGeminiConfigured() {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 10);
}

async function callGeminiJson(systemPrompt, userPrompt) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.5,
      },
    }),
  });

  if (!res.ok) {
    throw new Error(`Gemini API returned ${res.status}`);
  }
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) return null;
  return JSON.parse(text);
}

function analyzeTextMetrics(text, durationSeconds = 60) {
  const clean = String(text || '').trim();
  const words = clean ? clean.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const sentences = clean ? clean.split(/[.!?]+/).filter((s) => s.trim().length > 0) : [];
  const sentenceCount = Math.max(1, sentences.length);
  const wpm = durationSeconds > 0 ? Math.round((wordCount / durationSeconds) * 60) : 0;

  const lower = clean.toLowerCase();
  const detectedFillers = [];
  for (const fw of FILLER_WORDS) {
    const regex = new RegExp(`\\b${fw}\\b`, 'gi');
    const matches = lower.match(regex);
    if (matches && matches.length > 0) {
      detectedFillers.push({ word: fw, count: matches.length });
    }
  }
  const fillerCount = detectedFillers.reduce((s, f) => s + f.count, 0);

  const uniqueWords = new Set(words.map((w) => w.toLowerCase().replace(/[^a-z0-9-]/g, '')).filter(Boolean));
  const lexicalDiversity = wordCount > 0 ? uniqueWords.size / wordCount : 0;

  const grammarNotes = [];
  if (/\bi\s+is\b|\bthey\s+was\b|\bwe\s+was\b/i.test(clean)) {
    grammarNotes.push('Check subject-verb agreement (e.g., "I am", "they were", "we were").');
  }
  if (/\bdidn't\s+\w+ed\b|\bdid\s+not\s+\w+ed\b/i.test(clean)) {
    grammarNotes.push('After "did/didn’t", use the base verb form (e.g., "didn’t go", not "didn’t went").');
  }
  if (/\bmore\s+better\b|\bmore\s+faster\b/i.test(clean)) {
    grammarNotes.push('Avoid double comparatives ("better" or "faster", not "more better").');
  }
  if (wordCount > 32 && sentenceCount === 1) {
    grammarNotes.push('Break long run-on thoughts into shorter, clearer sentences.');
  }

  return {
    wordCount,
    sentenceCount,
    wpm,
    fillerCount,
    detectedFillers,
    lexicalDiversity,
    grammarNotes,
  };
}

function clampScore(n) {
  return Math.max(1, Math.min(10, Math.round(n * 10) / 10));
}

export async function evaluateSpeech({ topic, transcript, durationSeconds, targetWords = [] }) {
  const m = analyzeTextMetrics(transcript, durationSeconds);

  if (isGeminiConfigured()) {
    try {
      const gem = await callGeminiJson(
        'You are an expert executive communication & English coach. Return JSON only with keys: grammarScore (1-10), vocabularyScore (1-10), fluencyScore (1-10), pronunciationScore (1-10), overallScore (1-10), grammarFeedback (string), vocabularyFeedback (string), suggestions (array of 3 strings).',
        `Topic: ${topic}\nDurationSeconds: ${durationSeconds}\nWPM: ${m.wpm}\nFillerCount: ${m.fillerCount}\nTargetWords: ${targetWords.join(', ')}\nTranscript:\n${transcript}`
      );
      if (gem && typeof gem.overallScore === 'number') {
        return { ...gem, metrics: m, engine: 'gemini' };
      }
    } catch {
      // Fall through cleanly to local analyzer
    }
  }

  const lengthFactor = Math.min(1, m.wordCount / 55);
  const fillerPenalty = Math.min(3.5, m.fillerCount * 0.6);
  const paceBonus = m.wpm >= 110 && m.wpm <= 155 ? 1.2 : m.wpm > 0 ? 0.5 : 0;

  const grammarScore = clampScore(6.8 + lengthFactor * 2.2 - m.grammarNotes.length * 1.1);
  const vocabularyScore = clampScore(5 + m.lexicalDiversity * 4.5 + (targetWords.filter((tw) => transcript.toLowerCase().includes(tw.toLowerCase())).length * 0.5));
  const fluencyScore = clampScore(5 + lengthFactor * 3 + paceBonus - fillerPenalty);
  const pronunciationScore = clampScore(m.wordCount > 10 ? 7.2 + paceBonus * 0.5 - fillerPenalty * 0.3 : 5);
  const overallScore = clampScore((grammarScore + vocabularyScore + fluencyScore + pronunciationScore) / 4);

  const suggestions = [];
  if (m.wordCount < 35) suggestions.push('Aim for at least 60–90 words by adding one concrete real-world example.');
  if (m.fillerCount > 0) suggestions.push(`Replace filler words (${m.detectedFillers.map((f) => f.word).join(', ')}) with a 1-second silent pause.`);
  if (m.wpm > 160) suggestions.push('Slow your pacing slightly toward 125–150 WPM so key points land clearly.');
  if (m.wpm > 0 && m.wpm < 105) suggestions.push('Build steady momentum (120–145 WPM) by outlining 3 bullet points before speaking.');
  if (m.grammarNotes.length > 0) suggestions.push(...m.grammarNotes);
  if (suggestions.length === 0) suggestions.push('Strong clarity and pacing! Next, add one quantified metric or stronger closing takeaway.');

  return {
    grammarScore,
    vocabularyScore,
    fluencyScore,
    pronunciationScore,
    overallScore,
    grammarFeedback: m.grammarNotes[0] || 'Clean sentence construction with good clarity.',
    vocabularyFeedback: `Lexical variety: ${Math.round(m.lexicalDiversity * 100)}% across ${m.wordCount} words.`,
    suggestions: suggestions.slice(0, 4),
    metrics: m,
    engine: 'local-nlp',
  };
}

export async function runConversationTurn({ scenario, personality, difficulty, history = [], userMessage }) {
  const m = analyzeTextMetrics(userMessage, 20);

  if (isGeminiConfigured()) {
    try {
      const gem = await callGeminiJson(
        `You are playing the role of "${personality}" in scenario "${scenario}" at "${difficulty}" level. Reply naturally in 2-4 sentences, then provide grammar correction, a better natural/professional alternative sentence, and 2-3 recommended vocabulary words. Return JSON with keys: reply (string), grammarCorrection (string), betterSentence (string), recommendedVocab (string[]).`,
        `Conversation history:\n${history.slice(-6).map((h) => `${h.role}: ${h.text}`).join('\n')}\nUser: ${userMessage}`
      );
      if (gem && gem.reply) {
        return { ...gem, engine: 'gemini' };
      }
    } catch {
      // Fallback below
    }
  }

  const lower = userMessage.toLowerCase();
  const hasQuestion = userMessage.includes('?');
  let reply = '';

  if (scenario.toLowerCase().includes('manager') || scenario.toLowerCase().includes('workplace')) {
    reply = hasQuestion
      ? `Good question! From a team perspective, let’s align on priorities and timeline first. What trade-off or deadline adjustment would help you deliver cleanly?`
      : `Thanks for walking me through that update clearly. How does that impact our Friday milestone, and do you need any unblocking from another team?`;
  } else if (scenario.toLowerCase().includes('introduce')) {
    reply = `Great to meet you! That is a really clear background. What specific project or engineering challenge are you most excited about working on right now?`;
  } else if (scenario.toLowerCase().includes('college') || scenario.toLowerCase().includes('friend')) {
    reply = `Totally fair point—I was thinking about the same thing after class! How are you planning to balance that with our project deadline this week?`;
  } else {
    reply = hasQuestion
      ? `That is a thoughtful question. Let’s break down the key options together—which approach sounds most practical from your side?`
      : `I see where you are coming from, and you explained your perspective well. Could you share one specific example to back that up?`;
  }

  if (personality.toLowerCase().includes('strict')) {
    reply = `${reply} Keep your next point concise and backed by one concrete fact.`;
  }

  const grammarCorrection =
    m.grammarNotes[0] ||
    (lower.startsWith('i am agree')
      ? 'Use "I agree" rather than "I am agree".'
      : m.wordCount < 5
      ? 'Try answering in a complete 1–2 sentence thought instead of a short fragment.'
      : 'Grammar looks solid! Keep verb tenses consistent.');

  const cleanedLead = userMessage.replace(/^(?!I\b)([A-Z])/, (c) => c.toLowerCase());
  const betterSentence =
    difficulty === 'Advanced' || difficulty === 'Principal'
      ? `"To align on our immediate priorities, ${cleanedLead}"`
      : `"That makes sense—from my perspective, ${cleanedLead}"`;

  return {
    reply,
    grammarCorrection,
    betterSentence,
    recommendedVocab: ['align', 'perspective', 'concise'],
    engine: 'local-nlp',
  };
}

export async function evaluateInterviewTurn({ type, question, answer, turnIndex }) {
  const m = analyzeTextMetrics(answer, 60);

  if (isGeminiConfigured()) {
    try {
      const gem = await callGeminiJson(
        `You are a senior ${type} interviewer. Evaluate the candidate answer and ask a smart follow-up question (unless turnIndex >= 3, then set followUpQuestion to null). Return JSON: relevanceScore (1-10), clarityScore (1-10), grammarScore (1-10), structureScore (1-10), overallScore (1-10), feedback (string), followUpQuestion (string | null).`,
        `Interview Type: ${type}\nQuestion: ${question}\nTurn: ${turnIndex}\nCandidate Answer: ${answer}`
      );
      if (gem && typeof gem.overallScore === 'number') {
        return { ...gem, engine: 'gemini' };
      }
    } catch {
      // Fallback
    }
  }

  const hasStarMarkers = /\b(situation|task|action|result|because|measured|reduced|improved|built|led|%)\b/i.test(answer);
  const relevanceScore = clampScore(m.wordCount >= 20 ? 7.5 + (hasStarMarkers ? 1.5 : 0) : 5.2);
  const clarityScore = clampScore(6.2 + Math.min(2.5, m.wordCount / 30) - m.fillerCount * 0.4);
  const grammarScore = clampScore(7.8 - m.grammarNotes.length * 1.2);
  const structureScore = clampScore(hasStarMarkers ? 8.4 : m.sentenceCount >= 3 ? 7.0 : 5.5);
  const overallScore = clampScore((relevanceScore + clarityScore + grammarScore + structureScore) / 4);

  const followUps = {
    HR: 'What would you handle differently if you faced that exact team situation again today?',
    Technical: 'What was the hardest edge case or failure mode in that implementation, and how did you verify it?',
    'Self-Intro': 'Which single achievement from that background best prepares you for this role?',
    Placement: 'Can you quantify the exact impact or metric that proved your approach worked?',
    Random: 'If constraints tightened by 50%, what trade-off would you make first?',
  };

  const feedback = [
    hasStarMarkers ? 'Strong structured framing with concrete action/outcome signals.' : 'Add clearer STAR structure (Situation → Action → Quantified Result).',
    m.grammarNotes[0] || 'Clear professional phrasing.',
  ].join(' ');

  return {
    relevanceScore,
    clarityScore,
    grammarScore,
    structureScore,
    overallScore,
    feedback,
    followUpQuestion: turnIndex >= 3 ? null : (followUps[type] || followUps.Random),
    engine: 'local-nlp',
  };
}

export async function runGdTurn({ topic, phase, userArgument }) {
  const m = analyzeTextMetrics(userArgument, 45);

  if (isGeminiConfigured()) {
    try {
      const gem = await callGeminiJson(
        `You are moderating a placement Group Discussion on "${topic}" during phase "${phase}". Generate 3 distinct AI participant replies (Priya - Optimist, Vikram - Skeptic/Cost, Ananya - Pragmatic) and evaluate the user's argument. Return JSON: participants (array of { name, role, message }), qualityScore (1-10), relevanceScore (1-10), reasoningScore (1-10), overallScore (1-10), suggestions (string[]).`,
        `User contribution (${phase}): ${userArgument}`
      );
      if (gem && Array.isArray(gem.participants)) {
        return { ...gem, engine: 'gemini' };
      }
    } catch {
      // Fallback
    }
  }

  const hasLogic = /\b(because|therefore|however|impact|evidence|cost|user|risk|data)\b/i.test(userArgument);
  const qualityScore = clampScore(6.5 + Math.min(2.5, m.wordCount / 25) - m.fillerCount * 0.4);
  const relevanceScore = clampScore(m.wordCount >= 12 ? 7.8 : 5.5);
  const reasoningScore = clampScore(hasLogic ? 8.3 : 6.4);
  const overallScore = clampScore((qualityScore + relevanceScore + reasoningScore) / 3);

  const participants = [
    {
      name: 'Priya',
      role: 'User-First Optimist',
      message: `Building on your point about ${topic.toLowerCase()}, the biggest upside is accessibility and long-term adoption when implemented cleanly.`,
    },
    {
      name: 'Vikram',
      role: 'Cost & Risk Skeptic',
      message: `I appreciate that angle, though we cannot overlook execution cost and real-world edge cases—how do we prevent unintended downsides?`,
    },
    {
      name: 'Ananya',
      role: 'Pragmatic Synthesizer',
      message: `Both points align if we take a phased approach: test on a small pilot group, measure clear outcomes, and adjust before scaling.`,
    },
  ];

  const suggestions = [];
  if (!hasLogic) suggestions.push('Use explicit reasoning connectors ("because", "however", "therefore") to strengthen your argument.');
  if (m.wordCount < 25) suggestions.push('Aim for a crisp 30–45 second point (around 45–65 words) with one concrete example.');
  if (suggestions.length === 0) suggestions.push('Great balanced GD entry! Try referencing another participant by name to show active listening.');

  return {
    participants,
    qualityScore,
    relevanceScore,
    reasoningScore,
    overallScore,
    suggestions,
    engine: 'local-nlp',
  };
}

export async function runDebateTurn({ topic, userStance, round, userArgument }) {
  const m = analyzeTextMetrics(userArgument, 60);
  const aiStance = userStance === 'Supporting' ? 'Opposing' : 'Supporting';

  if (isGeminiConfigured()) {
    try {
      const gem = await callGeminiJson(
        `You are debating "${topic}" taking the ${aiStance} stance against the user (${userStance}). Respond with a sharp, respectful 3-sentence counterargument and evaluate the user's round. Return JSON: counterargument (string), reasoningScore (1-10), clarityScore (1-10), relevanceScore (1-10), vocabularyScore (1-10), overallScore (1-10), feedback (string).`,
        `Round ${round} User Argument: ${userArgument}`
      );
      if (gem && gem.counterargument) {
        return { ...gem, aiStance, engine: 'gemini' };
      }
    } catch {
      // Fallback
    }
  }

  const hasWarrant = /\b(because|since|evidence|impact|therefore|however|while|concede)\b/i.test(userArgument);
  const reasoningScore = clampScore(hasWarrant ? 8.2 : 6.2);
  const clarityScore = clampScore(6.5 + Math.min(2.5, m.wordCount / 30));
  const relevanceScore = clampScore(m.wordCount >= 15 ? 8.0 : 5.8);
  const vocabularyScore = clampScore(6.0 + m.lexicalDiversity * 3.5);
  const overallScore = clampScore((reasoningScore + clarityScore + relevanceScore + vocabularyScore) / 4);

  const counterargument =
    aiStance === 'Opposing'
      ? `While I concede your point on "${topic}", that position overlooks practical implementation costs and edge-case risks. In reality, enforcing strict trade-offs without safeguards creates unintended bottlenecks that outweigh short-term gains.`
      : `That skepticism raises a fair caution, yet delaying progress on "${topic}" carries a steeper opportunity cost. With clear guardrails and phased validation, the long-term benefits decisively outweigh manageable transition risks.`;

  return {
    aiStance,
    counterargument,
    reasoningScore,
    clarityScore,
    relevanceScore,
    vocabularyScore,
    overallScore,
    feedback: hasWarrant
      ? 'Strong warrant and impact framing—now directly rebut the AI’s cost/risk claim in your next round.'
      : 'State your Claim → Warrant ("because...") → Real-world Impact clearly.',
    engine: 'local-nlp',
  };
}

export async function runSituationTurn({ scenario, userResponse }) {
  const m = analyzeTextMetrics(userResponse, 30);

  if (isGeminiConfigured()) {
    try {
      const gem = await callGeminiJson(
        `You are an AI roleplay character in the workplace scenario "${scenario}". Reply in character (2-3 sentences) and give constructive feedback on tone, professionalism, and clarity. Return JSON: characterReply (string), feedback (string), suggestedUpgrade (string), score (1-10).`,
        `User Response: ${userResponse}`
      );
      if (gem && gem.characterReply) {
        return { ...gem, engine: 'gemini' };
      }
    } catch {
      // Fallback
    }
  }

  const polite = /\b(please|thank|understand|appreciate|sorry|apologize|happy to|option|timeline|clarify)\b/i.test(userResponse);
  const score = clampScore((polite ? 8.2 : 6.4) + (m.wordCount >= 18 ? 0.8 : -0.5));

  return {
    characterReply: polite
      ? 'I appreciate how calmly you laid that out. That makes total sense—let’s move forward with your proposed next step and sync back tomorrow.'
      : 'Wait—I feel like you jumped straight to a demand without acknowledging the constraint on my side. Can we step back and clarify the options?',
    feedback: polite
      ? 'Professional, respectful tone with clear ownership.'
      : 'Open with brief empathy or shared context before stating your request or pushback.',
    suggestedUpgrade:
      'Try framing with: "I understand the urgency on your side; to protect quality, here are two clear options we can act on today."',
    score,
    engine: 'local-nlp',
  };
}

export async function generatePersonalCoachPlan(analyticsSnapshot) {
  if (isGeminiConfigured()) {
    try {
      const gem = await callGeminiJson(
        'You are an AI Personal Communication Coach. Analyze ONLY the provided real user metrics (never invent unrecorded scores). Return JSON: summary (string), weakAreas (string[]), dailyPlan (array of { title, module, reason }), motivation (string).',
        JSON.stringify(analyticsSnapshot)
      );
      if (gem && gem.summary) {
        return { ...gem, engine: 'gemini' };
      }
    } catch {
      // Fallback
    }
  }

  const {
    completedDays = 0,
    avgSpeaking = null,
    avgGrammar = null,
    avgInterview = null,
    avgListening = null,
    streakCurrent = 0,
  } = analyticsSnapshot;

  const weakAreas = [];
  const dailyPlan = [];

  if (avgGrammar !== null && avgGrammar < 75) {
    weakAreas.push(`Grammar accuracy (${avgGrammar}% quiz avg) needs targeted reinforcement.`);
    dailyPlan.push({
      title: '10-Min Grammar Lab Drill',
      module: 'grammar-lab',
      reason: 'Focus on tenses, articles, and error identification with instant explanations.',
    });
  }
  if (avgSpeaking !== null && avgSpeaking < 7.5) {
    weakAreas.push(`Speaking studio average (${avgSpeaking}/10) shows room to polish fluency & filler control.`);
    dailyPlan.push({
      title: '2-Min Speaking Studio Challenge',
      module: 'speaking',
      reason: 'Practice eliminating filler words with live WPM pacing feedback.',
    });
  }
  if (avgInterview !== null && avgInterview < 7.5) {
    weakAreas.push(`Mock interview score (${avgInterview}/10) can rise with tighter STAR outcomes.`);
    dailyPlan.push({
      title: '1 Technical or HR Mock Round',
      module: 'mock-interview',
      reason: 'Use Situation → Task → Action → Quantified Result.',
    });
  }
  if (avgListening !== null && avgListening < 75) {
    weakAreas.push(`Listening comprehension (${avgListening}%) benefits from listen-and-repeat drills.`);
    dailyPlan.push({
      title: 'Short Audio Comprehension Exercise',
      module: 'listening-lab',
      reason: 'Sharpen detail recall and vocal shadowing.',
    });
  }

  if (dailyPlan.length === 0) {
    dailyPlan.push(
      {
        title: 'Complete Today’s 60-Min Level Quest',
        module: 'training',
        reason: 'Builds consistent momentum across all 6 communication pillars.',
      },
      {
        title: '5-Min AI Conversation Partner Turn',
        module: 'ai-conversation',
        reason: 'Practice real-time responses with instant grammar upgrades.',
      },
      {
        title: 'Quick Grammar or Vocabulary Quiz',
        module: 'grammar-lab',
        reason: 'Establishes baseline diagnostic data for your personal coach.',
      }
    );
  }

  if (weakAreas.length === 0) {
    weakAreas.push(
      completedDays === 0
        ? 'Not enough completed assessments yet—finish one Speaking Studio session, Grammar quiz, or Daily Evaluation to pinpoint exact weak areas.'
        : 'Balanced progress across recorded modules—challenge yourself next in Debate Battle or GD Simulator.'
    );
  }

  const summary = `You have cleared ${completedDays} of 100 levels with a ${streakCurrent}-day streak. ${
    avgSpeaking !== null ? `Your recorded speaking average is ${avgSpeaking}/10. ` : ''
  }${
    avgGrammar !== null ? `Grammar Lab accuracy is ${avgGrammar}%. ` : ''
  }Focus on deliberate daily practice over speed.`;

  return {
    summary,
    weakAreas,
    dailyPlan: dailyPlan.slice(0, 4),
    motivation:
      streakCurrent > 0
        ? `${streakCurrent} days of consistency already! Keep protecting your daily practice block.`
        : 'Start one focused 5-minute module right now—momentum begins with the first completed rep.',
    engine: 'local-nlp',
  };
}
