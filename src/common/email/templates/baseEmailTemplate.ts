import { escapeHtml } from "../html.utils";

export interface BaseEmailTemplateData {
  logoUrl: string;
  siteUrl: string;
  siteName: string;
  applicantName: string;
}

export const baseEmailTemplate = ({
  logoUrl,
  siteUrl,
  siteName,
  applicantName,
  heading,
  intro,
  content,
  footerNote,
}: BaseEmailTemplateData & {
  heading: string;
  intro: string;
  content: string;
  footerNote?: string;
}): string => {
  const safeHeading = escapeHtml(heading);
  const safeIntro = intro;
  const safeContent = content;
  const safeLogoUrl = escapeHtml(logoUrl);
  const safeSiteUrl = escapeHtml(siteUrl);
  const safeSiteName = escapeHtml(siteName);

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="x-apple-disable-message-reformatting" />
    <title>${safeHeading}</title>
  </head>

  <body
    style="
      margin: 0;
      padding: 0;
      background-color: #f4f5f7;
      font-family: Arial, Helvetica, sans-serif;
      color: #1f2937;
    "
  >
    <table
      role="presentation"
      width="100%"
      cellpadding="0"
      cellspacing="0"
      border="0"
      style="
        width: 100%;
        background-color: #f4f5f7;
        padding: 32px 16px;
      "
    >
      <tr>
        <td align="center">
          <table
            role="presentation"
            width="600"
            cellpadding="0"
            cellspacing="0"
            border="0"
            style="
              width: 100%;
              max-width: 600px;
              background-color: #ffffff;
              border-radius: 12px;
              overflow: hidden;
              box-shadow: 0 4px 20px rgba(15, 23, 42, 0.08);
            "
          >
            <tr>
              <td
                align="center"
                style="
                  padding: 28px 32px;
                  border-bottom: 1px solid #e5e7eb;
                "
              >
                <a
                  href="${safeSiteUrl}"
                  target="_blank"
                  style="text-decoration: none;"
                >
                  <img
                    src="${safeLogoUrl}"
                    alt="${safeSiteName}"
                    width="150"
                    style="
                      display: block;
                      width: 150px;
                      max-width: 150px;
                      height: auto;
                      border: 0;
                    "
                  />
                </a>
              </td>
            </tr>

            <tr>
              <td style="padding: 32px;">
                <h1
                  style="
                    margin: 0 0 12px;
                    font-size: 24px;
                    line-height: 32px;
                    color: #111827;
                  "
                >
                  ${safeHeading}
                </h1>

                <p
                  style="
                    margin: 0 0 20px;
                    font-size: 15px;
                    line-height: 24px;
                    color: #4b5563;
                  "
                >
                  ${safeIntro}
                </p>

                ${safeContent}
              </td>
            </tr>

            <tr>
              <td
                style="
                  padding: 24px 32px;
                  background-color: #f9fafb;
                  border-top: 1px solid #e5e7eb;
                "
              >
                <p
                  style="
                    margin: 0 0 8px;
                    font-size: 13px;
                    line-height: 20px;
                    color: #6b7280;
                  "
                >
                  ${escapeHtml(footerNote ?? "")}
                </p>

                <p
                  style="
                    margin: 0;
                    font-size: 13px;
                    line-height: 20px;
                    color: #6b7280;
                  "
                >
                  © ${new Date().getFullYear()} ${safeSiteName}. All rights reserved.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
};
