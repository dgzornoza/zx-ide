import type { MessageContext } from 'vue-i18n';

type MessageFunction = (context: MessageContext<string>) => string;

/** Locale messages as vue-i18n takes them: a text with placeholders is a function. */
export type LocaleMessages<TMessages> = {
  [TKey in keyof TMessages]: TMessages[TKey] extends string ? string | MessageFunction : LocaleMessages<TMessages[TKey]>;
};

const PLACEHOLDER = /\{(\w+)\}/g;

/**
 * Turns every text with `{placeholder}` into a vue-i18n message function.
 *
 * The runtime-only build has no message compiler, so it shows the placeholders
 * of a plain string unchanged; a message function needs no compiler and no
 * `unsafe-eval`.
 */
export function withPlaceholders<TMessages extends object>(messages: TMessages): LocaleMessages<TMessages> {
  const entries = Object.entries(messages).map(([key, message]) => [
    key,
    typeof message === 'string' ? toMessage(message) : withPlaceholders(message),
  ]);
  return Object.fromEntries(entries);
}

function toMessage(text: string): string | MessageFunction {
  if (text.search(PLACEHOLDER) < 0) return text;
  return (context) => text.replace(PLACEHOLDER, (_placeholder, name: string) => String(context.named(name) ?? ''));
}
