import assert from "node:assert/strict";
import { test } from "node:test";
import { Types } from "mongoose";
import {
  careerApplyQuerySchema,
  careerPostQuerySchema,
  careerPublicPostQuerySchema,
  createCareerApplySchema,
  createCareerPostSchema,
  updateCareerCategorySchema,
  updateCareerPostSchema,
} from "../common/validators/career.validator.js";
import { ApplicationError } from "../common/errors/application.error.js";
import { toObjectId } from "../common/database/object-id.js";
import { createPaginatedResult } from "../common/pagination/pagination.utils.js";
import {
  CareerPostModel,
  JobApplyModel,
} from "../persistance/model/index.js";
import {
  careerSchema,
  categorySchema,
  jobApply_Schema,
} from "../persistance/schema/index.js";
import {
  buildCareerApplyMongoFilter,
  type CareerApplyDao,
  CareerApplyDao as CareerApplyDaoImplementation,
} from "../daos/careerApply.dao.js";
import {
  buildCareerPostMongoFilter,
  CareerPostDao as CareerPostDaoImplementation,
  type CareerPostDao,
  type FindCareerPostsOptions,
} from "../daos/careerPost.dao.js";
import type {
  CareerApply,
  CareerPost,
  JobCategory,
} from "../persistance/typings/index.js";
import { CareerApplyService } from "./careerApply.service.js";
import { CareerCategoryService } from "./careerCategory.service.js";
import { CareerPostService } from "./careerPost.service.js";

const categoryId = "507f1f77bcf86cd799439011";
const postId = "507f191e810c19729de860ea";
const applicationId = "507f1f77bcf86cd799439012";

const post: CareerPost = {
  jobTitle: "Engineer",
  jobCategory: new Types.ObjectId(categoryId),
  shortDescription: "Join the team",
  jobType: "FullTime",
  status: "published",
  detailDescription: "Build and maintain software.",
  postedAt: new Date("2026-01-01T00:00:00.000Z"),
  isActive: true,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
};

const application: CareerApply = {
  jobId: new Types.ObjectId(postId),
  fullName: "Alex Doe",
  email: "alex@example.com",
  phone: "+1 555 123 4567",
  resume: "https://files.example.com/resume.pdf",
  status: "pending",
  appliedAt: new Date("2026-01-02T00:00:00.000Z"),
  createdAt: new Date("2026-01-02T00:00:00.000Z"),
  updatedAt: new Date("2026-01-02T00:00:00.000Z"),
};

const restoreProperty = (
  target: object,
  property: PropertyKey,
  descriptor: PropertyDescriptor | undefined,
): void => {
  if (descriptor) {
    Object.defineProperty(target, property, descriptor);
  } else {
    Reflect.deleteProperty(target, property);
  }
};

test("career schemas validate status, IDs, resume references, and partial updates", () => {
  assert.equal(
    createCareerPostSchema.parse({
      jobTitle: "Engineer",
      jobCategory: categoryId,
      shortDescription: "Join the team",
      jobType: "FullTime",
      detailDescription: "Build software",
    }).status,
    "draft",
  );
  assert.equal(
    createCareerPostSchema.safeParse({
      jobTitle: "Engineer",
      jobCategory: "not-an-object-id",
      shortDescription: "Join the team",
      jobType: "FullTime",
      detailDescription: "Build software",
    }).success,
    false,
  );
  assert.equal(updateCareerPostSchema.safeParse({}).success, false);
  assert.equal(updateCareerCategorySchema.safeParse({}).success, false);
  assert.throws(
    () => toObjectId("not-an-object-id"),
    (error: unknown) =>
      error instanceof ApplicationError && error.code === "INVALID_ID",
  );
  assert.equal(
    createCareerApplySchema.safeParse({
      jobId: postId,
      fullName: "Alex Doe",
      email: "alex@example.com",
      phone: "+1 555 123 4567",
      resume: "javascript:alert(1)",
    }).success,
    false,
  );
  assert.equal(
    createCareerApplySchema.parse({
      jobId: postId,
      fullName: "Alex Doe",
      email: " ALEX@EXAMPLE.COM ",
      phone: "+1 555 123 4567",
      resume: "career-applications/resume.pdf",
    }).email,
    "alex@example.com",
  );
});

