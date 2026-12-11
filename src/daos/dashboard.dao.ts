import type { Model, PipelineStage } from "mongoose";

import {
  AboutModel,
  BlogModel,
  CareerPostModel,
  ClientModel,
  ContactModel,
  DocumentModel,
  FounderModel,
  JobCategoryModel,
  JobApplyModel,
  LandingPageModel,
  CareerApplicationNotificationModel,
  ProjectModel,
  ServiceModel,
} from "../persistance/model/index.js";
import type {
  About,
  Blog,
  Client,
  Contact,
  Document,
  Founder,
  JobCategory,
  LandingPage,
  Project,
  Service,
} from "../persistance/typings/index.js";
import type {
  CareerApplyStatus,
  CareerPostStatus,
} from "../persistance/typings/career.typings.js";

interface DashboardRecord {
  id: string;
  createdAt: Date;
  updatedAt?: Date;
  activityTitle?: string;
  activitySubtitle?: string;
  status?: string;
}

export type DashboardPeriod = "today" | "7d" | "30d" | "90d";

export interface DashboardActivity {
  id: string;
  module: string;
  title: string;
  description?: string;
  href: string;
  timestamp: Date;
  status?: string;
  action: "Added" | "Updated";
}

export interface DashboardActivityTrend {
  bucket: string;
  label: string;
  services: number;
  projects: number;
  clients: number;
  blogs: number;
  documents: number;
  careerPosts: number;
  applications: number;
  sitePages: number;
}

export type DashboardMetricKey =
  | "services"
  | "projects"
  | "clients"
  | "blogs"
  | "documents"
  | "aboutPages"
  | "founderProfiles"
  | "landingPages"
  | "contactProfiles"
  | "careerPosts"
  | "careerCategories"
  | "applications";

export interface DashboardPeriodComparison {
  current: number;
  previous: number;
}

export type DashboardPeriodComparisons = Record<
  DashboardMetricKey,
  DashboardPeriodComparison
>;

interface DashboardTrendCount {
  _id: string;
  count: number;
}

interface DashboardStatusCount {
  status: string;
  count: number;
}

export interface DashboardServiceRecord extends DashboardRecord {
  title: string;
  slug: string;
  status: Service["status"];
}

export interface DashboardProjectRecord extends DashboardRecord {
  title: string;
  slug: string;
  status: Project["status"];
  year: number;
}

export interface DashboardClientRecord extends DashboardRecord {
  name: string;
  industry: string;
}

export interface DashboardBlogRecord extends DashboardRecord {
  title: string;
  slug: string;
  status: Blog["status"];
}

export interface DashboardRecentCareerApplication extends DashboardRecord {
  applicantName: string;
  email: string;
  jobTitle: string;
  status: CareerApplyStatus;
  appliedAt: Date;
}

export interface DashboardRecentCareerPost extends DashboardRecord {
  jobTitle: string;
  status: CareerPostStatus;
  postedAt: Date;
  updatedAt: Date;
  applicationCount: number;
}

export interface DashboardApplicationsPerJob {
  jobId: string;
  jobTitle: string;
  applicationCount: number;
}

export interface DashboardApplicationTrend {
  month: string;
  applications: number;
}

export interface DashboardCareerData {
  overview: {
    totalPosts: number;
    publishedPosts: number;
    draftPosts: number;
    closedPosts: number;
    activePublishedPosts: number;
    totalApplications: number;
    newApplications: number;
    reviewedApplications: number;
    shortlisted: number;
    rejected: number;
  };
  postStatusCounts: Array<{ status: CareerPostStatus; count: number }>;
  recentApplications: DashboardRecentCareerApplication[];
  recentCareerPosts: DashboardRecentCareerPost[];
  applicationsPerJob: DashboardApplicationsPerJob[];
  applicationTrends: DashboardApplicationTrend[];
}

