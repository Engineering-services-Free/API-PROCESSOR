import { baseEmailTemplate } from "./baseEmailTemplate";
import { escapeHtml } from "../html.utils";

export type CareerApplicationEmailStatus =
  | "reviewed"
  | "shortlisted"
  | "rejected";

export interface CareerApplicationStatusData {
  applicantName: string;
  jobTitle: string;
  status: CareerApplicationEmailStatus;
  applicationDate: string;
  applicationId: string;
  logoUrl: string;
  siteUrl: string;
  siteName: string;
  supportEmail: string;
}

const statusContent: Record<
  CareerApplicationEmailStatus,
  {
    heading: string;
    badgeColor: string;
    badgeText: string;
    message: string;
    nextSteps: string;
  }
> = {
  reviewed: {
    heading: "Your job application has been reviewed",
    badgeColor: "#dbeafe",
    badgeText: "#1d4ed8",
    message:
      "Your application has been reviewed by our recruitment team. We are currently assessing your profile against the requirements for this role.",
    nextSteps:
      "No further action is required from you at this time. We will contact you if your profile progresses to the next stage.",
  },

  shortlisted: {
    heading: "You have been shortlisted",
    badgeColor: "#dcfce7",
    badgeText: "#166534",
    message:
      "Congratulations! Your application has been shortlisted for the next stage of the recruitment process.",
    nextSteps:
      "Our recruitment team will contact you using the email address and phone number provided in your application with further instructions.",
  },

  rejected: {
    heading: "Update on your job application",
    badgeColor: "#fee2e2",
    badgeText: "#991b1b",
    message:
      "Thank you for your interest in this position. After careful consideration, we have decided not to move forward with your application at this time.",
    nextSteps:
      "This decision does not diminish the value of your experience and qualifications. We encourage you to explore future opportunities that match your profile.",
  },
};

export const careerApplicationStatusTemplate = (
  data: CareerApplicationStatusData,
): string => {
  const {
    applicantName,
    jobTitle,
    status,
    applicationDate,
    applicationId,
    logoUrl,
    siteUrl,
    siteName,
    supportEmail,
  } = data;

  const content = statusContent[status];

  return baseEmailTemplate({
    logoUrl,
    siteUrl,
    siteName,
    applicantName,

    heading: content.heading,

    intro: `Dear ${escapeHtml(applicantName)},<br /><br />We are writing to update you regarding your application for the <strong>${escapeHtml(jobTitle)}</strong> position at ${escapeHtml(siteName)}.`,

    content: `
      <table
        role="presentation"
        width="100%"
        cellpadding="0"
        cellspacing="0"
        border="0"
        style="
          width: 100%;
          background-color: #f9fafb;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          margin-bottom: 24px;
        "
      >
        <tr>
          <td style="padding: 20px;">
            <p
              style="
                margin: 0 0 10px;
                font-size: 14px;
                line-height: 22px;
                color: #374151;
              "
            >
              <strong>Position:</strong> ${escapeHtml(jobTitle)}
            </p>

            <p
              style="
                margin: 0 0 10px;
                font-size: 14px;
                line-height: 22px;
                color: #374151;
              "
            >
              <strong>Application reference:</strong> ${escapeHtml(applicationId)}
            </p>

            <p
              style="
                margin: 0 0 14px;
                font-size: 14px;
                line-height: 22px;
                color: #374151;
              "
            >
              <strong>Application submitted:</strong> ${escapeHtml(applicationDate)}
            </p>

            <span
              style="
                display: inline-block;
                padding: 6px 14px;
                background-color: ${content.badgeColor};
                color: ${content.badgeText};
                font-size: 12px;
                font-weight: 700;
                text-transform: uppercase;
                letter-spacing: 0.06em;
                border-radius: 999px;
              "
            >
              ${content.badgeText === "#166534" ? "Shortlisted" : content.badgeText === "#1d4ed8" ? "Reviewed" : "Not selected"}
            </span>
          </td>
        </tr>
      </table>

      <p
        style="
          margin: 0 0 16px;
          font-size: 15px;
          line-height: 24px;
          color: #4b5563;
        "
      >
        ${escapeHtml(content.message)}
      </p>

      <p
        style="
          margin: 0 0 24px;
          font-size: 15px;
          line-height: 24px;
          color: #4b5563;
        "
      >
        ${escapeHtml(content.nextSteps)}
      </p>

      <table
        role="presentation"
        cellpadding="0"
        cellspacing="0"
        border="0"
      >
        <tr>
          <td align="center" style="border-radius: 999px;">
            <a
              href="${siteUrl}/careers"
              target="_blank"
              style="
                display: inline-block;
                padding: 13px 28px;
                background-color: #111827;
                color: #ffffff;
                font-size: 14px;
                font-weight: 700;
                text-decoration: none;
                border-radius: 999px;
              "
            >
              Explore open positions
            </a>
          </td>
        </tr>
      </table>

      <p
        style="
          margin: 24px 0 0;
          font-size: 14px;
          line-height: 22px;
          color: #4b5563;
        "
      >
        If you have any questions, please contact us at
        <a
          href="mailto:${supportEmail}"
          style="color: #2563eb; text-decoration: underline;"
        >
          ${supportEmail}
        </a>.
      </p>
    `,

    footerNote:
      "Please do not reply directly to this email. This is an automated notification.",
  });
};
