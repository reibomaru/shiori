// ============================================================
//  モデル呼び出し（Gemini API）のエラーを判定する。
//
//  pi-coding-agent の session.prompt() は API エラーで例外を投げず、
//  assistant メッセージに stopReason: "error" と errorMessage を残して正常終了する。
//  runner.ts はそれを拾い、ここで翻訳済みのエラーへ変換して投げ直す。
// ============================================================
import { LocalizedError } from "../i18n.ts";

/** Gemini API の前払いクレジットが尽きた（HTTP 402）。 */
export class CreditsDepletedError extends LocalizedError {
  constructor() {
    super("ai.creditsDepleted");
    this.name = "CreditsDepletedError";
  }
}

/** 上記以外のモデル呼び出しエラー。message は API が返した本文の要約。 */
export class ModelCallError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ModelCallError";
  }
}

/** errorMessage（JSON が文字列で入れ子になっていることがある）から人が読める message を取り出す。 */
function extractMessage(raw: string): string {
  let current: unknown = raw;
  for (let i = 0; i < 4 && typeof current === "string"; i++) {
    try {
      const parsed = JSON.parse(current) as { error?: { message?: unknown } };
      current = parsed?.error?.message ?? parsed;
    } catch {
      break;
    }
  }
  return (typeof current === "string" ? current : raw).trim();
}

/** assistant メッセージの errorMessage を、投げるべきエラーへ変換する。 */
export function toModelError(errorMessage: string | undefined): Error {
  const raw = errorMessage ?? "";
  if (/\b402\b|prepayment credits are depleted/i.test(raw)) return new CreditsDepletedError();
  return new ModelCallError(extractMessage(raw) || "unknown model error");
}
