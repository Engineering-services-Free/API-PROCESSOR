import nodemailer from "nodemailer";

import { careerApplicationReceivedTemplate } from "./templates/careerApplicationReceivedTemplate";
import { careerApplicationStatusTemplate } from "./templates/careerApplicationStatusTemplate";
import { escapeHtml } from "./html.utils";
import { formatEmailDate } from "./date.utils";

const siteName = "Muthammal Engineering";
const siteUrl =
  process.env.CLIENT_URL ?? "https://muthammal-engineering-website.vercel.app";
const logoUrl = `${siteUrl}/logo.png`;
const supportEmail =
  process.env.SUPPORT_EMAIL ?? "info@muthammalengineering.com";

interface EmailConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  password: string;
  fromEmail: string;
  notificationEmail: string;
}

const logEmailFailure = (stage: string, error: unknown): void => {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String(error.code)
      : error instanceof Error
        ? error.name
        : "UNKNOWN";
  const responseCode =
    typeof error === "object" && error !== null && "responseCode" in error
      ? String(error.responseCode)
      : undefined;

  console.error("Career email stage failed", { stage, code, responseCode });
};

const getEmailConfig = (): EmailConfig => {
  const host = process.env.SMTP_HOST?.trim();
  const port = Number(process.env.SMTP_PORT ?? "587");
  const user = process.env.SMTP_USER?.trim();
  const password = process.env.SMTP_PASSWORD;
  const fromEmail =
    process.env.SMTP_FROM_EMAIL?.trim() ?? user;
  const notificationEmail =
    process.env.SMTP_NOTIFICATION_EMAIL?.trim() ??
    process.env.SMTP_FROM_EMAIL?.trim() ??
    user;

  if (!host || !user || !password || !fromEmail || !notificationEmail) {
    throw new Error("SMTP configuration is incomplete");
  }
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("SMTP_PORT is invalid");
  }

  return {
    host,
    port,
    secure: process.env.SMTP_SECURE === "true",
    user,
    password,
    fromEmail,
    notificationEmail,
  };
};

const createTransporter = () => {
  const config = getEmailConfig();
  return nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: { user: config.user, pass: config.password },
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 30_000,
    pool: true,
    maxConnections: 3,
  });
};

export const verifyEmailConnection = async (): Promise<void> => {
  await createTransporter().verify();
};

