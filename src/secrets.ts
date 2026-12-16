import { readFileSync } from "node:fs";

export interface SecretFinding {
  file: string;
  line: number;
  rule: string;
}

// Add new rules here. Each needs a name and a regex.
export const SECRET_RULES: { name: string; re: RegExp }[] = [
  { name: "AWS access key ID", re: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: "GitHub token", re: /\bgh[pousr]_[A-Za-z0-9]{36,}\b/ },
  { name: "Stripe live key", re: /\bsk_live_[0-9a-zA-Z]{20,}\b/ },
  { name: "Slack token", re: /\bxox[baprs]-[0-9A-Za-z-]{10,}\b/ },
  { name: "Private key block", re: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
  { name: "Anthropic API key", re: /\bsk-ant-[A-Za-z0-9_-]{20,}\b/ },
  { name: "Google API key", re: /\bAIza[0-9A-Za-z_-]{35}(?![0-9A-Za-z_-])/ },
];

export function scanText(file: string, text: string): SecretFinding[] {
  const out: SecretFinding[] = [];
  text.split(/\r?\n/).forEach((line, i) => {
    for (const rule of SECRET_RULES) {
      if (rule.re.test(line)) out.push({ file, line: i + 1, rule: rule.name });
    }
  });
  return out;
}

export function scanFilesForSecrets(files: string[]): SecretFinding[] {
  return files.flatMap((f) => scanText(f, readFileSync(f, "utf8")));
}
