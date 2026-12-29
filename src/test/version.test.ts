// The version Grom reports to model servers must be the one in package.json. It was once
// hardcoded per request and stayed at 0.5.6 after 0.5.7 shipped.
import { expect } from 'chai';
import * as fs from 'fs';
import * as path from 'path';
import { OllamaProvider } from '../provider-ollama';
import { OpenAICompatibleProvider } from '../provider-openai';
import { AnthropicProvider } from '../provider-anthropic';

const { version } = require('../../package.json');

/** Runs one provider call against a stubbed fetch and returns the User-Agent of each request. */
async function userAgentsSent(call: () => Promise<unknown>): Promise<string[]> {
  const sent: string[] = [];
  const original = globalThis.fetch;
  globalThis.fetch = (async (_input: any, init?: any) => {
    sent.push(init?.headers?.['User-Agent']);
    return new Response('{"error":"stub"}', { status: 500 });
  }) as typeof fetch;
  try { await call().catch(() => {}); } finally { globalThis.fetch = original; }
  return sent;
}

const messages = [{ role: 'user' as const, content: 'hi' }];

describe('reported version', () => {
  const cases: Array<[string, () => Promise<unknown>]> = [
    ['Ollama streamChat', () => new OllamaProvider('http://x').streamChat('m', messages, () => {})],
    ['OpenAI-compatible streamChat', () => new OpenAICompatibleProvider('http://x').streamChat('m', messages, () => {})],
    ['OpenAI-compatible chat', () => new OpenAICompatibleProvider('http://x').chat('m', messages)],
    ['Anthropic streamChat', () => new AnthropicProvider('http://x', 'k').streamChat('m', messages, () => {})],
    ['Anthropic chat', () => new AnthropicProvider('http://x', 'k').chat('m', messages)],
  ];

  for (const [name, call] of cases) {
    it(`${name} identifies as the current version`, async () => {
      const sent = await userAgentsSent(call);
      expect(sent).to.not.be.empty;
      for (const agent of sent) expect(agent).to.equal(`Grom/${version}`);
    });
  }

  it('no source file hardcodes a version', () => {
    const srcDir = path.join(__dirname, '..');
    const offenders = fs.readdirSync(srcDir)
      .filter(f => f.endsWith('.ts'))
      .filter(f => /Grom\/\d|name: 'grom', version: '\d/.test(fs.readFileSync(path.join(srcDir, f), 'utf8')));
    expect(offenders).to.deep.equal([]);
  });
});
