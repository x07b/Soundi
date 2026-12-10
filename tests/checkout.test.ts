import assert from "node:assert/strict";
import test from "node:test";
import { KonnectPaymentProvider } from "../lib/konnect";
import { matchesWebhookToken, newOrderToken, orderTokenHash } from "../lib/order-access";

const configuration = { mode: "sandbox", walletId: "test-wallet", apiKey: "test-api-key" } as const;
const paymentInput = {
  orderId: "test-order",
  reference: "test-reference",
  amount: 2_900,
  currency: "EUR",
} as const;

const completedPayment = {
  id: paymentInput.reference,
  orderId: paymentInput.orderId,
  amount: paymentInput.amount,
  token: paymentInput.currency,
  type: "immediate",
  status: "completed",
  transactions: [{ status: "success" }],
  receiverWallet: { id: configuration.walletId },
};

test("Konnect checkout sends the stored amount, requested currency and supported payment methods", async () => {
  const paymentPage = "https://gateway.sandbox.konnect.network/pay?payment_ref=test-reference";
  const webhookUrl = new URL("https://soundi.example/api/payments/konnect/callback");
  const provider = new KonnectPaymentProvider(configuration, async (url, request) => {
    assert.equal(String(url), "https://api.sandbox.konnect.network/api/v2/payments/init-payment");
    assert.equal(request?.method, "POST");
    assert.equal(new Headers(request?.headers).get("x-api-key"), configuration.apiKey);
    const body = JSON.parse(String(request?.body));
    assert.equal(body.amount, paymentInput.amount);
    assert.equal(body.token, paymentInput.currency);
    assert.equal(body.orderId, paymentInput.orderId);
    assert.equal(body.receiverWalletId, configuration.walletId);
    assert.equal(body.webhook, webhookUrl.href);
    assert.equal(body.type, "immediate");
    assert.deepEqual(body.acceptedPaymentMethods, ["bank_card", "e-DINAR", "wallet"]);
    return Response.json({ paymentRef: paymentInput.reference, payUrl: paymentPage });
  });

  assert.deepEqual(await provider.startPayment({
    ...paymentInput, fullName: "Example Buyer", email: "buyer@example.com", webhookUrl,
  }), { reference: paymentInput.reference, url: paymentPage });
});

test("Konnect verification checks local identity, principal, currency and provider status", async () => {
  const provider = (payment: unknown) => new KonnectPaymentProvider(configuration, async (url, request) => {
    assert.equal(String(url), "https://api.sandbox.konnect.network/api/v2/payments/test-reference");
    assert.equal(new Headers(request?.headers).get("x-api-key"), configuration.apiKey);
    return Response.json({ payment });
  });

  assert.equal(await provider(completedPayment).verifyPayment(paymentInput), "paid");
  assert.equal(await provider({ ...completedPayment, status: "pending" }).verifyPayment(paymentInput), "pending");

  const mismatches = [
    { id: "another-payment" }, { orderId: "another-order" }, { amount: 1 }, { token: "TND" },
    { receiverWallet: { id: "another-wallet" } }, { transactions: [{ status: "failed" }] },
    { type: "partial" },
  ];
  for (const mismatch of mismatches) {
    await assert.rejects(provider({ ...completedPayment, ...mismatch }).verifyPayment(paymentInput));
  }
});

test("Konnect checkout rejects returned payment URLs outside the provider", async () => {
  const provider = new KonnectPaymentProvider(configuration, async () => Response.json({
    paymentRef: paymentInput.reference,
    payUrl: "https://gateway.konnect.network@example.com/pay",
  }));
  await assert.rejects(provider.startPayment({
    ...paymentInput, fullName: "Example Buyer", email: "buyer@example.com", webhookUrl: new URL("https://soundi.example"),
  }), /invalid payment link/);
});

test("Webhook credentials are tied to a single order and differ from the buyer's private link", () => {
  const access = newOrderToken();
  const callback = newOrderToken();
  const hash = orderTokenHash(callback);
  assert.notEqual(callback, access);
  assert.equal(matchesWebhookToken(callback, hash), true);
  assert.equal(matchesWebhookToken(access, hash), false);
  assert.equal(matchesWebhookToken(callback, orderTokenHash(newOrderToken())), false);
  assert.equal(matchesWebhookToken("invalid", hash), false);
  assert.equal(matchesWebhookToken(callback, null), false);
});
