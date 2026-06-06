import { NextResponse } from "next/server";

const azure = {
  apiKey:     process.env.AZURE_OPENAI_API_KEY     || '',
  endpoint:   process.env.AZURE_OPENAI_ENDPOINT    || 'https://gg-m6929xq6-eastus2.cognitiveservices.azure.com/',
  apiVersion: process.env.AZURE_OPENAI_API_VERSION || '2025-01-01-preview',
  deployment: process.env.AZURE_OPENAI_DEPLOYMENT  || 'gpt-4.1',
};

async function callAzure(messages, maxTokens = 600) {
  const url = `${azure.endpoint}openai/deployments/${azure.deployment}/chat/completions?api-version=${azure.apiVersion}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'api-key': azure.apiKey },
    body: JSON.stringify({ messages, max_tokens: maxTokens, temperature: 0.3 }),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Azure OpenAI ${res.status}: ${err}`);
  }
  const data = await res.json();
  return data.choices[0].message.content;
}

export async function POST(request) {
  try {
    const { action, data } = await request.json();

    if (action === 'summary') {
      const notesText = (data.notes || [])
        .map(n => `### ${n.title}\n${n.content}`)
        .join('\n\n');
      const probsText = (data.problems || [])
        .map(p => `- ${p.title}${p.notes ? ': ' + p.notes.slice(0, 200) : ''}`)
        .join('\n');

      const raw = await callAzure([
        {
          role: 'system',
          content: 'DSA study assistant. Output ONLY valid JSON, no markdown fences. Terse bullet points. No helping verbs. Handwritten revision note style.',
        },
        {
          role: 'user',
          content: `Topic: ${data.topicName}\n\nNotes:\n${notesText}\n\nProblems practiced:\n${probsText}\n\nReturn JSON:\n{"overview":"2 sentences max, no helping verbs","keyConcepts":["..."],"complexity":["O(x) — why"],"pitfalls":["watch X"],"problems":["title"]}\n\nMax: 6 keyConcepts, 3 complexity, 3 pitfalls.`,
        },
      ], 700);

      const match = raw.match(/\{[\s\S]*\}/);
      if (!match) throw new Error('No JSON in response');
      const parsed = JSON.parse(match[0]);
      return NextResponse.json({
        summary: { ...parsed, generatedAt: Date.now(), docCount: (data.notes || []).length },
      });
    }

    if (action === 'revision') {
      const recentText = (data.recentItems || [])
        .slice(0, 8)
        .map(i =>
          `[RECENT – ${i.topicName}] ${i.title}${i.content ? '\n' + i.content.slice(0, 450) : ''}`
        )
        .join('\n\n');

      const dueText = (data.dueItems || [])
        .slice(0, 10)
        .map(i =>
          `[DUE – ${i.topicName}] ${i.title}${i.content ? ': ' + i.content.slice(0, 120) : ''}`
        )
        .join('\n');

      const sections = [];
      if (recentText) sections.push(`== Studied in last 2 days (give detailed recall bullets) ==\n${recentText}`);
      if (dueText) sections.push(`== Due for revision (brief reminder bullets) ==\n${dueText}`);

      const raw = await callAzure([
        {
          role: 'system',
          content: 'DSA tutor. Quick revision brief. Terse • bullets only. No helping verbs. No intro. Group by topic. Recent items: full recall with key details. Due items: one-liner reminders.',
        },
        {
          role: 'user',
          content: `${sections.join('\n\n')}\n\nWrite revision brief. Start directly with bullets.`,
        },
      ], 500);

      return NextResponse.json({ notes: raw.trim() });
    }

    if (action === 'emoji') {
      const raw = await callAzure([
        { role: 'system', content: 'Return ONLY a single emoji that best represents this DSA/CS topic. Nothing else — no text, no punctuation.' },
        { role: 'user', content: `Topic: ${data.topicName}` },
      ], 10);
      const match = raw.trim().match(/\p{Extended_Pictographic}/u);
      return NextResponse.json({ emoji: match ? match[0] : '📌' });
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    console.error('AI route error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
