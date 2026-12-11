import assert from "node:assert/strict";
import test from "node:test";

import { CareerApplyService } from "./careerApply.service";
import { careerApplicationReceivedTemplate } from "../common/email/templates/careerApplicationReceivedTemplate";
import { formatEmailDate } from "../common/email/date.utils";

test("career application persists and sends received notification", async () => {
  const created = {
    _id: { toString: () => "507f1f77bcf86cd799439011" },
    jobId: { toString: () => "507f1f77bcf86cd799439012" },
    fullName: "Test Applicant",
    email: "test@example.com",
    phone: "9876543210",
    resume: "https://example.com/resume.pdf",
    status: "pending" as const,
    appliedAt: new Date("2026-12-11T00:00:00.000Z"),
  };
  let received: unknown;
  const service = new CareerApplyService(
    {
      createCareerApply: async () => created,
      findCareerApplies: async () => ({ items: [], pagination: {} }),
      findCareerApplyById: async () => created,
      findCareerApplyByJobAndContact: async () => null,
      updateCareerApplyById: async () => created,
      deleteCareerApplyById: async () => created,
    } as never,
    {
      findCareerPostById: async () => ({
        jobTitle: "Engineer",
        location: "Chennai",
        status: "published",
        isActive: true,
      }),
    } as never,
    {
      sendReceived: async (data) => {
        received = data;
        return { applicantAccepted: true, internalAccepted: true };
      },
      sendStatus: async () => undefined,
    },
  );

  const result = await service.createCareerApply({
    jobId: "507f1f77bcf86cd799439012",
    fullName: "Test Applicant",
    email: "test@example.com",
    phone: "9876543210",
    resume: "https://example.com/resume.pdf",
  });

  assert.equal(result, created);
  assert.equal(
    (received as { applicantEmail: string }).applicantEmail,
    "test@example.com",
  );
});

test("application received template escapes applicant values", () => {
  const html = careerApplicationReceivedTemplate({
    applicantName: "<script>alert(1)</script>",
    jobTitle: "Engineer <b>",
    applicationDate: "2026-12-11",
    applicationId: "ref123",
    logoUrl: "https://example.com/logo.png",
    siteUrl: "https://example.com",
    siteName: "Muthammal Engineering",
    supportEmail: "careers@muthammalengineering.com",
  });

  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /Engineer &lt;b&gt;/);
});

test("formats application date in 12-hour India time", () => {
  assert.equal(
    formatEmailDate("2026-12-11T16:05:13.835Z"),
    "Dec 11, 2026, 9:35 PM",
  );
});