export interface DashboardData {
  counts: {
    services: number;
    projects: number;
    clients: number;
    blogs: number;
    documents: number;
    aboutPages: number;
    founderProfiles: number;
    landingPages: number;
    contactProfiles: number;
    careerPosts: number;
    careerCategories: number;
    applications: number;
    unreadNotifications: number;
  };
  statusCounts: {
    services: DashboardStatusCount[];
    projects: DashboardStatusCount[];
    blogs: DashboardStatusCount[];
  };
  recent: {
    services: DashboardServiceRecord[];
    projects: DashboardProjectRecord[];
    clients: DashboardClientRecord[];
    blogs: DashboardBlogRecord[];
  };
  career: DashboardCareerData;
  activity: DashboardActivity[];
  activityTrends: DashboardActivityTrend[];
  period: DashboardPeriod;
  periodComparisons: DashboardPeriodComparisons;
  lastUpdated: Date;
}

interface DashboardAggregate<RecordType> {
  counts: { total: number }[];
  recent: RecordType[];
  activityRecords: RecordType[];
  statusCounts: Array<{ _id: string; count: number }>;
  activity: DashboardTrendCount[];
  previousActivity: Array<{ total: number }>;
}

interface DashboardSummary<RecordType> {
  count: number;
  recent: RecordType[];
  activityRecords: RecordType[];
  statusCounts: DashboardStatusCount[];
  activity: DashboardTrendCount[];
  previousCount: number;
}

interface CareerPostAnalyticsResult {
  totalPosts: { total: number }[];
  statusCounts: Array<{
    _id: CareerPostStatus;
    count: number;
    activeCount: number;
  }>;
  recentCareerPosts: DashboardRecentCareerPost[];
  activity: DashboardTrendCount[];
  previousActivity: Array<{ total: number }>;
}

interface CareerApplicationAnalyticsResult {
  summary: Array<{
    totalApplications: number;
    newApplications: number;
    reviewedApplications: number;
    shortlisted: number;
    rejected: number;
  }>;
  recentApplications: DashboardRecentCareerApplication[];
  applicationsPerJob: DashboardApplicationsPerJob[];
  monthlyTrends: Array<{
    year: number;
    month: number;
    applications: number;
  }>;
  activity: DashboardTrendCount[];
  previousActivity: Array<{ total: number }>;
}

interface CareerStatusCount {
  status: CareerPostStatus;
  count: number;
}

interface CareerDashboardResult {
  data: DashboardCareerData;
  postActivity: DashboardTrendCount[];
  applicationActivity: DashboardTrendCount[];
  previousPostCount: number;
  previousApplicationCount: number;
}

function getTrendStartDate(now: Date): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1));
}

function getActivityStartDate(period: DashboardPeriod, now: Date): Date {
  const start = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  const days = period === "today" ? 0 : Number.parseInt(period, 10) - 1;
  start.setUTCDate(start.getUTCDate() - days);
  return start;
}

function getPreviousActivityRange(
  period: DashboardPeriod,
  activityStart: Date,
  now: Date,
): { start: Date; end: Date } {
  const days = period === "today" ? 1 : Number.parseInt(period, 10);
  const start = new Date(activityStart);
  start.setUTCDate(start.getUTCDate() - days);
  const end = new Date(now);
  end.setUTCDate(end.getUTCDate() - days);
  return { start, end };
}

function getActivityBucketExpression(
  field: string,
  period: DashboardPeriod,
) {
  return {
    $dateToString: {
      format: period === "today" ? "%Y-%m-%dT%H" : "%Y-%m-%d",
      date: `$${field}`,
      timezone: "UTC",
    },
  };
}

type ActivityTrendSource =
  | "services"
  | "projects"
  | "clients"
  | "blogs"
  | "documents"
  | "careerPosts"
  | "applications"
  | "sitePages";

type DashboardActivityTrendInput = Record<
  ActivityTrendSource,
  DashboardTrendCount[]
>;

function sumActivityCounts(rows: DashboardTrendCount[]): number {
  return rows.reduce((total, row) => total + row.count, 0);
}

