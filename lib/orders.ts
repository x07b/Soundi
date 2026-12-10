import { z } from "zod";
import { db } from "./db";
import { hasLicenseEmailConfig, sendLicenseEmail } from "./email";
import { getPaymentProvider, hasPaymentConfig } from "./konnect";
import { getLicenseSigner, issueLicense, normalizeLicenseBuyer, normalizeLicenseEmail } from "./license";
import { newOrderToken, orderTokenHash } from "./order-access";
import { paymentCurrency, type PaymentCurrency } from "./payment";
import { getPrices } from "./pricing";
import { getSiteUrl } from "./security";

const buyerEmail = z.string().max(264).refine((value) => !/\p{Cc}/u.test(value), "Enter a valid email address.");

export const checkoutInput = z.strictObject({
  name: z.string().trim().min(1, "Enter your full name.").max(120)
    .refine((value) => !/\p{Cc}/u.test(value), "Enter your full name."),
  email: buyerEmail,
  confirmEmail: buyerEmail,
  currency: paymentCurrency,
  token: z.string().min(1).max(2048),
}).transform((input, ctx) => {
  let buyer;
  try {
    buyer = normalizeLicenseBuyer({ email: input.email, name: input.name });
  } catch {
    ctx.addIssue({ code: "custom", message: "Enter a valid name and an email address of 64 bytes or fewer." });
    return z.NEVER;
  }

  let confirmation;
  try {
    confirmation = normalizeLicenseEmail(input.confirmEmail);
  } catch {
    confirmation = "";
  }
  if (buyer.email !== confirmation) {
    ctx.addIssue({ code: "custom", message: "The two email addresses must match." });
    return z.NEVER;
  }

  return { ...buyer, currency: input.currency, token: input.token };
});

export function checkoutAvailable() {
  return Boolean(
    process.env.TURNSTILE_SITE_KEY?.trim() && process.env.TURNSTILE_SECRET_KEY?.trim()
    && process.env.SOUNDI_SIGNING_KEY?.trim() && hasPaymentConfig() && hasLicenseEmailConfig(),
  );
}

export async function startOrder(input: { name: string; email: string; currency: PaymentCurrency }) {
  const price = getPrices()[input.currency];
  if (!price || !checkoutAvailable()) throw new Error("Checkout is unavailable.");

  // Confirm the provided seed matches the desktop app before offering a payable checkout.
  getLicenseSigner();
  const provider = getPaymentProvider();
  const siteUrl = getSiteUrl();
  const token = newOrderToken();
  const callback = newOrderToken();
  const order = await db.order.create({
    data: {
      accessTokenHash: orderTokenHash(token),
      webhookTokenHash: orderTokenHash(callback),
      fullName: input.name,
      email: input.email,
      currency: input.currency,
      amount: price.amount,
      paymentProvider: provider.name,
    },
  });

  try {
    const payment = await provider.startPayment({
      orderId: order.id,
      amount: price.amount,
      currency: input.currency,
      fullName: order.fullName,
      email: order.email,
      webhookUrl: new URL(`/api/payments/konnect/${callback}`, siteUrl),
    });
    await db.order.update({
      where: { id: order.id },
      data: { paymentReference: payment.reference, paymentUrl: payment.url },
    });
    return { orderUrl: `/order/${token}`, paymentUrl: payment.url };
  } catch {
    await db.order.updateMany({
      where: { id: order.id, status: "PENDING", paymentReference: null },
      data: { status: "FAILED" },
    });
    throw new Error("Payment could not be started.");
  }
}

export function orderByToken(token: string) {
  return db.order.findUnique({ where: { accessTokenHash: orderTokenHash(token) }, include: { license: true } });
}

export function orderByPaymentReference(paymentReference: string) {
  return db.order.findUnique({ where: { paymentReference }, include: { license: true } });
}

type OrderWithLicense = NonNullable<Awaited<ReturnType<typeof orderByToken>>>;

async function deliverLicense(order: OrderWithLicense) {
  if (order.emailSentAt || !order.license || order.license.revoked) return true;
  try {
    await sendLicenseEmail({ orderId: order.id, email: order.email, key: order.license.key });
    await db.order.updateMany({
      where: { id: order.id, emailSentAt: null },
      data: { emailSentAt: new Date() },
    });
    return true;
  } catch {
    // The paid order and its key remain available if the mail provider needs a retry.
    return false;
  }
}

export async function reconcileOrder(initialOrder: OrderWithLicense) {
  if (initialOrder.status === "FAILED") return { status: "failed" } as const;
  if (!initialOrder.paymentReference) return { status: "pending" } as const;

  let order = initialOrder;
  if (order.status === "PENDING") {
    const provider = getPaymentProvider(order.paymentProvider);
    const paymentReference = initialOrder.paymentReference;
    const status = await provider.verifyPayment({
      orderId: order.id,
      reference: paymentReference,
      amount: order.amount,
      currency: paymentCurrency.parse(order.currency),
    });
    if (status !== "paid") return { status: "pending" } as const;

    await db.$transaction(async (transaction) => {
      const updated = await transaction.order.updateMany({
        where: { id: order.id, status: "PENDING", paymentReference },
        data: { status: "PAID", paidAt: new Date() },
      });
      if (updated.count === 1) {
        const license = issueLicense({ name: order.fullName, email: order.email });
        await transaction.license.create({ data: { ...license, orderId: order.id } });
      }
    });
    order = await db.order.findUniqueOrThrow({ where: { id: order.id }, include: { license: true } });
  }

  const emailSent = await deliverLicense(order);
  return { status: "paid", emailSent } as const;
}