test("career query schemas validate combined filters and inclusive date ranges", () => {
  const query = careerPublicPostQuerySchema.parse({
    jobCategory: [categoryId],
    jobType: ["FullTime", "Contract"],
    location: "Remote",
    startDate: "2026-01-01",
    endDate: "2026-01-31",
  });
  assert.deepEqual(query.jobCategory, [categoryId]);
  assert.deepEqual(query.jobType, ["FullTime", "Contract"]);
  assert.equal(query.endDate?.toISOString(), "2026-01-31T23:59:59.999Z");
  assert.equal(careerPublicPostQuerySchema.safeParse({ status: "draft" }).success, false);
  assert.equal(careerPostQuerySchema.safeParse({ isActive: "false" }).data?.isActive, false);
  assert.equal(careerPostQuerySchema.safeParse({ limit: "101" }).success, false);
  assert.equal(
    careerApplyQuerySchema.safeParse({
      startDate: "2026-02-01",
      endDate: "2026-01-01",
    }).success,
    false,
  );
});

test("career DAO filters combine status, categories, dates, expiry, and escaped location", () => {
  const asOf = new Date("2026-01-15T00:00:00.000Z");
  const filter = buildCareerPostMongoFilter(
    {
      status: "published",
      isActive: true,
      jobCategory: [categoryId],
      jobType: ["FullTime"],
      location: ".*",
      startDate: new Date("2026-01-01T00:00:00.000Z"),
      endDate: new Date("2026-01-31T23:59:59.999Z"),
      excludeExpired: true,
    },
    asOf,
  );
  assert.equal(filter.status, "published");
  assert.equal(filter.isActive, true);
  assert.deepEqual(filter.jobType, { $in: ["FullTime"] });
  assert.equal(
    (filter.jobCategory as { $in: Types.ObjectId[] }).$in[0].toString(),
    categoryId,
  );
  assert.deepEqual(filter.location, { $regex: "\\.\\*", $options: "i" });
  assert.deepEqual(filter.postedAt, {
    $gte: new Date("2026-01-01T00:00:00.000Z"),
    $lte: new Date("2026-01-31T23:59:59.999Z"),
  });
  assert.deepEqual((filter.$or as unknown[])[2], {
    applicationDeadline: { $gt: asOf },
  });

  const applyFilter = buildCareerApplyMongoFilter({
    jobId: postId,
    status: "reviewed",
    search: "alex@example.com",
    startDate: new Date("2026-01-01T00:00:00.000Z"),
  });
  assert.equal(
    (applyFilter.jobId as Types.ObjectId).toString(),
    postId,
  );
  assert.equal(applyFilter.status, "reviewed");
  assert.deepEqual(applyFilter.$text, { $search: "alex@example.com" });
  assert.deepEqual(applyFilter.appliedAt, {
    $gte: new Date("2026-01-01T00:00:00.000Z"),
  });
});

test("pagination metadata is deterministic at empty and final pages", () => {
  const finalPage = createPaginatedResult(["item"], 21, 3, 10);
  assert.equal(finalPage.pagination.totalPages, 3);
  assert.equal(finalPage.pagination.hasPreviousPage, true);
  assert.equal(finalPage.pagination.hasNextPage, false);

  const empty = createPaginatedResult([], 0, 1, 10);
  assert.equal(empty.pagination.totalPages, 0);
  assert.equal(empty.pagination.hasNextPage, false);
});

