import { z } from "zod";
import type { PaymentProvider } from "./payment";

const modeSchema = z.enum(["sandbox", "production"]);
const credentialsSchema = z.object({
  mode: modeSchema,
  apiKey: z.string().trim().min(1),
  walletId: z.string().trim().min(1),
});
type KonnectConfig = z.infer<typeof credentialsSchema>;

export const konnectReference = z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/);

const paymentUrl = z.url().refine((value) => {
  if (!URL.canParse(value)) return false;
  const url = new URL(value);
  const isKonnect = url.hostname === "konnect.network"
    || url.hostname.endsWith(".konnect.network")
    || url.hostname === "knct.me";
  return isKonnect && url.protocol === "https:" && !url.username && !url.password && !url.port;
});

const paymentStarted = z.object({ payUrl: paymentUrl, paymentRef: konnectReference });

const walletDetails = z.union([
  z.string(),
  z.object({ id: z.string().optional(), _id: z.string().optional() }),
]);

const paymentDetails = z.object({
  payment: z.object({
    id: konnectReference,
    status: z.string(),
    orderId: z.string(),
    amount: z.number().int(),
    token: z.string(),
    type: z.literal("immediate"),
    receiverWalletId: z.string().optional(),
    receiverWallet: walletDetails.nullish(),
    transactions: z.array(z.object({ status: z.string() })).optional(),
  }),
});

const baseUrls: Record<KonnectConfig["mode"], string> = {
  sandbox: "https://api.sandbox.konnect.network/api/v2/",
  production: "https://api.konnect.network/api/v2/",
};

function getConfig() {
  return credentialsSchema.safeParse({
    mode: process.env.KONNECT_MODE?.trim() || "sandbox",
    apiKey: process.env.KONNECT_API_KEY,
    walletId: process.env.KONNECT_WALLET_ID,
  });
}

export function hasPaymentConfig() {
  return getConfig().success;
}

export class KonnectPaymentProvider implements PaymentProvider {
  readonly name = "konnect";

  constructor(private readonly config: KonnectConfig, private readonly request = fetch) {}

  private async call(path: string, input: RequestInit = {}) {
    const response = await this.request(new URL(path, baseUrls[this.config.mode]), {
      ...input,
      headers: {
        "x-api-key": this.config.apiKey,
        "Content-Type": "application/json",
      },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) throw new Error("Konnect could not process the request.");
    return response.json() as Promise<unknown>;
  }

  async startPayment(input: Parameters<PaymentProvider["startPayment"]>[0]) {
    const [firstName, ...remainingNames] = input.fullName.split(/\s+/u);
    const response = paymentStarted.safeParse(await this.call("payments/init-payment", {
      method: "POST",
      body: JSON.stringify({
        receiverWalletId: this.config.walletId,
        token: input.currency,
        amount: input.amount,
        type: "immediate",
        description: "Soundi Pro · one PC",
        acceptedPaymentMethods: ["bank_card", "e-DINAR", "wallet"],
        lifespan: 30,
        checkoutForm: false,
        addPaymentFeesToAmount: false,
        firstName,
        lastName: remainingNames.join(" ") || undefined,
        email: input.email,
        orderId: input.orderId,
        webhook: input.webhookUrl.href,
        theme: "dark",
      }),
    }));
    if (!response.success) throw new Error("Konnect returned an invalid payment link.");
    return { reference: response.data.paymentRef, url: response.data.payUrl };
  }

  async verifyPayment(input: Parameters<PaymentProvider["verifyPayment"]>[0]) {
    const reference = konnectReference.parse(input.reference);
    const response = paymentDetails.safeParse(await this.call(`payments/${reference}`));
    if (!response.success) throw new Error("Konnect returned invalid payment details.");

    const { payment } = response.data;
    const wallet = payment.receiverWallet;
    const walletId = payment.receiverWalletId ?? (typeof wallet === "string" ? wallet : wallet?.id ?? wallet?._id);
    if (payment.id !== input.reference || payment.orderId !== input.orderId
      || payment.amount !== input.amount || payment.token !== input.currency
      || (walletId !== undefined && walletId !== this.config.walletId)) {
      throw new Error("Konnect payment details did not match the order.");
    }

    if (payment.status !== "completed") return "pending";
    if (!payment.transactions?.some((transaction) => transaction.status === "success")) {
      throw new Error("Konnect did not confirm a successful transaction.");
    }

    return "paid";
  }
}

export function getPaymentProvider(name = "konnect"): PaymentProvider {
  const config = getConfig();
  if (name !== "konnect" || !config.success) throw new Error("Payment provider is unavailable.");
  return new KonnectPaymentProvider(config.data);
}