export function mapDashboardActivityTrends(
  source: DashboardActivityTrendInput,
  period: DashboardPeriod,
  now: Date,
): DashboardActivityTrend[] {
  const start = getActivityStartDate(period, now);
  const buckets: Array<{ bucket: string; label: string }> = [];
  const bucketCount = period === "today" ? 24 : Number.parseInt(period, 10);

  for (let index = 0; index < bucketCount; index += 1) {
    if (period === "today") {
      const hour = String(index).padStart(2, "0");
      buckets.push({
        bucket: `${start.toISOString().slice(0, 10)}T${hour}`,
        label: `${hour}:00`,
      });
      continue;
    }

    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + index);
    const bucket = date.toISOString().slice(0, 10);
    buckets.push({
      bucket,
      label: bucket,
    });
  }

  const toMap = (rows: DashboardTrendCount[]) =>
    new Map(rows.map(({ _id, count }) => [_id, count]));
  const values: Record<ActivityTrendSource, Map<string, number>> = {
    services: toMap(source.services),
    projects: toMap(source.projects),
    clients: toMap(source.clients),
    blogs: toMap(source.blogs),
    documents: toMap(source.documents),
    careerPosts: toMap(source.careerPosts),
    applications: toMap(source.applications),
    sitePages: toMap(source.sitePages),
  };

  return buckets.map(({ bucket, label }) => ({
    bucket,
    label,
    services: values.services.get(bucket) ?? 0,
    projects: values.projects.get(bucket) ?? 0,
    clients: values.clients.get(bucket) ?? 0,
    blogs: values.blogs.get(bucket) ?? 0,
    documents: values.documents.get(bucket) ?? 0,
    careerPosts: values.careerPosts.get(bucket) ?? 0,
    applications: values.applications.get(bucket) ?? 0,
    sitePages: values.sitePages.get(bucket) ?? 0,
  }));
}

function createApplicationTrends(
  monthlyTrends: CareerApplicationAnalyticsResult["monthlyTrends"],
  now: Date,
): DashboardApplicationTrend[] {
  const counts = new Map(
    monthlyTrends.map(({ year, month, applications }) => [
      `${year}-${String(month).padStart(2, "0")}`,
      applications,
    ]),
  );

  return Array.from({ length: 6 }, (_value, index) => {
    const date = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + index, 1),
    );
    const month = `${date.getUTCFullYear()}-${String(
      date.getUTCMonth() + 1,
    ).padStart(2, "0")}`;
    return { month, applications: counts.get(month) ?? 0 };
  });
}

export function mapCareerDashboardAnalytics(
  postAnalytics: CareerPostAnalyticsResult | undefined,
  applicationAnalytics: CareerApplicationAnalyticsResult | undefined,
  now: Date,
): DashboardCareerData {
  const postCounts = new Map(
    postAnalytics?.statusCounts.map(({ _id, count }) => [_id, count]) ?? [],
  );
  const activePublishedCount =
    postAnalytics?.statusCounts.find(({ _id }) => _id === "published")
      ?.activeCount ?? 0;
  const applicationSummary = applicationAnalytics?.summary[0];
  const postStatusCounts: CareerStatusCount[] = [
    { status: "published", count: postCounts.get("published") ?? 0 },
    { status: "draft", count: postCounts.get("draft") ?? 0 },
    { status: "closed", count: postCounts.get("closed") ?? 0 },
  ];

  return {
    overview: {
      totalPosts: postAnalytics?.totalPosts[0]?.total ?? 0,
      publishedPosts: postCounts.get("published") ?? 0,
      draftPosts: postCounts.get("draft") ?? 0,
      closedPosts: postCounts.get("closed") ?? 0,
      activePublishedPosts: activePublishedCount,
      totalApplications: applicationSummary?.totalApplications ?? 0,
      newApplications: applicationSummary?.newApplications ?? 0,
      reviewedApplications: applicationSummary?.reviewedApplications ?? 0,
      shortlisted: applicationSummary?.shortlisted ?? 0,
      rejected: applicationSummary?.rejected ?? 0,
    },
    postStatusCounts,
    recentApplications: applicationAnalytics?.recentApplications ?? [],
    recentCareerPosts: postAnalytics?.recentCareerPosts ?? [],
    applicationsPerJob: applicationAnalytics?.applicationsPerJob ?? [],
    applicationTrends: createApplicationTrends(
      applicationAnalytics?.monthlyTrends ?? [],
      now,
    ),
  };
}

