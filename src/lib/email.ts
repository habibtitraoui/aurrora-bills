import nodemailer from 'nodemailer';
import { env } from './env';
import { logger } from '@/lib/logger';

let transporter: nodemailer.Transporter | null = null;

function getTransporter(): nodemailer.Transporter | null {
  if (!env.smtp.host) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.password } : undefined,
    });
  }
  return transporter;
}

export function isEmailEnabled(): boolean {
  return Boolean(env.smtp.host);
}

type MailInput = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

/** Sends an e-mail when SMTP is configured; otherwise it is a no-op. */
export async function sendMail(input: MailInput): Promise<boolean> {
  const transport = getTransporter();
  if (!transport) return false;
  try {
    await transport.sendMail({ from: env.smtp.from, ...input });
    return true;
  } catch (error) {
    logger.error('email send failed', error, { subject: input.subject });
    return false;
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

type OrderMailData = {
  orderNumber: string;
  customerName: string;
  customerEmail: string | null;
  customerPhone: string;
  wilaya: string;
  commune: string;
  address: string;
  total: string;
  items: { title: string; format: string; quantity: number; lineTotal: string }[];
  orderUrl: string;
};

export async function notifyNewOrder(order: OrderMailData, adminEmail: string): Promise<void> {
  if (!isEmailEnabled()) return;

  const rows = order.items
    .map(
      (item) =>
        `<tr><td style="padding:6px 0">${escapeHtml(item.title)} — ${escapeHtml(item.format)} × ${item.quantity}</td><td style="padding:6px 0;text-align:end">${escapeHtml(item.lineTotal)}</td></tr>`,
    )
    .join('');

  const html = `
    <div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;background:#0B0B0E;color:#F2E9E1;padding:24px">
      <h2 style="color:#C6A16A;margin-top:0">طلب جديد — ${escapeHtml(order.orderNumber)}</h2>
      <p>${escapeHtml(order.customerName)} — ${escapeHtml(order.customerPhone)}</p>
      <p>${escapeHtml(order.wilaya)} / ${escapeHtml(order.commune)} — ${escapeHtml(order.address)}</p>
      <table style="width:100%;border-collapse:collapse">${rows}</table>
      <p style="font-size:18px;color:#C6A16A">الإجمالي: ${escapeHtml(order.total)}</p>
      <p><a href="${escapeHtml(order.orderUrl)}" style="color:#C52A24">فتح الطلب في لوحة التحكم</a></p>
    </div>`;

  const text = `طلب جديد ${order.orderNumber}\n${order.customerName} — ${order.customerPhone}\n${order.wilaya} / ${order.commune}\nالإجمالي: ${order.total}`;

  const tasks: Promise<boolean>[] = [];
  if (adminEmail) {
    tasks.push(sendMail({ to: adminEmail, subject: `طلب جديد ${order.orderNumber}`, html, text }));
  }
  if (order.customerEmail) {
    tasks.push(
      sendMail({
        to: order.customerEmail,
        subject: `تأكيد طلبك ${order.orderNumber} — Aurora Bills`,
        html: html.replace('طلب جديد', 'شكرًا لطلبك'),
        text: `شكرًا لطلبك ${order.orderNumber}.\nالإجمالي: ${order.total}`,
      }),
    );
  }
  await Promise.all(tasks);
}

export async function notifyContactMessage(message: {
  name: string;
  email: string | null;
  subject: string | null;
  message: string;
}, adminEmail: string): Promise<void> {
  if (!isEmailEnabled() || !adminEmail) return;
  await sendMail({
    to: adminEmail,
    subject: `رسالة جديدة من ${message.name}`,
    html: `<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif">
      <h3>${escapeHtml(message.subject || 'رسالة جديدة')}</h3>
      <p>${escapeHtml(message.name)} — ${escapeHtml(message.email ?? '')}</p>
      <p style="white-space:pre-wrap">${escapeHtml(message.message)}</p>
    </div>`,
    text: `${message.name} (${message.email ?? ''})\n${message.message}`,
  });
}