test("career schemas declare the database constraints used by services", () => {
  const categoryIndexes = categorySchema.indexes();
  const postIndexes = careerSchema.indexes();
  const applicationIndexes = jobApply_Schema.indexes();

  assert.equal(
    categoryIndexes.some(
      ([keys, options]) =>
        keys.jobcategory === 1 &&
        options?.unique === true &&
        options.collation?.strength === 2,
    ),
    true,
  );
  assert.equal(
    postIndexes.some(
      ([keys]) =>
        keys.jobCategory === 1 &&
        keys.status === 1 &&
        keys.isActive === 1 &&
        keys.postedAt === -1,
    ),
    true,
  );
  assert.equal(
    applicationIndexes.some(
      ([keys, options]) =>
        keys.jobId === 1 &&
        keys.email === 1 &&
        options?.unique === true,
    ),
    true,
  );
});

test("CareerPostDao applies combined filters, sort, skip, limit, and pagination", async () => {
  const originalFind = Object.getOwnPropertyDescriptor(CareerPostModel, "find");
  const originalCount = Object.getOwnPropertyDescriptor(
    CareerPostModel,
    "countDocuments",
  );
  const calls: Record<string, unknown> = {};
  const query = {
    sort(value: unknown) {
      calls.sort = value;
      return this;
    },
    skip(value: number) {
      calls.skip = value;
      return this;
    },
    limit(value: number) {
      calls.limit = value;
      return this;
    },
    lean() {
      return this;
    },
    exec: async () => [post],
  };

  Object.defineProperty(CareerPostModel, "find", {
    configurable: true,
    value: (filter: unknown) => {
      calls.filter = filter;
      return query;
    },
  });
  Object.defineProperty(CareerPostModel, "countDocuments", {
    configurable: true,
    value: (filter: unknown) => {
      calls.countFilter = filter;
      return { exec: async () => 21 };
    },
  });

  try {
    const result = await new CareerPostDaoImplementation().findCareerPosts({
      page: 3,
      limit: 10,
      sortBy: "updatedAt",
      sortOrder: "asc",
      filter: {
        status: "published",
        isActive: true,
        jobCategory: [categoryId],
        jobType: ["FullTime"],
      },
    });

    assert.deepEqual(calls.filter, {
      status: "published",
      isActive: true,
      jobCategory: { $in: [new Types.ObjectId(categoryId)] },
      jobType: { $in: ["FullTime"] },
    });
    assert.deepEqual(calls.countFilter, calls.filter);
    assert.deepEqual(calls.sort, { updatedAt: 1, _id: 1 });
    assert.equal(calls.skip, 20);
    assert.equal(calls.limit, 10);
    assert.equal(result.items.length, 1);
    assert.equal(result.pagination.total, 21);
    assert.equal(result.pagination.totalPages, 3);
    assert.equal(result.pagination.hasNextPage, false);
  } finally {
    restoreProperty(CareerPostModel, "find", originalFind);
    restoreProperty(CareerPostModel, "countDocuments", originalCount);
  }
});

