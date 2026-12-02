export type MessageParameters = Readonly<Record<string, string | number>>;

export class ToolDiagnostic extends Error {
  readonly code: string;
  readonly parameters: MessageParameters;

  constructor(message: string, code: string, parameters: MessageParameters = {}, options?: ErrorOptions) {
    super(message, options);
    this.code = code;
    this.parameters = parameters;
  }
}

export function formatMessage(template: string, parameters: MessageParameters): string {
  return template.replace(/\{\{(\w+)\}\}/g, (placeholder, key: string) =>
    Object.hasOwn(parameters, key) ? String(parameters[key]) : placeholder,
  );
}

export function readMessage(messages: object, key: string): string | undefined {
  if (!Object.hasOwn(messages, key)) return undefined;
  const value = (messages as Record<string, unknown>)[key];
  return typeof value === 'string' ? value : undefined;
}

export function formatDiagnostic(error: unknown, messages: object, fallback: string): string {
  if (!(error instanceof ToolDiagnostic)) return fallback;
  const template = readMessage(messages, error.code);
  return template ? formatMessage(template, error.parameters) : fallback;
}
