// Optional AI reader for unusual khata sentences (Vercel serverless function).
// Keys stay on the server: set GEMINI_API_KEY and/or GROQ_API_KEY in Vercel → Settings → Environment Variables.
// The AI only PROPOSES events. The browser checks every number against what was said (verifyAI) and does the maths itself.
const PROMPT = (text, customers, catalogue) => `You read one spoken line from an Indian kirana shop's khata (any Indian language, Hinglish or English).
Return ONLY JSON: {"events":[...]} where each event is
{"who": customer name as said (or "speaker" for I/maine/मैंने, or null), "kind": "take"|"pay"|"return"|"discount",
 "amount": number in rupees exactly as said (digits or words converted) or null,
 "qty": number or null, "rate": rupees per unit or null,
 "relative": null or {"type":"half"|"full"|"minus"|"plus","of":"purchase"|"outstanding","by": number or null},
 "toOld": true if the payment is for an old/previous udhaar, "nothing": true if they paid nothing,
 "evidence": the exact words from the line this event comes from}.
"take" = the customer took goods (on udhaar or not). "pay" = the customer paid the shop. Never invent numbers. Never do arithmetic except qty × rate.
Known customers: ${customers.join(', ') || 'none'}. Price list: ${catalogue.map(c => `${c.name} ₹${c.price}`).join('; ')}.
Line: """${text}"""`;

async function gemini(prompt) {
  const key = process.env.GEMINI_API_KEY; if (!key) return null;
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`, { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0, responseMimeType: 'application/json' } }), signal: AbortSignal.timeout(9000) });
  if (!r.ok) throw new Error('gemini ' + r.status);
  const j = await r.json(); return JSON.parse(j.candidates?.[0]?.content?.parts?.[0]?.text || '{}');
}
async function groq(prompt) {
  const key = process.env.GROQ_API_KEY; if (!key) return null;
  const r = await fetch('https://api.groq.com/openai/v1/chat/completions', { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
    body: JSON.stringify({ model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile', temperature: 0, response_format: { type: 'json_object' }, messages: [{ role: 'user', content: prompt }] }), signal: AbortSignal.timeout(9000) });
  if (!r.ok) throw new Error('groq ' + r.status);
  const j = await r.json(); return JSON.parse(j.choices?.[0]?.message?.content || '{}');
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const ai = !!(process.env.GEMINI_API_KEY || process.env.GROQ_API_KEY);
  if (req.method === 'GET') return res.status(200).json({ ai });
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!ai) return res.status(503).json({ error: 'No AI key set; the rules reader is used.' });
  const { text = '', customers = [], catalogue = [] } = req.body || {};
  if (typeof text !== 'string' || !text.trim() || text.length > 400) return res.status(400).json({ error: 'Send one khata line (max 400 characters).' });
  const prompt = PROMPT(text, customers.slice(0, 50).map(String), catalogue.slice(0, 60));
  for (const [name, f] of [['gemini', gemini], ['groq', groq]]) {
    try { const out = await f(prompt); if (out && Array.isArray(out.events)) return res.status(200).json({ events: out.events.slice(0, 12), model: name }); }
    catch (e) { /* try the next provider */ }
  }
  return res.status(502).json({ error: 'AI reader unavailable; the rules reader is used.' });
}
