import { Types } from "mongoose";
import {
  PaginatedResult,
  PaginationQuery,
} from "../common/pagination/pagination.types";
import { createPaginatedResult } from "../common/pagination/pagination.utils.js";
import {
  CareerPostModel,
  JobApplyModel,
  JobCategoryModel,
} from "../persistance/model";
import { ApplicationError } from "../common/errors/application.error.js";
import { toObjectId } from "../common/database/object-id.js";
import {
  CareerPost,
  CareerPostStatus,
  JobType,
} from "../persistance/typings";

export type CreateCareerPostInput = Omit<
  CareerPost,
  | "jobCategory"
  | "status"
  | "postedAt"
  | "isActive"
  | "applicationRevision"
  | "createdAt"
  | "updatedAt"
> & {
  jobCategory: string | Types.ObjectId;
  status?: CareerPostStatus;
  postedAt?: Date;
  isActive?: boolean;
};

export type UpdateCareerPostInput = Partial<
  Omit<
    CareerPost,
    "jobCategory" | "applicationRevision" | "createdAt" | "updatedAt"
  >
> & {
  jobCategory?: string | Types.ObjectId;
};

export interface FindCareerPostsFilter {
  jobCategory?: string[];
  jobType?: JobType[];
  status?: CareerPostStatus;
  isActive?: boolean;
  search?: string;
  location?: string;
  experience?: string;
  startDate?: Date;
  endDate?: Date;
  deadlineStartDate?: Date;
  deadlineEndDate?: Date;
  excludeExpired?: boolean;
}

export interface FindCareerPostsOptions extends PaginationQuery {
  filter?: FindCareerPostsFilter;
  sortBy?: "postedAt" | "createdAt" | "updatedAt" | "jobTitle";
  sortOrder?: "asc" | "desc";
}

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const buildCareerPostMongoFilter = (
  filter: FindCareerPostsFilter,
  asOf = new Date(),
): Record<string, unknown> => {
  const mongoFilter: Record<string, unknown> = {};

  if (filter.jobCategory) {
    mongoFilter.jobCategory = {
      $in: filter.jobCategory.map((id) => toObjectId(id)),
    };
  }
  if (filter.jobType) {
    mongoFilter.jobType = { $in: filter.jobType };
  }
  if (filter.status) {
    mongoFilter.status = filter.status;
  }
  if (filter.isActive !== undefined) {
    mongoFilter.isActive = filter.isActive;
  }
  if (filter.search) {
    mongoFilter.$text = { $search: filter.search };
  }
  if (filter.location) {
    mongoFilter.location = {
      $regex: escapeRegex(filter.location),
      $options: "i",
    };
  }
  if (filter.experience) {
    mongoFilter.experience = {
      $regex: escapeRegex(filter.experience),
      $options: "i",
    };
  }
  if (filter.startDate || filter.endDate) {
    mongoFilter.postedAt = {
      ...(filter.startDate ? { $gte: filter.startDate } : {}),
      ...(filter.endDate ? { $lte: filter.endDate } : {}),
    };
  }
  if (filter.deadlineStartDate || filter.deadlineEndDate) {
    mongoFilter.applicationDeadline = {
      ...(filter.deadlineStartDate
        ? { $gte: filter.deadlineStartDate }
        : {}),
      ...(filter.deadlineEndDate
        ? { $lte: filter.deadlineEndDate }
        : {}),
    };
  }
  if (filter.excludeExpired) {
    mongoFilter.$or = [
      { applicationDeadline: { $exists: false } },
      { applicationDeadline: null },
      { applicationDeadline: { $gt: asOf } },
    ];
  }

  return mongoFilter;
};

export class CareerPostDao {
  public async createCareerPost(
    data: CreateCareerPostInput,
  ): Promise<CareerPost> {
    const session = await CareerPostModel.startSession();
    let created: CareerPost | undefined;

    try {
      await session.withTransaction(async () => {
        const jobCategory = toObjectId(data.jobCategory);
        const categoryLock = await JobCategoryModel.updateOne(
          { _id: jobCategory },
          { $inc: { postRevision: 1 } },
          { session, timestamps: false },
        ).exec();

        if (categoryLock.matchedCount === 0) {
          throw new ApplicationError(
            "Career category not found",
            404,
            "NOT_FOUND",
          );
        }

        const [createdDocument] = await CareerPostModel.create(
          [{ ...data, jobCategory }],
          { session },
        );
        const createdRecord = createdDocument.toObject();
        delete createdRecord.applicationRevision;
        created = createdRecord;
      });

      if (!created) {
        throw new ApplicationError(
          "Failed to create career post",
          500,
          "INTERNAL_SERVER_ERROR",
        );
      }

      return created;
    } finally {
      await session.endSession();
    }
  }