test("CareerApplyDao aggregates career-category filters and paginates without N+1 reads", async () => {
  const originalAggregate = Object.getOwnPropertyDescriptor(
    JobApplyModel,
    "aggregate",
  );
  let pipeline: unknown[] = [];
  Object.defineProperty(JobApplyModel, "aggregate", {
    configurable: true,
    value: (stages: unknown[]) => {
      pipeline = stages;
      return {
        exec: async () => [
          { items: [application], total: [{ count: 1 }] },
        ],
      };
    },
  });

  try {
    const result =
      await new CareerApplyDaoImplementation().findCareerApplies({
        page: 2,
        limit: 5,
        sortBy: "createdAt",
        sortOrder: "asc",
        filter: {
          jobCategory: categoryId,
          jobId: postId,
          status: "reviewed",
          startDate: new Date("2026-01-01T00:00:00.000Z"),
        },
      });

    assert.equal(pipeline.length, 5);
    assert.deepEqual(pipeline[0], {
      $match: {
        jobId: new Types.ObjectId(postId),
        status: "reviewed",
        appliedAt: { $gte: new Date("2026-01-01T00:00:00.000Z") },
      },
    });
    assert.deepEqual(
      (pipeline[3] as { $match: Record<string, unknown> }).$match,
      { "careerPost.jobCategory": new Types.ObjectId(categoryId) },
    );
    assert.deepEqual(
      (pipeline[4] as { $facet: { items: unknown[] } }).$facet.items.slice(0, 3),
      [
        { $sort: { createdAt: 1, _id: 1 } },
        { $skip: 5 },
        { $limit: 5 },
      ],
    );
    assert.equal(result.pagination.page, 2);
    assert.equal(result.pagination.totalPages, 1);
    assert.equal(result.items.length, 1);
  } finally {
    restoreProperty(JobApplyModel, "aggregate", originalAggregate);
  }
});