function createDashboardPipeline(
  fields: Record<string, 1 | string | { $literal: string }>,
  period: DashboardPeriod,
  activityStart: Date,
  now: Date,
  previousStart: Date,
  previousEnd: Date,
  activityField = "createdAt",
  includeStatusCounts = false,
): PipelineStage[] {
  return [
    {
      $facet: {
        counts: [{ $count: "total" }],
        recent: [
          { $sort: { createdAt: -1, _id: -1 } },
          { $limit: 5 },
          {
            $project: {
              _id: 0,
              id: { $toString: "$_id" },
              createdAt: 1,
              updatedAt: 1,
              ...fields,
            },
          },
        ],
        activityRecords: [
          {
            $match: {
              updatedAt: { $gte: activityStart, $lte: now },
            },
          },
          { $sort: { updatedAt: -1, _id: -1 } },
          { $limit: 5 },
          {
            $project: {
              _id: 0,
              id: { $toString: "$_id" },
              createdAt: 1,
              updatedAt: 1,
              ...fields,
            },
          },
        ],
        ...(includeStatusCounts
          ? {
              statusCounts: [
                {
                  $group: {
                    _id: "$status",
                    count: { $sum: 1 },
                  },
                },
                { $sort: { _id: 1 } },
              ],
            }
          : {}),
        activity: [
          {
            $match: {
              [activityField]: { $gte: activityStart, $lte: now },
            },
          },
          {
            $group: {
              _id: getActivityBucketExpression(activityField, period),
              count: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
        ],
        previousActivity: [
          {
            $match: {
              [activityField]: { $gte: previousStart, $lt: previousEnd },
            },
          },
          { $count: "total" },
        ],
      },
    },
  ];
}

export class DashboardDao {
  private async getCollectionSummary<Source, RecordType extends DashboardRecord>(
    model: Model<Source>,
    fields: Record<string, 1 | string | { $literal: string }>,
    period: DashboardPeriod,
    activityStart: Date,
    now: Date,
    includeStatusCounts = false,
    activityField = "createdAt",
  ): Promise<DashboardSummary<RecordType>> {
    const previousRange = getPreviousActivityRange(
      period,
      activityStart,
      now,
    );
    const [result] = await model
      .aggregate<DashboardAggregate<RecordType>>(
        createDashboardPipeline(
          fields,
          period,
          activityStart,
          now,
          previousRange.start,
          previousRange.end,
          activityField,
          includeStatusCounts,
        ),
      )
      .exec();

    return {
      count: result?.counts[0]?.total ?? 0,
      recent: result?.recent ?? [],
      activityRecords: result?.activityRecords ?? [],
      statusCounts: (result?.statusCounts ?? []).map(({ _id, count }) => ({
        status: _id,
        count,
      })),
      activity: result?.activity ?? [],
      previousCount: result?.previousActivity[0]?.total ?? 0,
    };
  }

  public async getDashboard(
    period: DashboardPeriod = "30d",
  ): Promise<DashboardData> {
    const now = new Date();
    const activityStart = getActivityStartDate(period, now);
    const [
      services,
      projects,
      clients,
      blogs,
      documents,
      aboutPages,
      founderProfiles,
      landingPages,
      contactProfiles,
      careerCategories,
      careerResult,
      unreadNotifications,
    ] = await Promise.all([
      this.getCollectionSummary<Service, DashboardServiceRecord>(
        ServiceModel,
        {
          title: 1,
          slug: 1,
          status: 1,
          activityTitle: "$title",
        },
        period,
        activityStart,
        now,
        true,
      ),
      this.getCollectionSummary<Project, DashboardProjectRecord>(
        ProjectModel,
        {
          title: 1,
          slug: 1,
          status: 1,
          year: 1,
          activityTitle: "$title",
        },
        period,
        activityStart,
        now,
        true,
      ),
      this.getCollectionSummary<Client, DashboardClientRecord>(
        ClientModel,
        {
          name: 1,
          industry: 1,
          activityTitle: "$name",
          activitySubtitle: "$industry",
        },
        period,
        activityStart,
        now,
      ),
      this.getCollectionSummary<Blog, DashboardBlogRecord>(BlogModel, {
        title: 1,
        slug: 1,
        status: 1,
        activityTitle: "$title",
      }, period, activityStart, now, true),
      this.getCollectionSummary<Document, DashboardRecord>(
        DocumentModel,
        {
          title: 1,
          type: 1,
          visibility: 1,
          activityTitle: "$title",
          activitySubtitle: "$type",
        },
        period,
        activityStart,
        now,
      ),
      this.getCollectionSummary<About, DashboardRecord>(
        AboutModel,
        { activityTitle: { $literal: "About page" } },
        period,
        activityStart,
        now,
      ),
      this.getCollectionSummary<Founder, DashboardRecord>(
        FounderModel,
        { name: 1, activityTitle: "$name" },
        period,
        activityStart,
        now,
      ),
      this.getCollectionSummary<LandingPage, DashboardRecord>(
        LandingPageModel,
        { activityTitle: "$hero.title" },
        period,
        activityStart,
        now,
      ),
      this.getCollectionSummary<Contact, DashboardRecord>(
        ContactModel,
        { activityTitle: { $literal: "Company contact profile" } },
        period,
        activityStart,
        now,
      ),
      this.getCollectionSummary<JobCategory, DashboardRecord>(
        JobCategoryModel,
        { jobcategory: 1, activityTitle: "$jobcategory" },
        period,
        activityStart,
        now,
      ),
      this.getCareerDashboardData(period, activityStart, now),
      CareerApplicationNotificationModel.countDocuments({
        readAt: null,
        clearedAt: null,
      }).exec(),
    ]);

    const career = careerResult.data;
    const sitePageSummaries = [
      aboutPages,
      founderProfiles,
      landingPages,
      contactProfiles,
    ];
    const activitySources = {
      services: services.activity,
      projects: projects.activity,
      clients: clients.activity,
      blogs: blogs.activity,
      documents: documents.activity,
      careerPosts: careerResult.postActivity,
      applications: careerResult.applicationActivity,
      sitePages: sitePageSummaries
        .flatMap(({ activity }) => activity)
        .reduce<DashboardTrendCount[]>((combined, current) => {
        const existing = combined.find(({ _id }) => _id === current._id);
        if (existing) {
          existing.count += current.count;
        } else {
          combined.push({ ...current });
        }
        return combined;
      }, []),
    };

    const activity = [
      ...this.toActivityRecords(services.activityRecords, "Services", "/services"),
      ...this.toActivityRecords(projects.activityRecords, "Projects", "/projects"),
      ...this.toActivityRecords(clients.activityRecords, "Clients", "/clients"),
      ...this.toActivityRecords(blogs.activityRecords, "Blogs", "/blogs"),
      ...this.toActivityRecords(
        documents.activityRecords,
        "Documents",
        "/documents",
      ),
      ...this.toActivityRecords(
        aboutPages.activityRecords,
        "About",
        "/about",
      ),
      ...this.toActivityRecords(
        founderProfiles.activityRecords,
        "Founder",
        "/founder",
      ),
      ...this.toActivityRecords(
        landingPages.activityRecords,
        "Landing page",
        "/landing-page",
      ),
      ...this.toActivityRecords(
        contactProfiles.activityRecords,
        "Contact profile",
        "/contact",
      ),
      ...this.toActivityRecords(
        careerCategories.activityRecords,
        "Career categories",
        "/career-posts/career-category",
      ),
      ...this.toActivityRecords(
        career.recentCareerPosts,
        "Career posts",
        "/career-posts",
      ),
      ...this.toActivityRecords(
        career.recentApplications,
        "Applications",
        "/applicants",
      ),
    ]
      .sort((left, right) => right.timestamp.getTime() - left.timestamp.getTime())
      .slice(0, 12);

    return {
      counts: {
        services: services.count,
        projects: projects.count,
        clients: clients.count,
        blogs: blogs.count,
        documents: documents.count,
        aboutPages: aboutPages.count,
        founderProfiles: founderProfiles.count,
        landingPages: landingPages.count,
        contactProfiles: contactProfiles.count,
        careerPosts: career.overview.totalPosts,
        careerCategories: careerCategories.count,
        applications: career.overview.totalApplications,
        unreadNotifications,
      },
      statusCounts: {
        services: services.statusCounts,
        projects: projects.statusCounts,
        blogs: blogs.statusCounts,
      },
      recent: {
        services: services.recent,
        projects: projects.recent,
        clients: clients.recent,
        blogs: blogs.recent,
      },
      career,
      activity,
      activityTrends: mapDashboardActivityTrends(
        activitySources,
        period,
        now,
      ),
      period,
      periodComparisons: {
        services: {
          current: sumActivityCounts(services.activity),
          previous: services.previousCount,
        },
        projects: {
          current: sumActivityCounts(projects.activity),
          previous: projects.previousCount,
        },
        clients: {
          current: sumActivityCounts(clients.activity),
          previous: clients.previousCount,
        },
        blogs: {
          current: sumActivityCounts(blogs.activity),
          previous: blogs.previousCount,
        },
        documents: {
          current: sumActivityCounts(documents.activity),
          previous: documents.previousCount,
        },
        aboutPages: {
          current: sumActivityCounts(aboutPages.activity),
          previous: aboutPages.previousCount,
        },
        founderProfiles: {
          current: sumActivityCounts(founderProfiles.activity),
          previous: founderProfiles.previousCount,
        },
        landingPages: {
          current: sumActivityCounts(landingPages.activity),
          previous: landingPages.previousCount,
        },
        contactProfiles: {
          current: sumActivityCounts(contactProfiles.activity),
          previous: contactProfiles.previousCount,
        },
        careerPosts: {
          current: sumActivityCounts(careerResult.postActivity),
          previous: careerResult.previousPostCount,
        },
        careerCategories: {
          current: sumActivityCounts(careerCategories.activity),
          previous: careerCategories.previousCount,
        },
        applications: {
          current: sumActivityCounts(careerResult.applicationActivity),
          previous: careerResult.previousApplicationCount,
        },
      },
      lastUpdated: now,
    };
  }

  private toActivityRecords(
    records: DashboardRecord[],
    module: string,
    href: string,
  ): DashboardActivity[] {
    return records.map((record) => {
      const createdAt = record.createdAt;
      const updatedAt = record.updatedAt;
      const didUpdate =
        updatedAt instanceof Date && updatedAt.getTime() > createdAt.getTime();

      return {
        id: `${module}:${record.id}`,
        module,
        title: record.activityTitle ?? module,
        ...(record.activitySubtitle
          ? { description: record.activitySubtitle }
          : {}),
        href,
        timestamp: didUpdate ? updatedAt : createdAt,
        ...(record.status ? { status: record.status } : {}),
        action: didUpdate ? "Updated" : "Added",
      };
    });
  }

  private async getCareerDashboardData(
    period: DashboardPeriod,
    activityStart: Date,
    now: Date,
  ): Promise<CareerDashboardResult> {
    const trendStartDate = getTrendStartDate(now);
    const previousRange = getPreviousActivityRange(
      period,
      activityStart,
      now,
    );
    const applicationActivityField = "appliedAt";
    const applicationActivityBucket = getActivityBucketExpression(
      applicationActivityField,
      period,
    );
    const postActivityBucket = getActivityBucketExpression("createdAt", period);
    const applicationCountLookup = (): PipelineStage.FacetPipelineStage[] => [
      {
        $lookup: {
          from: JobApplyModel.collection.name,
          let: { careerPostId: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ["$jobId", "$$careerPostId"] },
              },
            },
            { $count: "total" },
          ],
          as: "applicationStats",
        },
      },
      {
        $addFields: {
          applicationCount: {
            $ifNull: [{ $arrayElemAt: ["$applicationStats.total", 0] }, 0],
          },
        },
      },
    ];

    const [postResults, applicationResults] = await Promise.all([
      CareerPostModel.aggregate<CareerPostAnalyticsResult>([
        { $sort: { updatedAt: -1, _id: -1 } },
        {
          $facet: {
            totalPosts: [{ $count: "total" }],
            statusCounts: [
              {
                $group: {
                  _id: "$status",
                  count: { $sum: 1 },
                  activeCount: {
                    $sum: { $cond: ["$isActive", 1, 0] },
                  },
                },
              },
            ],
            activity: [
              {
                $match: {
                  createdAt: { $gte: activityStart, $lte: now },
                },
              },
              {
                $group: {
                  _id: postActivityBucket,
                  count: { $sum: 1 },
                },
              },
              { $sort: { _id: 1 } },
            ],
            previousActivity: [
              {
                $match: {
                  createdAt: {
                    $gte: previousRange.start,
                    $lt: previousRange.end,
                  },
                },
              },
              { $count: "total" },
            ],
            recentCareerPosts: [
              { $limit: 5 },
              ...applicationCountLookup(),
              {
                $project: {
                  _id: 0,
                  id: { $toString: "$_id" },
                  jobTitle: 1,
                  activityTitle: "$jobTitle",
                  status: 1,
                  createdAt: 1,
                  postedAt: 1,
                  updatedAt: 1,
                  applicationCount: 1,
                },
              },
            ],
          },
        },
      ]).exec(),
      JobApplyModel.aggregate<CareerApplicationAnalyticsResult>([
        { $sort: { appliedAt: -1, _id: -1 } },
        {
          $facet: {
            summary: [
              {
                $group: {
                  _id: null,
                  totalApplications: { $sum: 1 },
                  newApplications: {
                    $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] },
                  },
                  reviewedApplications: {
                    $sum: { $cond: [{ $eq: ["$status", "reviewed"] }, 1, 0] },
                  },
                  shortlisted: {
                    $sum: {
                      $cond: [{ $eq: ["$status", "shortlisted"] }, 1, 0],
                    },
                  },
                  rejected: {
                    $sum: { $cond: [{ $eq: ["$status", "rejected"] }, 1, 0] },
                  },
                },
              },
              { $project: { _id: 0 } },
            ],
            recentApplications: [
              { $limit: 5 },
              {
                $lookup: {
                  from: CareerPostModel.collection.name,
                  localField: "jobId",
                  foreignField: "_id",
                  as: "careerPost",
                },
              },
              {
                $unwind: {
                  path: "$careerPost",
                  preserveNullAndEmptyArrays: true,
                },
              },
              {
                $project: {
                  _id: 0,
                  id: { $toString: "$_id" },
                  applicantName: "$fullName",
                  activityTitle: "$fullName",
                  email: 1,
                  jobTitle: {
                    $ifNull: ["$careerPost.jobTitle", "Unknown position"],
                  },
                  activitySubtitle: {
                    $ifNull: ["$careerPost.jobTitle", "Unknown position"],
                  },
                  status: 1,
                  appliedAt: 1,
                  createdAt: "$appliedAt",
                  updatedAt: 1,
                },
              },
            ],
            applicationsPerJob: [
              { $group: { _id: "$jobId", applicationCount: { $sum: 1 } } },
              {
                $lookup: {
                  from: CareerPostModel.collection.name,
                  localField: "_id",
                  foreignField: "_id",
                  as: "careerPost",
                },
              },
              {
                $unwind: {
                  path: "$careerPost",
                  preserveNullAndEmptyArrays: true,
                },
              },
              {
                $project: {
                  _id: 0,
                  jobId: { $toString: "$_id" },
                  jobTitle: {
                    $ifNull: ["$careerPost.jobTitle", "Unknown position"],
                  },
                  applicationCount: 1,
                },
              },
              { $sort: { applicationCount: -1, jobTitle: 1 } },
              { $limit: 5 },
            ],
            activity: [
              {
                $match: {
                  appliedAt: { $gte: activityStart, $lte: now },
                },
              },
              {
                $group: {
                  _id: applicationActivityBucket,
                  count: { $sum: 1 },
                },
              },
              { $sort: { _id: 1 } },
            ],
            previousActivity: [
              {
                $match: {
                  appliedAt: {
                    $gte: previousRange.start,
                    $lt: previousRange.end,
                  },
                },
              },
              { $count: "total" },
            ],
            monthlyTrends: [
              { $match: { appliedAt: { $gte: trendStartDate } } },
              {
                $group: {
                  _id: {
                    year: { $year: "$appliedAt" },
                    month: { $month: "$appliedAt" },
                  },
                  applications: { $sum: 1 },
                },
              },
              { $sort: { "_id.year": 1, "_id.month": 1 } },
              {
                $project: {
                  _id: 0,
                  year: "$_id.year",
                  month: "$_id.month",
                  applications: 1,
                },
              },
            ],
          },
        },
      ]).exec(),
    ]);

    return {
      data: mapCareerDashboardAnalytics(
        postResults[0],
        applicationResults[0],
        now,
      ),
      postActivity: postResults[0]?.activity ?? [],
      applicationActivity: applicationResults[0]?.activity ?? [],
      previousPostCount: postResults[0]?.previousActivity[0]?.total ?? 0,
      previousApplicationCount:
        applicationResults[0]?.previousActivity[0]?.total ?? 0,
    };
  }
}

export const dashboardDao = new DashboardDao();