  public async findCareerPosts(
    options: FindCareerPostsOptions,
  ): Promise<PaginatedResult<CareerPost>> {
    const {
      page,
      limit,
      filter = {},
      sortBy = "postedAt",
      sortOrder = "desc",
    } = options;
    const mongoFilter = buildCareerPostMongoFilter(filter);

    const sortDirection: 1 | -1 = sortOrder === "asc" ? 1 : -1;
    const sort = {
      [sortBy]: sortDirection,
      _id: sortDirection,
    };
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      CareerPostModel.find(mongoFilter)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean<CareerPost[]>()
        .exec(),
      CareerPostModel.countDocuments(mongoFilter).exec(),
    ]);

    return createPaginatedResult(items, total, page, limit);
  }

  public async findCareerPostById(id: string): Promise<CareerPost | null> {
    return CareerPostModel.findById(id).lean<CareerPost>().exec();
  }

  public async findPublicCareerPostById(
    id: string,
    asOf = new Date(),
  ): Promise<CareerPost | null> {
    return CareerPostModel.findOne({
      _id: toObjectId(id),
      status: "published",
      isActive: true,
      $or: [
        { applicationDeadline: { $exists: false } },
        { applicationDeadline: null },
        { applicationDeadline: { $gt: asOf } },
      ],
    })
      .lean<CareerPost>()
      .exec();
  }

  public async updateCareerPostById(
    id: string,
    data: UpdateCareerPostInput,
    expectedStatus?: CareerPostStatus,
  ): Promise<CareerPost | null> {
    const update =
      data.jobCategory === undefined
        ? data
        : { ...data, jobCategory: toObjectId(data.jobCategory) };

    const filter: Record<string, unknown> = {
      _id: toObjectId(id),
    };
    if (expectedStatus) {
      filter.status = expectedStatus;
    }

    if (data.jobCategory !== undefined) {
      const session = await CareerPostModel.startSession();
      let updated: CareerPost | null = null;
      try {
        await session.withTransaction(async () => {
          const current = await CareerPostModel.findOne(filter)
            .session(session)
            .lean<CareerPost>()
            .exec();
          if (!current) {
            return;
          }

          const oldCategoryId = current.jobCategory;
          const categoryValue = data.jobCategory;
          if (categoryValue === undefined) {
            throw new ApplicationError(
              "Career category is required",
              400,
              "VALIDATION_ERROR",
            );
          }
          const newCategoryId = toObjectId(categoryValue);
          if (!oldCategoryId.equals(newCategoryId)) {
            const oldCategoryLock = await JobCategoryModel.updateOne(
              { _id: oldCategoryId },
              { $inc: { postRevision: 1 } },
              { session, timestamps: false },
            ).exec();
            if (oldCategoryLock.matchedCount === 0) {
              throw new ApplicationError(
                "Current career category not found",
                409,
                "RELATIONSHIP_INTEGRITY_ERROR",
              );
            }

            const newCategoryLock = await JobCategoryModel.updateOne(
              { _id: newCategoryId },
              { $inc: { postRevision: 1 } },
              { session, timestamps: false },
            ).exec();
            if (newCategoryLock.matchedCount === 0) {
              throw new ApplicationError(
                "Career category not found",
                404,
                "NOT_FOUND",
              );
            }
          }

          updated = await CareerPostModel.findOneAndUpdate(
            filter,
            update,
            { session, returnDocument: "after", runValidators: true },
          )
            .lean<CareerPost>()
            .exec();
        });
        return updated;
      } finally {
        await session.endSession();
      }
    }

    return CareerPostModel.findOneAndUpdate(filter, update, {
      returnDocument: "after",
      runValidators: true,
    })
      .lean<CareerPost>()
      .exec();
  }

  public async deleteCareerPostIfUnused(
    id: string,
  ): Promise<{ post: CareerPost | null; hasApplications: boolean }> {
    const session = await CareerPostModel.startSession();
    let post: CareerPost | null = null;
    let hasApplications = false;

    try {
      await session.withTransaction(async () => {
        const postId = toObjectId(id);
        const lockedPost = await CareerPostModel.findOneAndUpdate(
          { _id: postId },
          { $inc: { applicationRevision: 1 } },
          { session, returnDocument: "after", timestamps: false },
        )
          .lean<CareerPost>()
          .exec();

        if (!lockedPost) {
          return;
        }

        const applicationCount = await JobApplyModel.countDocuments({
          jobId: postId,
        })
          .session(session)
          .exec();

        if (applicationCount > 0) {
          hasApplications = true;
          return;
        }

        post = await CareerPostModel.findByIdAndDelete(postId)
          .session(session)
          .lean<CareerPost>()
          .exec();
      });

      return { post, hasApplications };
    } finally {
      await session.endSession();
    }
  }
}

export const careerPostDao = new CareerPostDao();
