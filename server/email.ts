export interface EmailPayload {
  to: string;
  subject: string;
  html: string;
}

export async function sendEmail({ to, subject, html }: EmailPayload) {
  const apiKey = process.env.RESEND_API_KEY;

  if (apiKey && !apiKey.includes("mock")) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM || "SIDZIL <orders@sidzil.com>",
          to: [to],
          subject,
          html,
        }),
      });

      if (!res.ok) {
        console.error("Resend API failed:", await res.text());
      }
    } catch (e) {
      console.error("Failed to send email via Resend:", e);
    }
  } else {
    // Log development dispatch
    console.log(`📨 [DEMO EMAIL DISPATCH] To: ${to} | Subject: ${subject}`);
  }
}

export function generateOrderConfirmationEmail(order: {
  orderNumber: string;
  customerName: string;
  total: number;
  items: Array<{ productName: string; variantInfo: string; quantity: number; unitPrice: number }>;
}): string {
  const itemsHtml = order.items
    .map(
      (item) => `
    <tr>
      <td style="padding: 12px 0; border-bottom: 1px solid #E7D6C1; color: #2B1B14;">
        <strong>${item.productName}</strong><br/>
        <span style="font-size: 13px; color: #6B4633;">${item.variantInfo}</span>
      </td>
      <td style="padding: 12px 0; border-bottom: 1px solid #E7D6C1; text-align: center; color: #2B1B14;">
        ${item.quantity}
      </td>
      <td style="padding: 12px 0; border-bottom: 1px solid #E7D6C1; text-align: right; color: #2B1B14; font-weight: 600;">
        ₹${(item.unitPrice * item.quantity).toLocaleString("en-IN")}
      </td>
    </tr>
  `
    )
    .join("");

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Your SIDZIL Order ${order.orderNumber}</title>
    </head>
    <body style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #FFF9F1; margin: 0; padding: 40px 20px;">
      <div style="max-width: 600px; margin: 0 auto; background-color: #F7F0E6; border-radius: 8px; overflow: hidden; border: 1px solid #E7D6C1;">
        <div style="background-color: #35221A; padding: 30px; text-align: center;">
          <h1 style="color: #FFF9F1; margin: 0; font-size: 26px; letter-spacing: 2px;">SIDZIL</h1>
          <p style="color: #E7D6C1; margin: 5px 0 0; font-size: 11px; letter-spacing: 3px; text-transform: uppercase;">WEAR YOUR STORY</p>
        </div>
        <div style="padding: 30px 40px;">
          <h2 style="color: #35221A; font-size: 20px; margin-top: 0;">Thank you for your order, ${order.customerName}!</h2>
          <p style="color: #4B2F23; font-size: 15px; line-height: 1.6;">
            We have received your order <strong>#${order.orderNumber}</strong>. Our artisans are preparing your garments with precision.
          </p>
          <table style="width: 100%; border-collapse: collapse; margin: 25px 0;">
            <thead>
              <tr style="border-bottom: 2px solid #6B4633; text-align: left; font-size: 13px; color: #4B2F23;">
                <th style="padding-bottom: 8px;">ITEM</th>
                <th style="padding-bottom: 8px; text-align: center;">QTY</th>
                <th style="padding-bottom: 8px; text-align: right;">PRICE</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHtml}
            </tbody>
            <tfoot>
              <tr>
                <td colspan="2" style="padding-top: 15px; font-weight: 700; color: #35221A; font-size: 16px;">Total Paid:</td>
                <td style="padding-top: 15px; text-align: right; font-weight: 700; color: #35221A; font-size: 18px;">
                  ₹${order.total.toLocaleString("en-IN")}
                </td>
              </tr>
            </tfoot>
          </table>
          <div style="background-color: #FFF9F1; padding: 15px; border-radius: 6px; border: 1px solid #E7D6C1; margin: 20px 0; text-align: center;">
            <p style="margin: 0; color: #6B4633; font-size: 14px;">
              You can track your order status live in your account dashboard.
            </p>
          </div>
        </div>
        <div style="background-color: #4B2F23; padding: 20px; text-align: center; color: #F1E5D5; font-size: 12px;">
          <p style="margin: 0;">© 2026 SIDZIL. All rights reserved. | Style • Comfort • Confidence</p>
        </div>
      </div>
    </body>
    </html>
  `;
}