const getResumeAttachment = async (
  resume: string,
): Promise<{ filename: string; content: Buffer; contentType: "application/pdf" } | undefined> => {
  if (resume.startsWith("https://")) {
    const response = await fetch(resume, {
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) {
      throw new Error("Unable to download resume attachment");
    }
    const contentType = response.headers.get("content-type")?.split(";")[0];
    if (contentType !== "application/pdf") {
      throw new Error("Resume attachment is not a PDF");
    }
    const content = Buffer.from(await response.arrayBuffer());
    if (content.byteLength > 10 * 1024 * 1024) {
      throw new Error("Resume attachment exceeds 10 MB");
    }
    return {
      filename: "resume.pdf",
      content,
      contentType: "application/pdf",
    };
  }

  if (/^[A-Za-z0-9_-]+(?:\/[A-Za-z0-9._-]+)+$/.test(resume)) {
    const { bucket } = await import("../../db/firebase.js");
    const [downloadResult] = await bucket.file(resume).download();
    if (downloadResult.byteLength > 10 * 1024 * 1024) {
      throw new Error("Resume attachment exceeds 10 MB");
    }
    return {
      filename: resume.split("/").pop() ?? "resume.pdf",
      content: downloadResult,
      contentType: "application/pdf",
    };
  }

  throw new Error("Invalid resume reference");
};

export const sendCareerApplicationReceivedEmail = async ({
  applicantName,
  applicantEmail,
  jobTitle,
  jobLocation,
  applicationDate,
  applicationId,
  resume,
}: {
  applicantName: string;
  applicantEmail: string;
  jobTitle: string;
  jobLocation?: string;
  applicationDate: string;
  applicationId: string;
  resume?: string;
}) => {
  let stage = "smtp-configuration";
  try {
    const config = getEmailConfig();
    stage = "transporter-creation";
    const transporter = createTransporter();
    stage = "template-rendering";
    const formattedApplicationDate = formatEmailDate(applicationDate);
    const html = careerApplicationReceivedTemplate({
      applicantName,
      jobTitle,
      jobLocation,
      applicationDate: formattedApplicationDate,
      applicationId,
      logoUrl,
      siteUrl,
      siteName,
      supportEmail,
    });
    const safeName = escapeHtml(applicantName);
    const safeJobTitle = escapeHtml(jobTitle);
    const text = `Dear ${safeName},\n\nWe received your application for ${safeJobTitle}.\nApplication reference: ${escapeHtml(applicationId)}\nSubmitted: ${escapeHtml(formattedApplicationDate)}\n\n${siteName}`;

    stage = "resume-attachment";
    const attachment = resume
      ? await getResumeAttachment(resume).catch((error) => {
          logEmailFailure("resume-attachment", error);
          return undefined;
        })
      : undefined;

    stage = "smtp-send";
    const results = await Promise.allSettled([
      transporter.sendMail({
        from: `"${siteName} Careers" <${config.fromEmail}>`,
        to: applicantEmail,
        subject: `Application received - ${jobTitle}`,
        text,
        html,
      }),
      transporter.sendMail({
        from: `"${siteName} Careers" <${config.fromEmail}>`,
        to: config.notificationEmail,
        replyTo: applicantEmail,
        subject: `New career application - ${jobTitle}`,
        text: `A new application was submitted.\n\nApplicant: ${applicantName}\nEmail: ${applicantEmail}\nPhone: available in the application record\nPosition: ${jobTitle}\nReference: ${applicationId}`,
        html: `<p>A new career application was submitted.</p><p><strong>Applicant:</strong> ${escapeHtml(applicantName)}<br/><strong>Email:</strong> ${escapeHtml(applicantEmail)}<br/><strong>Position:</strong> ${safeJobTitle}<br/><strong>Reference:</strong> ${escapeHtml(applicationId)}</p>`,
        ...(attachment ? { attachments: [attachment] } : {}),
      }),
    ]);

    const deliveryRoles = ["applicant acknowledgement", "internal notification"];
    results.forEach((result, index) => {
      if (result.status === "rejected") {
        logEmailFailure(`smtp-send:${deliveryRoles[index]}`, result.reason);
      }
    });

    const outcome = {
      applicantAccepted: results[0].status === "fulfilled",
      internalAccepted: results[1].status === "fulfilled",
    };
    console.info("Career application SMTP acceptance result", outcome);
    return outcome;
  } catch (error) {
    logEmailFailure(stage, error);
    throw error;
  }
};

export const sendCareerApplicationStatusEmail = async ({
  applicantName,
  applicantEmail,
  jobTitle,
  status,
  applicationDate,
  applicationId,
}: {
  applicantName: string;
  applicantEmail: string;
  jobTitle: string;
  status: "reviewed" | "shortlisted" | "rejected";
  applicationDate: string;
  applicationId: string;
}) => {
  const config = getEmailConfig();
  const transporter = createTransporter();
  const formattedApplicationDate = formatEmailDate(applicationDate);
  const html = careerApplicationStatusTemplate({
    applicantName,
    jobTitle,
    status,
    applicationDate: formattedApplicationDate,
    applicationId,
    logoUrl,
    siteUrl,
    siteName,
    supportEmail,
  });

  const subjects: Record<typeof status, string> = {
    reviewed: `Application update – ${jobTitle}`,
    shortlisted: `You have been shortlisted – ${jobTitle}`,
    rejected: `Application update – ${jobTitle}`,
  };

  await transporter.sendMail({
    from: `"${siteName} Careers" <${config.fromEmail}>`,
    to: applicantEmail,
    subject: subjects[status],
    text: `Dear ${applicantName},\n\nYour application for ${jobTitle} has been updated to ${status}.\nApplication reference: ${applicationId}\nSubmitted: ${formattedApplicationDate}\n\n${siteName}`,
    html,
  });
};
