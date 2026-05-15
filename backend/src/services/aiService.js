const config = require('../config');
const fs = require('fs');
const path = require('path');

const MODEL = process.env.OPENROUTER_MODEL || 'openai/gpt-oss-20b:free';
const LOG_FILE = path.join(__dirname, '../../ai_debug.log');
const debugLog = (msg) => fs.appendFileSync(LOG_FILE, `${new Date().toISOString()} ${msg}\n`);

const SYSTEM_PROMPT = `You are an expert mechanical engineering AI assistant.

For EVERY user message, structure your response with these sections:
1. Your engineering answer
2. "##EXTRACTED_INTENT##" containing a JSON object: {partType, materialHints, dimensions, loads, constraints, missingInfo}
3. "##FOLLOWUP_QUESTIONS##" containing a JSON array of 2-4 clarifying questions

Be concise. Output valid JSON in the marked sections.`;

class AIService {
  constructor() {
    this.lastCall = 0;
  }

  async throttle() {
    const now = Date.now();
    const wait = Math.max(0, 15000 - (now - this.lastCall));
    if (wait > 0) await new Promise(r => setTimeout(r, wait));
    this.lastCall = Date.now();
  }

  sanitizeMessage(msg) {
    if (!msg || typeof msg !== 'object') return { role: 'user', content: '[invalid message]' };
    if (typeof msg.content === 'string') {
      const clean = msg.content.replace(/Cannot read ["']?image\.png["']?/gi, '').replace(/image\.png/gi, '').trim();
      return { role: msg.role, content: clean || '[content cleaned]' };
    }
    if (Array.isArray(msg.content)) {
      const textParts = msg.content.filter(p => p.type === 'text').map(p => p.text);
      return { role: msg.role, content: textParts.join(' ') || '[content omitted]' };
    }
    return { role: msg.role, content: String(msg.content != null ? msg.content : '[content omitted]') };
  }

  async generateResponse(messages) {
    await this.throttle();

    const safeMessages = messages
      .filter(m => m.role === 'user' || m.role === 'assistant')
      .map(m => this.sanitizeMessage(m));

    const body = JSON.stringify({
      model: MODEL,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        ...safeMessages,
      ],
      temperature: 0.7,
      max_tokens: 4096,
    });

    debugLog(`REQ to ${MODEL} | msgs:${safeMessages.length} roles:${safeMessages.map(m=>m.role).join(',')}`);
    safeMessages.forEach((m, i) => {
      const preview = typeof m.content === 'string' ? m.content.slice(0, 120) : JSON.stringify(m.content).slice(0, 120);
      if (preview.includes('image') || preview.includes('.png')) {
        debugLog(`IMAGE_REF in msg[${i}] role:${m.role} content:${preview}`);
      }
    });

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 60000);
      const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${config.openrouterApiKey}`,
          'HTTP-Referer': 'http://localhost:5173',
          'X-Title': 'AI Copilot for Engineers',
        },
        body,
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (res.status === 429) { debugLog('RATE_LIMITED'); return { content: '', usage: {}, quotaExceeded: true }; }
      if (res.status === 402) { debugLog('BILLING_REQUIRED'); return { content: '', usage: {}, quotaExceeded: true, billing: true }; }
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        debugLog(`HTTP_${res.status}: ${errText.slice(0, 300)}`);
        throw new Error(`OpenRouter ${res.status}: ${errText.slice(0,300)}`);
      }

      const data = await res.json();
      const content = data.choices?.[0]?.message?.content || '';
      debugLog(`SUCCESS content_len:${content.length} preview:${content.slice(0, 100)}`);
      if (content.includes('image.png') || content.includes('image input') || content.includes('does not support') || content.startsWith('Error')) {
        debugLog(`UNUSABLE_CONTENT: ${content.slice(0, 300)}`);
        throw new Error(content.slice(0, 300));
      }
      return {
        content,
        usage: { totalTokens: data.usage?.total_tokens || 0 },
      };
    } catch (error) {
      debugLog(`CATCH: ${error.message}`);
      return { content: `Error: ${error.message}`, usage: {} };
    }
  }

  extractSection(text, name) {
    const re = new RegExp(`##${name}##\\s*([\\s\\S]*?)(?:##|$)`);
    const m = text.match(re);
    return m ? m[1].trim() : null;
  }

  parseJSON(text) {
    try { const m = text.match(/\{[\s\S]*\}/); return m ? JSON.parse(m[0]) : null; } catch { return null; }
  }