test("public career listing is forced to published, active, non-expired jobs", async () => {
  let received: FindCareerPostsOptions | undefined;
  const dao: Pick<CareerPostDao, "createCareerPost" | "findCareerPosts" | "findCareerPostById" | "findPublicCareerPostById" | "updateCareerPostById" | "deleteCareerPostIfUnused"> = {
    createCareerPost: async () => post,
    findCareerPosts: async (options) => {
      received = options;
      return {
        items: [],
        pagination: {
          page: options.page,
          limit: options.limit,
          total: 0,
          totalPages: 0,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      };
    },
    findCareerPostById: async () => post,
    findPublicCareerPostById: async () => post,
    updateCareerPostById: async () => post,
    deleteCareerPostIfUnused: async () => ({
      post,
      hasApplications: false,
    }),
  };
  const service = new CareerPostService(dao);

  await service.getPublicCareerPosts({
    jobType: "FullTime",
    jobCategory: categoryId,
  });

  assert.deepEqual(received?.filter, {
    jobCategory: [categoryId],
    jobType: ["FullTime"],
    search: undefined,
    location: undefined,
    experience: undefined,
    startDate: undefined,
    endDate: undefined,
    deadlineStartDate: undefined,
    deadlineEndDate: undefined,
    status: "published",
    isActive: true,
    excludeExpired: true,
  });
});

test("career application duplicate and status transition rules are enforced", async () => {
  let createCalled = false;
  const duplicateDao: Pick<CareerApplyDao, "createCareerApply" | "findCareerApplies" | "findCareerApplyById" | "findCareerApplyByJobAndEmail" | "updateCareerApplyById" | "deleteCareerApplyById"> = {
    createCareerApply: async () => {
      createCalled = true;
      return application;
    },
    findCareerApplies: async () => ({
      items: [],
      pagination: {
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    }),
    findCareerApplyById: async () => application,
    findCareerApplyByJobAndEmail: async () => application,
    updateCareerApplyById: async () => application,
    deleteCareerApplyById: async () => application,
  };
  const service = new CareerApplyService(duplicateDao, {
    findCareerPostById: async () => post,
  });

  await assert.rejects(
    service.createCareerApply({
      jobId: postId,
      fullName: "Alex Doe",
      email: "alex@example.com",
      phone: "+1 555 123 4567",
      resume: "https://files.example.com/resume.pdf",
    }),
    (error: unknown) =>
      error instanceof ApplicationError &&
      error.code === "DUPLICATE_RESOURCE",
  );
  assert.equal(createCalled, false);
});

test("expired career posts reject applications", async () => {
  let createCalled = false;
  const dao: Pick<CareerApplyDao, "createCareerApply" | "findCareerApplies" | "findCareerApplyById" | "findCareerApplyByJobAndEmail" | "updateCareerApplyById" | "deleteCareerApplyById"> = {
    createCareerApply: async () => {
      createCalled = true;
      return application;
    },
    findCareerApplies: async () => ({
      items: [],
      pagination: {
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    }),
    findCareerApplyById: async () => application,
    findCareerApplyByJobAndEmail: async () => null,
    updateCareerApplyById: async () => application,
    deleteCareerApplyById: async () => application,
  };
  const service = new CareerApplyService(dao, {
    findCareerPostById: async () => ({
      ...post,
      applicationDeadline: new Date("2020-01-01T00:00:00.000Z"),
    }),
  });

  await assert.rejects(
    service.createCareerApply({
      jobId: postId,
      fullName: "Alex Doe",
      email: "alex@example.com",
      phone: "+1 555 123 4567",
      resume: "https://files.example.com/resume.pdf",
    }),
    (error: unknown) =>
      error instanceof ApplicationError &&
      error.code === "CAREER_POST_NOT_OPEN",
  );
  assert.equal(createCalled, false);
});

test("application status transitions reject skipping review", async () => {
  let updateCalled = false;
  const dao: Pick<CareerApplyDao, "createCareerApply" | "findCareerApplies" | "findCareerApplyById" | "findCareerApplyByJobAndEmail" | "updateCareerApplyById" | "deleteCareerApplyById"> = {
    createCareerApply: async () => application,
    findCareerApplies: async () => ({
      items: [],
      pagination: {
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    }),
    findCareerApplyById: async () => application,
    findCareerApplyByJobAndEmail: async () => null,
    updateCareerApplyById: async () => {
      updateCalled = true;
      return application;
    },
    deleteCareerApplyById: async () => application,
  };
  const service = new CareerApplyService(dao, {
    findCareerPostById: async () => post,
  });

  await assert.rejects(
    service.updateCareerApply(applicationId, { status: "shortlisted" }),
    (error: unknown) =>
      error instanceof ApplicationError &&
      error.code === "INVALID_STATE_TRANSITION",
  );
  assert.equal(updateCalled, false);
});

test("career post transition updates active state consistently", async () => {
  let updatePayload: unknown;
  const dao: Pick<CareerPostDao, "createCareerPost" | "findCareerPosts" | "findCareerPostById" | "findPublicCareerPostById" | "updateCareerPostById" | "deleteCareerPostIfUnused"> = {
    createCareerPost: async () => post,
    findCareerPosts: async () => ({
      items: [],
      pagination: {
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    }),
    findCareerPostById: async () => post,
    findPublicCareerPostById: async () => post,
    updateCareerPostById: async (_id, data) => {
      updatePayload = data;
      return {
        ...post,
        ...data,
        jobCategory: post.jobCategory,
        status: "closed",
        isActive: false,
      };
    },
    deleteCareerPostIfUnused: async () => ({
      post,
      hasApplications: false,
    }),
  };
  const service = new CareerPostService(dao);

  await service.updateCareerPost(postId, { status: "closed" });
  assert.equal(
    (updatePayload as { isActive: boolean }).isActive,
    false,
  );
});

test("career category deletion is blocked while posts reference it", async () => {
  const category: JobCategory = {
    jobcategory: "Engineering",
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  let deleteCalled = false;
  const service = new CareerCategoryService({
      createCareerCategory: async () => category,
      findCareerCategories: async () => ({
        items: [],
        pagination: {
          page: 1,
          limit: 10,
          total: 0,
          totalPages: 0,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      }),
      findCareerCategoryById: async () => category,
      findCareerCategoryByName: async () => category,
      updateCareerCategoryById: async () => category,
      deleteCareerCategoryIfUnused: async () => {
        deleteCalled = true;
        return { category: null, hasCareerPosts: true };
      },
    });

  await assert.rejects(
    service.deleteCareerCategory(categoryId),
    (error: unknown) =>
      error instanceof ApplicationError && error.code === "RESOURCE_IN_USE",
  );
  assert.equal(deleteCalled, true);
});
