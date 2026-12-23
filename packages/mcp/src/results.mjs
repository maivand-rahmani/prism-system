/**
 * How a tool answers.
 *
 * The first text block is always one JSON object. Source code and documents
 * follow as plain blocks of their own, so an agent reads and copies them without
 * JSON escapes. There is no `structuredContent`: some clients show the model only
 * that field, and the blocks after the first would be lost.
 */

/** Longest single block. Claude Code moves results above 50,000 characters to a file. */
export const BLOCK_LIMIT = 24_000;

const block = (text) => ({ type: "text", text });

function shorten(text, limit) {
  if (text.length <= limit) return text;
  return `${text.slice(0, limit)}\n[${text.length - limit} more characters are not shown]`;
}

/** A named piece of source or prose, shown after the JSON object. */
export const textBlock = (title, text, limit = BLOCK_LIMIT) =>
  block(`--- ${title} ---\n${shorten(text, limit)}`);

export const respond = (data, ...blocks) => ({ content: [block(JSON.stringify(data)), ...blocks] });

/**
 * Report an operation that did not succeed in the vocabulary every `prism-ds`
 * front end shares: an outcome code, the reasons, and what to do next.
 */
export function respondFailure(prism, command, result, details = {}) {
  const { code, nextSteps } = prism.describeOutcome(command, result);
  const failures = result?.failures ?? [];
  return {
    ...respond({ ok: false, outcome: code, failures, nextSteps, ...details }),
    isError: true,
  };
}
