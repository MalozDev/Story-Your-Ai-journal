import 'server-only';
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';

// The one place that talks to Claude.
//
// The engine runs without AI too (fixed question banks, no chapter writing), so
// the app stays usable before ANTHROPIC_API_KEY is configured.

export const MODEL = 'claude-opus-5-5';

export const aiEnabled = () =>
  Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);

let client;
const getClient = () => (client ??= new Anthropic());

// If Claude declines a request, the API retries it on a fallback model inside
// the same call instead of failing (server-side fallbacks).
const FALLBACK = {
  betas: ['server-side-fallback-2026-07-01'],
  fallbacks: 'default',
};

/**
 * Ask for JSON matching a Zod schema.
 * @returns the parsed object, or null if the model declined or output was unusable
 */
export async function generateStructured({ system, prompt, schema, effort = 'medium', maxTokens = 8000 }) {
  const response = await getClient().beta.messages.parse({
    ...FALLBACK,
    model: MODEL,
    max_tokens: maxTokens,
    output_config: { effort, format: betaZodOutputFormat(schema) },
    system,
    messages: [{ role: 'user', content: prompt }],
  });

  if (response.stop_reason === 'refusal' || response.stop_reason === 'max_tokens') {
    console.warn(`[engine] structured call ended with ${response.stop_reason}`);
    return null;
  }
  return response.parsed_output ?? null;
}

/** Long-form text (chapter writing). Streams internally to avoid HTTP timeouts. */
export async function generateText({ system, prompt, effort = 'high', maxTokens = 32000 }) {
  const message = await getClient()
    .beta.messages.stream({
      ...FALLBACK,
      model: MODEL,
      max_tokens: maxTokens,
      output_config: { effort },
      system,
      messages: [{ role: 'user', content: prompt }],
    })
    .finalMessage();

  if (message.stop_reason === 'refusal') return null;
  return message.content
    .filter((block) => block.type === 'text')
    .map((block) => block.text)
    .join('')
    .trim();
}

/**
 * Stream a conversational reply as a web ReadableStream of UTF-8 text,
 * ready to return from a route handler.
 */
export function streamReply({ system, messages, effort = 'low', maxTokens = 4000 }) {
  const encoder = new TextEncoder();
  const stream = getClient().beta.messages.stream({
    ...FALLBACK,
    model: MODEL,
    max_tokens: maxTokens,
    output_config: { effort },
    system,
    messages,
  });

  return new ReadableStream({
    async start(controller) {
      stream.on('text', (text) => controller.enqueue(encoder.encode(text)));
      try {
        const final = await stream.finalMessage();
        if (final.stop_reason === 'refusal') {
          controller.enqueue(encoder.encode("\n\nLet's leave that one there. Tell me about something else?"));
        }
      } catch (error) {
        console.error('[engine] stream failed:', error);
        controller.enqueue(encoder.encode('\n\n(Story lost its train of thought. Please try again.)'));
      }
      controller.close();
    },
    cancel() {
      stream.abort();
    },
  });
}

/** A ReadableStream that just emits fixed text (used when AI is not configured). */
export function textStream(text) {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode(text));
      controller.close();
    },
  });
}
