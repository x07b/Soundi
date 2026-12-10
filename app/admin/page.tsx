import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { adminAuthorized } from "@/lib/admin-auth";
import { db } from "@/lib/db";
import { LicenseActions } from "./license-actions";

export const metadata: Metadata = { title: "Administration", robots: { index: false, follow: false } };
export const runtime = "nodejs";

const viewSchema = z.enum(["orders", "licenses", "messages"]);
const pageSchema = z.string().regex(/^[1-9]\d{0,3}$/).transform(Number);
const pageSize = 40;
const date = (value: Date) => value.toISOString().slice(0, 10);

export default async function AdminPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!adminAuthorized((await headers()).get("authorization"))) notFound();
  const params = await searchParams;
  const view = viewSchema.safeParse(params.view).data ?? "orders";
  const page = pageSchema.safeParse(params.page).data ?? 1;
  const email = z.string().trim().toLowerCase().max(254).pipe(z.email()).safeParse(params.email).data;
  const filter = email ? { email } : {};
  const paging = { skip: (page - 1) * pageSize, take: pageSize + 1 };

  const orders = view === "orders" ? await db.order.findMany({
    where: filter,
    ...paging,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: {
      id: true, fullName: true, email: true, status: true, amount: true, currency: true,
      createdAt: true, emailSentAt: true, paymentReference: true, license: { select: { serial: true } },
    },
  }) : [];
  const licenses = view === "licenses" ? await db.license.findMany({
    where: filter,
    ...paging,
    orderBy: [{ issuedAt: "desc" }, { serial: "desc" }],
    select: {
      serial: true, email: true, name: true, issuedAt: true, revoked: true, pc: true, activatedAt: true,
    },
  }) : [];
  const messages = view === "messages" ? await db.contactMessage.findMany({
    where: filter,
    ...paging,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  }) : [];

  function url(destination: typeof view, number = 1) {
    const query = new URLSearchParams({ view: destination, page: String(number) });
    if (email) query.set("email", email);
    return `/admin?${query}`;
  }

  const count = orders.length + licenses.length + messages.length;
  return (
    <main className="inner-page">
      <h1>Administration</h1>
      <nav className="admin-nav" aria-label="Administration">
        {viewSchema.options.map((option) => (
          <Link key={option} href={url(option)} aria-current={view === option ? "page" : undefined}>
            {option[0].toUpperCase() + option.slice(1)}
          </Link>
        ))}
      </nav>
      <form className="admin-nav" action="/admin" method="get">
        <input type="hidden" name="view" value={view} />
        <label className="form-field">Filter by email
          <input type="email" name="email" className="form-input" defaultValue={email} maxLength={254} />
        </label>
        <button className="button button-secondary" type="submit">Filter</button>
      </form>
      <div className="form-card admin-table">
        {count === 0 ? <p>No records found.</p> : null}
        {orders.length > 0 && (
          <table aria-label="Orders">
            <thead><tr><th>Order</th><th>Buyer</th><th>Amount</th><th>Status</th><th>Payment reference</th><th>License serial</th><th>Key email</th></tr></thead>
            <tbody>{orders.slice(0, pageSize).map((order) => (
              <tr key={order.id}>
                <td>{date(order.createdAt)}<br />{order.id}</td>
                <td>{order.fullName}<br />{order.email}</td>
                <td>{new Intl.NumberFormat("en", { style: "currency", currency: order.currency }).format(
                  order.amount / (order.currency === "TND" ? 1000 : 100),
                )}</td>
                <td>{order.status}</td>
                <td>{order.paymentReference ?? "—"}</td>
                <td>{order.license?.serial ?? "—"}</td>
                <td>{order.emailSentAt ? date(order.emailSentAt) : "—"}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
        {licenses.length > 0 && (
          <table aria-label="Licenses and activations">
            <thead><tr><th>Serial</th><th>License holder</th><th>Issued</th><th>Status</th><th>Activated PC</th><th>Actions</th></tr></thead>
            <tbody>{licenses.slice(0, pageSize).map((license) => (
              <tr key={license.serial}>
                <td>{license.serial}</td>
                <td>{license.name}<br />{license.email}</td>
                <td>{date(license.issuedAt)}</td>
                <td>{license.revoked ? "Revoked" : "Active"}</td>
                <td>{license.pc ?? "—"}{license.activatedAt && <><br />{date(license.activatedAt)}</>}</td>
                <td><LicenseActions serial={license.serial} revoked={license.revoked} activated={Boolean(license.pc)} /></td>
              </tr>
            ))}</tbody>
          </table>
        )}
        {messages.length > 0 && (
          <table aria-label="Support messages">
            <thead><tr><th>Received</th><th>Sender</th><th>Subject</th><th>Message</th></tr></thead>
            <tbody>{messages.slice(0, pageSize).map((message) => (
              <tr key={message.id}>
                <td>{date(message.createdAt)}</td>
                <td>{message.name}<br />{message.email}</td>
                <td>{message.subject}</td>
                <td className="admin-message">{message.message}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </div>
      <nav className="admin-nav" aria-label="Page">
        {page > 1 && <Link href={url(view, page - 1)}>Previous</Link>}
        <span>Page {page}</span>
        {count > pageSize && <Link href={url(view, page + 1)}>Next</Link>}
      </nav>
    </main>
  );
}