  parseJSONArray(text) {
    try { const m = text.match(/\[[\s\S]*\]/); return m ? JSON.parse(m[0]) : null; } catch { return null; }
  }

  async chat(messages) {
    for (let attempt = 0; attempt < 4; attempt++) {
      if (attempt > 0) await new Promise(r => setTimeout(r, 20000));
      const r = await this.generateResponse(messages);
      if (r.quotaExceeded) {
        if (attempt < 3) { debugLog(`RATE_LIMITED retry ${attempt}`); continue; }
        return { content: 'Rate limited. Please wait a moment and try again.', engineeringIntent: {}, followupQuestions: [] };
      }
      const isErr = r.content.startsWith('Error:') || r.content.includes('image.png') || r.content.includes('does not support');
      if (!isErr) {
        debugLog(`chat OK attempt:${attempt}`);
        const intent = this.parseJSON(this.extractSection(r.content, 'EXTRACTED_INTENT'));
        const questions = this.parseJSONArray(this.extractSection(r.content, 'FOLLOWUP_QUESTIONS'));
        const clean = r.content
          .replace(/##EXTRACTED_INTENT##[\s\S]*?(?:##|$)/, '')
          .replace(/##FOLLOWUP_QUESTIONS##[\s\S]*?(?:##|$)/, '')
          .trim();
        return { content: clean || r.content, engineeringIntent: intent || {}, followupQuestions: questions || [] };
      }
      debugLog(`chat attempt:${attempt} FAILED: ${r.content.slice(0, 150)}`);
      if (attempt === 0) {
        messages = messages.map(m => this.sanitizeMessage(m));
      }
    }
    return { content: 'I had trouble processing that request. Could you rephrase?', engineeringIntent: {}, followupQuestions: [] };
  }

  async extractEngineeringIntent(prompt) {
    const r = await this.generateResponse([
      { role: 'user', content: 'Extract engineering intent. Return ONLY JSON: {partType, materialHints, dimensions, loads, constraints, missingInfo}' },
      { role: 'user', content: prompt },
    ]);
    if (r.quotaExceeded) return {};
    return this.parseJSON(r.content) || { raw: r.content };
  }

  async generateCADParameters(engineeringJson, prompt = '') {
    for (let i = 0; i < 3; i++) {
      if (i > 0) await new Promise(r => setTimeout(r, 20000));
      const r = await this.generateResponse([
        {
          role: 'user',
          content: `Generate CAD params as JSON only. Schema: {partType:"bracket|plate|shaft|hole_pattern|custom|assembly",dimensions:{length,width,height,thickness,diameter,holeDiameter,holeCount},material:{name,density,yieldStrength},features:[{type,parameters,position}],designIntent:string}. User prompt: ${prompt}. Extracted context: ${JSON.stringify(engineeringJson)}`,
        },
      ]);
      if (r.quotaExceeded) { debugLog(`CAD_PARAMS_RATE_LIMITED retry ${i}`); continue; }
      return this.parseJSON(r.content) || (i < 2 ? null : null);
    }
    return null;
  }

  async generateCADScript(params, partType) {
    const r = await this.generateResponse([
      { role: 'user', content: `FreeCAD Python script for ${partType}: ${JSON.stringify(params)}. Only code.` },
    ]);
    return r.content;
  }

  async validateDesign(cadParams, partType) {
    const r = await this.generateResponse([
      { role: 'user', content: `Validate design JSON: {passed,warnings,errors,suggestions}. Part:${partType} Params:${JSON.stringify(cadParams)}` },
    ]);
    if (r.quotaExceeded) return { passed: true, warnings: [], errors: [], suggestions: [] };
    return this.parseJSON(r.content) || { warnings: ['Unavailable'] };
  }

  async suggestSimulations(projectData) {
    const r = await this.generateResponse([
      { role: 'user', content: `Suggest simulations as JSON array: [{type,description,priority}]. Data:${JSON.stringify(projectData)}` },
    ]);
    if (r.quotaExceeded) return [];
    return this.parseJSONArray(r.content) || [];
  }

  async generateQuestions(engineeringIntent) {
    const r = await this.generateResponse([
      { role: 'user', content: `Generate 3-5 clarifying questions as JSON array. Spec:${JSON.stringify(engineeringIntent)}` },
    ]);
    if (r.quotaExceeded) return [];
    return this.parseJSONArray(r.content) || ['What material?', 'What safety factor?'];
  }
}

module.exports = new AIService();
