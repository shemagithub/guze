import { FAQ_ENTRIES, GUZE_BRAND, PROHIBITED_KEYWORDS, QUICK_TOPICS } from './knowledgeBase';

function normalize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(text) {
  return normalize(text)
    .split(' ')
    .filter((word) => word.length > 2);
}

function scoreEntry(entry, normalizedInput, tokens) {
  let score = 0;

  for (const keyword of entry.keywords) {
    const normalizedKeyword = normalize(keyword);
    if (normalizedInput.includes(normalizedKeyword)) {
      score += normalizedKeyword.split(' ').length >= 3 ? 12 : 8;
    }
  }

  const questionTokens = tokenize(entry.question);
  for (const token of tokens) {
    if (questionTokens.includes(token)) score += 2;
    for (const keyword of entry.keywords) {
      if (normalize(keyword).includes(token)) score += 1;
    }
  }

  if (entry.category && normalizedInput.includes(normalize(entry.category))) {
    score += 3;
  }

  return score;
}

function isProhibitedRequest(message) {
  const normalized = normalize(message);
  return PROHIBITED_KEYWORDS.some((term) => normalized.includes(normalize(term)));
}

function isGreeting(message) {
  return /^(hi|hello|hey|good morning|good afternoon|good evening|greetings|howdy)\b/.test(
    normalize(message)
  );
}

function isThanks(message) {
  return /\b(thank you|thanks|thank u|appreciate it|cheers)\b/.test(normalize(message));
}

function isBye(message) {
  return /\b(bye|goodbye|see you|talk later)\b/.test(normalize(message));
}

export function getBotReply(userMessage) {
  const trimmed = userMessage.trim();
  if (!trimmed) {
    return {
      text: 'Please type a question and I will guide you.',
      suggestions: QUICK_TOPICS.slice(0, 4),
    };
  }

  if (isProhibitedRequest(trimmed)) {
    return {
      text:
        'I appreciate your interest, but GUZE cannot create designs involving hate speech, explicit content, political propaganda, copyrighted logos without permission, gang symbols, extremist content, or any offensive material. I would be happy to help you explore a creative and appropriate design idea instead.',
      suggestions: ['Custom shoe customization', 'Can you help me design something?'],
    };
  }

  if (isGreeting(trimmed)) {
    return {
      text: `Hello! I'm the official GUZE virtual assistant. GUZE helps you express your story through custom shoes, artwork, creative experiences, and art supplies.\n\n"${GUZE_BRAND.tagline}"\n\nHow can I help you today?`,
      suggestions: QUICK_TOPICS.slice(0, 4),
    };
  }

  if (isThanks(trimmed)) {
    return {
      text:
        'You are welcome! If you need anything else — orders, custom shoes, payments, or delivery — I am here to help.',
      suggestions: ['Contact support', 'How do I place an order?'],
    };
  }

  if (isBye(trimmed)) {
    return {
      text:
        'Thank you for chatting with GUZE. Have a creative day, and remember — your step, your story!',
      suggestions: [],
    };
  }

  const normalizedInput = normalize(trimmed);
  const tokens = tokenize(trimmed);

  let bestMatch = null;
  let bestScore = 0;

  for (const entry of FAQ_ENTRIES) {
    const score = scoreEntry(entry, normalizedInput, tokens);
    if (score > bestScore) {
      bestScore = score;
      bestMatch = entry;
    }
  }

  if (bestMatch && bestScore >= 4) {
    const prefix =
      bestScore >= 10
        ? 'Here is what you need to know:'
        : 'I can help with that. Here is what I found:';

    return {
      text: `${prefix}\n\n**${bestMatch.question}**\n${bestMatch.answer}`,
      suggestions: getRelatedSuggestions(bestMatch.category),
    };
  }

  return {
    text:
      `I want to make sure I help you correctly. I could not find an exact match for that question.\n\nYou can ask about:\n• Custom shoes & design help\n• Orders, payments & delivery\n• Account & profile settings\n• Art supplies & painting sessions\n• Returns, refunds & support\n\nOr contact us on WhatsApp at ${GUZE_BRAND.whatsapp} during business hours (${GUZE_BRAND.hours.weekdays}).`,
    suggestions: QUICK_TOPICS,
  };
}

function getRelatedSuggestions(category) {
  const related = FAQ_ENTRIES.filter((entry) => entry.category === category)
    .slice(0, 3)
    .map((entry) => entry.question);

  if (related.length >= 2) return related;

  return QUICK_TOPICS.slice(0, 3);
}

export { QUICK_TOPICS };
