import assert from "node:assert/strict";
import test from "node:test";
import { parseFundRecord, summarizeFunds } from "../lib/funds.ts";

function record(fields = {}) {
  const form = new FormData();
  const defaults = {
    title: "Water tanker", sponsor: "Test partner", category: "in_kind",
    date: "2020-01-01", visibility: "public", status: "completed"
  };
  for (const [key, value] of Object.entries({ ...defaults, ...fields })) form.set(key, value);
  return parseFundRecord(form, crypto.randomUUID());
}

test("unknown values remain blank and a planned service does not count as completed", () => {
  const item = record();
  assert.equal(item.amount_paise, null);
  const totals = summarizeFunds([item, record({ status: "planned", amount: "75" })]);
  assert.deepEqual(totals, {
    received: 0, spent: 0, balance: 0, planned: 1, inKind: 1, knownValue: 0, valued: 0
  });
});

test("cash uses integer paise, excluding services and planned transactions", () => {
  const totals = summarizeFunds([
    record({ category: "contribution", amount: "10.10" }),
    record({ category: "expense", amount: "8.09" }),
    record({ category: "expense", status: "planned", amount: "15" }),
    record({ category: "contribution", status: "planned", amount: "20" }),
    record({ amount: "500.75" })
  ]);
  assert.deepEqual(totals, {
    received: 1010, spent: 809, balance: 201, planned: 2, inKind: 1, knownValue: 50075, valued: 1
  });
});

test("invalid dates, cash amounts, visibility and receipt links are rejected", () => {
  for (const amount of ["", "0", "1.234", "-4", "1e2"]) {
    assert.throws(() => record({ category: "expense", amount }), /positive INR/);
  }
  assert.throws(() => record({ date: "2025-02-29" }), /valid date/);
  assert.throws(() => record({ date: "2999-01-01" }), /planned/);
  assert.throws(() => record({ visibility: "hidden" }), /Invalid/);
  assert.equal(record({ visibility: "draft" }).published, false);
  for (const proof_url of ["javascript:void(0)", "http://example.com", "https://name:pass@example.com"]) {
    assert.throws(() => record({ proof_url }), /HTTPS/);
  }
  assert.equal(record({ proof_url: "https://example.com" }).proof_url, "https://example.com");
});
