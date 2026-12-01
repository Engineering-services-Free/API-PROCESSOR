import nodemailer from "nodemailer";

import { careerApplicationReceivedTemplate } from "./templates/careerApplicationReceivedTemplate";
import { careerApplicationStatusTemplate } from "./templates/careerApplicationStatusTemplate";

const siteName = "Muthammal Engineering";
const siteUrl =
  process.env.CLIENT_URL ?? "https://muthammal-engineering-website.vercel.app";
const logoUrl = `${siteUrl}/assets/logo.png`;
const supportEmail = process.env.SUPPORT_EMAIL ?? "careers@yourwebsite.com";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT ?? 587),
  secure: process.env.SMTP_SECURE === "true",
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD,
  },
});

export const sendCareerApplicationReceivedEmail = async ({
  applicantName,
  applicantEmail,
  jobTitle,
  jobLocation,
  applicationDate,
  applicationId,
}: {
  applicantName: string;
  applicantEmail: string;
  jobTitle: string;
  jobLocation?: string;
  applicationDate: string;
  applicationId: string;
}) => {
  const html = careerApplicationReceivedTemplate({
    applicantName,
    jobTitle,
    jobLocation,
    applicationDate,
    applicationId,
    logoUrl,
    siteUrl,
    siteName,
    supportEmail,
  });

  await transporter.sendMail({
    from: `"${siteName} Careers" <${process.env.SMTP_FROM_EMAIL}>`,
    to: applicantEmail,
    subject: `Application received – ${jobTitle}`,
    html,
  });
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
  const html = careerApplicationStatusTemplate({
    applicantName,
    jobTitle,
    status,
    applicationDate,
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
    from: `"${siteName} Careers" <${process.env.SMTP_FROM_EMAIL}>`,
    to: applicantEmail,
    subject: subjects[status],
    html,
  });
};
