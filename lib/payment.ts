import { z } from "zod";

export const paymentCurrency = z.enum(["TND", "EUR"]);
export type PaymentCurrency = z.infer<typeof paymentCurrency>;

export type PaymentRequest = {
  orderId: string;
  amount: number;
  currency: PaymentCurrency;
};

export interface PaymentProvider {
  readonly name: string;
  startPayment(input: PaymentRequest & {
    fullName: string;
    email: string;
    webhookUrl: URL;
  }): Promise<{ reference: string; url: string }>;
  verifyPayment(input: PaymentRequest & { reference: string }): Promise<"pending" | "paid">;
}
