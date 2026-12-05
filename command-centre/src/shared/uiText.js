// Keep operational guidance while leaving implementation details out of ordinary UI errors.
const MESSAGES = {
  revision_conflict: 'These settings changed elsewhere. Reload the saved settings and try again.',
  source_auth: 'The source did not accept these credentials. Check them and try again.',
  credential_required: 'Enter the access token or API key for this source.',
  schema_changed: 'This source has changed. Test it and approve its tools again.',
  endpoint_not_allowed: 'This server address cannot be used. Check the address and try again.',
  model_unconfigured: 'This agent is not ready to reply yet.',
  not_allowed: 'You do not have permission to do that.',
};
const INTERNAL = /\b(?:gateway|backend|frontend|supervisor|SQLite3?|Traceback|WebGL|HTTP\s*\d{3})\b|\b(?:node|npm|npx|uv|python3?)\s+[\w./-]+|(?:scripts|vsf_platform)[/\\]|\/(?:api|agent|admin|demo)\/|\b[A-Z][A-Z_]{3,}_[A-Z_]+\b|\b\w+\.(?:mjs|py|sqlite3?)\b|\b(?:TypeError|ReferenceError|SyntaxError|OperationalError|Exception|ECONNREFUSED|ENOENT)\b|\b[a-z]+_[a-z_]+\b|https?:\/\/(?:localhost|127\.0\.0\.1)|\b[A-Z]:[/\\]|\/(?:Users|home|tmp)\//i;

export function userMessage(error, fallback = 'This is unavailable right now. Please try again.') {
  const code = error?.code;
  if (MESSAGES[code]) return MESSAGES[code];
  if (error?.status === 404) return fallback;
  const message = typeof error === 'string' ? error : error?.message;
  if (!message || INTERNAL.test(message)) return fallback;
  if (/failed to fetch|network ?error|load failed|cannot reach the platform API/i.test(message))
    return 'The connection was lost. Please try again.';
  return message;
}
