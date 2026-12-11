import assert from "node:assert/strict";
import test from "node:test";

import {
  mapCareerDashboardAnalytics,
  mapDashboardActivityTrends,
} from "./dashboard.dao.js";

test("fills selected activity period with zeroes and keeps module counts separate", () => {
  const trends = mapDashboardActivityTrends(
    {
      services: [{ _id: "2026-01-05", count: 2 }],
      projects: [],
      clients: [{ _id: "2026-01-07", count: 1 }],
      blogs: [],
      documents: [],
      careerPosts: [],
      applications: [{ _id: "2026-01-05", count: 3 }],
      sitePages: [{ _id: "2026-01-06", count: 1 }],
    },
    "7d",
    new Date("2026-01-07T12:00:00.000Z"),
  );

  assert.equal(trends.length, 7);
  assert.deepEqual(
    trends.map(({ bucket }) => bucket),
    [
      "2026-01-01",
      "2026-01-02",
      "2026-01-03",
      "2026-01-04",
      "2026-01-05",
      "2026-01-06",
      "2026-01-07",
    ],
  );
  assert.equal(trends[4].services, 2);
  assert.equal(trends[4].applications, 3);
  assert.equal(trends[5].sitePages, 1);
  assert.equal(trends[6].clients, 1);
  assert.equal(trends[0].projects, 0);
});

test("builds an hourly activity range for today", () => {
  const trends = mapDashboardActivityTrends(
    {
      services: [{ _id: "2026-01-07T09", count: 1 }],
      projects: [],
      clients: [],
      blogs: [],
      documents: [],
      careerPosts: [],
      applications: [],
      sitePages: [],
    },
    "today",
    new Date("2026-01-07T12:00:00.000Z"),
  );

  assert.equal(trends.length, 24);
  assert.equal(trends[9].bucket, "2026-01-07T09");
  assert.equal(trends[9].services, 1);
  assert.equal(trends[23].services, 0);
});

test("maps persisted career post and application statuses without conflating them", () => {
  const career = mapCareerDashboardAnalytics(
    {
      totalPosts: [{ total: 4 }],
      statusCounts: [
        { _id: "published", count: 2, activeCount: 1 },
        { _id: "draft", count: 1, activeCount: 0 },
        { _id: "closed", count: 1, activeCount: 0 },
      ],
      recentCareerPosts: [],
      activity: [],
      previousActivity: [],
    },
    {
      summary: [
        {
          totalApplications: 5,
          newApplications: 2,
          reviewedApplications: 1,
          shortlisted: 1,
          rejected: 1,
        },
      ],
      recentApplications: [],
      applicationsPerJob: [],
      monthlyTrends: [],
      activity: [],
      previousActivity: [],
    },
    new Date("2026-12-12T00:00:00.000Z"),
  );

  assert.deepEqual(career.overview, {
    totalPosts: 4,
    publishedPosts: 2,
    draftPosts: 1,
    closedPosts: 1,
    activePublishedPosts: 1,
    totalApplications: 5,
    newApplications: 2,
    reviewedApplications: 1,
    shortlisted: 1,
    rejected: 1,
  });
  assert.equal(career.applicationTrends.length, 6);
  assert.equal(
    career.applicationTrends.reduce(
      (total, trend) => total + trend.applications,
      0,
    ),
    0,
  );
});

test("fills missing recent application months with zero counts", () => {
  const career = mapCareerDashboardAnalytics(
    undefined,
    {
      summary: [],
      recentApplications: [],
      applicationsPerJob: [],
      monthlyTrends: [
        { year: 2026, month: 12, applications: 3 },
        { year: 2026, month: 10, applications: 2 },
      ],
      activity: [],
      previousActivity: [],
    },
    new Date("2026-12-12T00:00:00.000Z"),
  );

  assert.deepEqual(
    career.applicationTrends.map(({ month, applications }) => [
      month,
      applications,
    ]),
    [
      ["2026-07", 0],
      ["2026-08", 0],
      ["2026-09", 0],
      ["2026-10", 2],
      ["2026-11", 0],
      ["2026-12", 3],
    ],
  );
});
