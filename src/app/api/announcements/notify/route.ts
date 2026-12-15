import { NextResponse } from "next/server";

interface NotifyRequestBody {
  announcementId?: string;
  type?: "notice" | "poll";
  title?: string;
  body?: string;
  options?: string[];
  closesAt?: string;
  createdBy?: string;
  testAdminOnly?: boolean;
  adminEmail?: string;
}

interface DbUserRow {
  id: string;
  name: string;
  email: string;
  role: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatDeadline(iso?: string): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export async function POST(req: Request) {
  try {
    const payload = (await req.json()) as NotifyRequestBody;
    const isPoll = payload.type === "poll";
    const title = (payload.title || "").trim();
    const body = (payload.body || "").trim();
    const options = Array.isArray(payload.options)
      ? payload.options.map((o) => String(o).trim()).filter(Boolean)
      : [];
    const announcementId = (payload.announcementId || "").trim();
    const createdBy = (payload.createdBy || "Admin").trim();

    if (!title) {
      return NextResponse.json(
        { success: false, message: "Announcement title is required." },
        { status: 400 }
      );
    }

    const brevoApiKey =
      process.env.BREVO_API_KEY?.trim() ||
      process.env.NEXT_PUBLIC_BREVO_API_KEY?.trim() ||
      "";
    const senderEmail =
      process.env.BREVO_SENDER_EMAIL?.trim() ||
      process.env.NEXT_PUBLIC_BREVO_SENDER_EMAIL?.trim() ||
      "bappy.just@gmail.com";
    const senderName =
      process.env.BREVO_SENDER_NAME?.trim() ||
      process.env.NEXT_PUBLIC_BREVO_SENDER_NAME?.trim() ||
      "ShuttlePulse Badminton Club";

    if (!brevoApiKey || brevoApiKey === "your_brevo_api_key_here") {
      return NextResponse.json(
        {
          success: false,
          sentCount: 0,
          failedCount: 0,
          totalRecipients: 0,
          message:
            "Brevo API key is not configured on the server. Announcement was still saved in-app.",
        },
        { status: 500 }
      );
    }

    const siteUrl = (
      process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
      "https://shuttlepulse.vercel.app"
    ).replace(/\/$/, "");
    const targetUrl = announcementId
      ? `${siteUrl}/announcements?id=${encodeURIComponent(announcementId)}`
      : `${siteUrl}/announcements`;

    // Resolve recipients server-side from Supabase sp_users
    let recipients: Array<{ email: string; name: string }> = [];

    if (payload.testAdminOnly) {
      const candidateEmail =
        payload.adminEmail &&
        payload.adminEmail.includes("@") &&
        !payload.adminEmail.toLowerCase().endsWith("@shuttlepulse.com")
          ? payload.adminEmail.trim().toLowerCase()
          : senderEmail;
      recipients = [{ email: candidateEmail, name: "Club Admin (Test)" }];
    } else {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "";
      const supabaseAnonKey =
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || "";

      if (supabaseUrl && supabaseAnonKey) {
        const usersRes = await fetch(
          `${supabaseUrl}/rest/v1/sp_users?select=id,name,email,role`,
          {
            method: "GET",
            headers: {
              apikey: supabaseAnonKey,
              Authorization: `Bearer ${supabaseAnonKey}`,
            },
            cache: "no-store",
          }
        );

        if (usersRes.ok) {
          const rows = (await usersRes.json()) as DbUserRow[];
          const seen = new Set<string>();
          for (const row of rows) {
            if (row.role !== "member") continue;
            const cleanEmail = (row.email || "").trim().toLowerCase();
            if (!cleanEmail || !cleanEmail.includes("@") || seen.has(cleanEmail)) {
              continue;
            }
            seen.add(cleanEmail);
            recipients.push({
              email: cleanEmail,
              name: (row.name || "Club Member").trim(),
            });
          }
        }
      }
    }

    if (recipients.length === 0) {
      return NextResponse.json({
        success: true,
        sentCount: 0,
        failedCount: 0,
        totalRecipients: 0,
        message: "No active member email addresses found to notify.",
      });
    }

    const badgeBg = isPoll ? "#eef2ff" : "#ecfdf5";
    const badgeBorder = isPoll ? "#c7d2fe" : "#a7f3d0";
    const badgeColor = isPoll ? "#3730a3" : "#047857";
    const badgeLabel = isPoll ? "NEW CLUB POLL" : "CLUB NOTICE";
    const emailSubject = isPoll
      ? `[ShuttlePulse Poll] ${title}`
      : `[ShuttlePulse Notice] ${title}`;
    const ctaLabel = isPoll ? "Vote in Poll Now" : "View Full Notice";

    const escapedTitle = escapeHtml(title);
    const escapedBody = body
      ? escapeHtml(body).replace(/\n/g, "<br />")
      : "";
    const deadlineText = formatDeadline(payload.closesAt);

    const pollOptionsHtml =
      isPoll && options.length > 0
        ? `
        <div style="margin: 18px 0; padding: 14px 16px; border-radius: 14px; background: #f8fafc; border: 1px solid #e2e8f0;">
          <p style="margin: 0 0 10px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.6px; color: #64748b;">
            Poll Options
          </p>
          ${options
            .map(
              (opt, idx) => `
            <div style="padding: 8px 10px; margin-bottom: ${
              idx === options.length - 1 ? "0" : "6px"
            }; border-radius: 10px; background: #ffffff; border: 1px solid #e2e8f0; font-size: 13px; color: #1e293b; font-weight: 600;">
              ${idx + 1}. ${escapeHtml(opt)}
            </div>`
            )
            .join("")}
          ${
            deadlineText
              ? `<p style="margin: 10px 0 0; font-size: 11px; color: #64748b;">Closes: <strong>${escapeHtml(
                  deadlineText
                )}</strong></p>`
              : ""
          }
        </div>
      `
        : "";

    const buildHtmlForMember = (memberName: string) => `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 28px 22px; border-radius: 20px; border: 1px solid #e2e8f0; background: #ffffff;">
        <div style="text-align: center; margin-bottom: 20px;">
          <h1 style="margin: 0; color: #064e3b; font-size: 22px; font-weight: 800; letter-spacing: -0.5px;">
            Shuttle<span style="color: #059669;">Pulse</span>
          </h1>
          <div style="margin-top: 10px;">
            <span style="display: inline-block; padding: 4px 12px; border-radius: 999px; background: ${badgeBg}; border: 1px solid ${badgeBorder}; color: ${badgeColor}; font-size: 11px; font-weight: 800; letter-spacing: 0.6px;">
              ${badgeLabel}
            </span>
          </div>
        </div>

        <p style="margin: 0 0 12px; color: #334155; font-size: 14px;">
          Hi <strong>${escapeHtml(memberName)}</strong>,
        </p>

        <h2 style="margin: 0 0 10px; color: #0f172a; font-size: 18px; font-weight: 800; line-height: 1.35;">
          ${escapedTitle}
        </h2>

        ${
          escapedBody
            ? `<p style="margin: 0 0 16px; color: #475569; font-size: 14px; line-height: 1.65;">${escapedBody}</p>`
            : ""
        }

        ${pollOptionsHtml}

        <div style="text-align: center; margin: 24px 0 18px;">
          <a href="${targetUrl}" style="display: inline-block; background: #059669; color: #ffffff; text-decoration: none; font-weight: 700; font-size: 14px; padding: 12px 26px; border-radius: 12px;">
            ${ctaLabel}
          </a>
        </div>

        <p style="margin: 0 0 18px; color: #94a3b8; font-size: 11px; text-align: center;">
          Posted by ${escapeHtml(createdBy)} • Open <a href="${targetUrl}" style="color: #059669;">${escapeHtml(
      siteUrl
    )}</a> to see all announcements &amp; notifications.
        </p>

        <hr style="border: 0; border-top: 1px solid #f1f5f9; margin: 18px 0 14px;" />
        <p style="margin: 0; color: #94a3b8; font-size: 11px; text-align: center;">
          ShuttlePulse Badminton Club • Developed by Md. Sabbir Hossain Bappy at CyberSecurity Lab
        </p>
      </div>
    `;

    // Send individually in batches of 5 so member email addresses remain private
    let sentCount = 0;
    let failedCount = 0;
    const CHUNK_SIZE = 5;

    for (let i = 0; i < recipients.length; i += CHUNK_SIZE) {
      const batch = recipients.slice(i, i + CHUNK_SIZE);
      const results = await Promise.all(
        batch.map(async (recipient) => {
          try {
            const res = await fetch("https://api.brevo.com/v3/smtp/email", {
              method: "POST",
              headers: {
                accept: "application/json",
                "content-type": "application/json",
                "api-key": brevoApiKey,
              },
              body: JSON.stringify({
                sender: { name: senderName, email: senderEmail },
                to: [{ email: recipient.email, name: recipient.name }],
                subject: emailSubject,
                htmlContent: buildHtmlForMember(recipient.name),
              }),
            });
            if (!res.ok) {
              const errText = await res.text().catch(() => "");
              console.warn(
                `Brevo announcement email failed for ${recipient.email}:`,
                errText
              );
              return false;
            }
            return true;
          } catch (err) {
            console.warn(
              `Brevo announcement email exception for ${recipient.email}:`,
              err
            );
            return false;
          }
        })
      );

      for (const ok of results) {
        if (ok) sentCount += 1;
        else failedCount += 1;
      }
    }

    const message = payload.testAdminOnly
      ? sentCount > 0
        ? `Test email sent to ${recipients[0].email}.`
        : "Test email failed to send via Brevo."
      : failedCount === 0
      ? `Email sent to all ${sentCount} club ${
          sentCount === 1 ? "member" : "members"
        }.`
      : `Email sent to ${sentCount}/${recipients.length} members (${failedCount} failed).`;

    return NextResponse.json({
      success: sentCount > 0,
      sentCount,
      failedCount,
      totalRecipients: recipients.length,
      message,
    });
  } catch (error) {
    console.error("announcements/notify route exception:", error);
    return NextResponse.json(
      {
        success: false,
        sentCount: 0,
        failedCount: 0,
        totalRecipients: 0,
        message: "Failed to dispatch announcement emails.",
      },
      { status: 500 }
    );
  }
}
