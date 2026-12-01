// モデル呼び出しエラーの判定（Firestore 不要の単体テスト）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { toModelError, CreditsDepletedError, ModelCallError } from "./providerError.ts";
import { translateError } from "../i18n.ts";

// 本番（2026-12-01）で実際に記録された errorMessage。
const DEPLETED =
  '{"error":{"message":"{\\n  \\"error\\": {\\n    \\"code\\": 402,\\n    \\"message\\": \\"Your prepayment credits are depleted. Please go to AI Studio at https://ai.studio/projects to manage your project and billing.\\",\\n    \\"status\\": \\"RESOURCE_EXHAUSTED\\"\\n  }\\n}\\n","code":402,"status":"Payment Required"}}';

test("前払いクレジット枯渇（402）は CreditsDepletedError になり、表示言語で翻訳される", () => {
  const err = toModelError(DEPLETED);
  assert.ok(err instanceof CreditsDepletedError);
  assert.match(translateError("ja", err), /クレジット/);
  assert.match(translateError("en", err), /credits/i);
});

test("その他のエラーは入れ子の JSON から message を取り出す", () => {
  const raw = '{"error":{"message":"{\\"error\\":{\\"code\\":503,\\"message\\":\\"The model is overloaded.\\"}}","code":503}}';
  const err = toModelError(raw);
  assert.ok(err instanceof ModelCallError);
  assert.equal(err.message, "The model is overloaded.");
});

test("JSON でない errorMessage はそのまま使い、空なら既定文言にする", () => {
  assert.equal(toModelError("socket hang up").message, "socket hang up");
  assert.equal(toModelError(undefined).message, "unknown model error");
});
