import { baseEmailTemplate } from "./baseEmailTemplate";

export interface CareerApplicationReceivedData {
  applicantName: string;
  jobTitle: string;
  jobLocation?: string;
  applicationDate: string;
  applicationId: string;
  logoUrl: string;
  siteUrl: string;
  siteName: string;
  supportEmail: string;
}

export const careerApplicationReceivedTemplate = (
  data: CareerApplicationReceivedData,
): string => {
  const {
    applicantName,
    jobTitle,
    jobLocation,
    applicationDate,
    applicationId,
    logoUrl,
    siteUrl,
    siteName,
    supportEmail,
  } = data;

  return baseEmailTemplate({
    logoUrl,
    siteUrl,
    siteName,
    applicantName,

    heading: "Your job application has been received",

    intro: `Dear ${applicantName},<br /><br />Thank you for applying for the <strong>${jobTitle}</strong> position at ${siteName}. We have successfully received your application and our recruitment team will review it shortly.`,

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
              <strong>Position:</strong> ${jobTitle}
            </p>

            ${
              jobLocation
                ? `<p
                    style="
                      margin: 0 0 10px;
                      font-size: 14px;
                      line-height: 22px;
                      color: #374151;
                    "
                  >
                    <strong>Location:</strong> ${jobLocation}
                  </p>`
                : ""
            }

            <p
              style="
                margin: 0 0 10px;
                font-size: 14px;
                line-height: 22px;
                color: #374151;
              "
            >
              <strong>Application submitted:</strong> ${applicationDate}
            </p>

            <p
              style="
                margin: 0;
                font-size: 14px;
                line-height: 22px;
                color: #374151;
              "
            >
              <strong>Application reference:</strong> ${applicationId}
            </p>
          </td>
        </tr>
      </table>

      <p
        style="
          margin: 0 0 20px;
          font-size: 15px;
          line-height: 24px;
          color: #4b5563;
        "
      >
        Your CV/Resume has been securely attached to your application. If your
        qualifications match our requirements, our team may contact you for the
        next stage of the recruitment process.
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
              View open positions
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
