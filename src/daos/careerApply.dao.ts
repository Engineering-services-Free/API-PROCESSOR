import { Types, type PipelineStage } from "mongoose";
import {
  PaginatedResult,
  PaginationQuery,
} from "../common/pagination/pagination.types";
import { createPaginatedResult } from "../common/pagination/pagination.utils.js";
import {
  CareerApplicationNotificationModel,
  CareerPostModel,
  JobApplyModel,
} from "../persistance/model";
import { CareerApply, CareerApplyStatus } from "../persistance/typings";
import { ApplicationError } from "../common/errors/application.error.js";
import { toObjectId } from "../common/database/object-id.js";

export type CreateCareerApplyInput = Omit<
  CareerApply,
  "jobId" | "status" | "appliedAt" | "createdAt" | "updatedAt"
> & {
  jobId: string | Types.ObjectId;
  status?: CareerApplyStatus;
  appliedAt?: Date;
};

export type UpdateCareerApplyInput = Partial<
  Omit<CareerApply, "jobId" | "createdAt" | "updatedAt">
>;

export interface FindCareerAppliesFilter {
  jobId?: string;
  jobCategory?: string;
  status?: CareerApplyStatus;
  email?: string;
  search?: string;
  startDate?: Date;
  endDate?: Date;
}

export interface FindCareerAppliesOptions extends PaginationQuery {
  filter?: FindCareerAppliesFilter;
  sortBy?: "appliedAt" | "createdAt" | "updatedAt";
  sortOrder?: "asc" | "desc";
}

interface CareerApplyCategoryFacet {
  items: CareerApplyWithJobTitle[];
  total: { count: number }[];
}

export type CareerApplyWithJobTitle = CareerApply & {
  jobTitle?: string;
};

export const buildCareerApplyMongoFilter = (
  filter: FindCareerAppliesFilter,
): Record<string, unknown> => {
  const mongoFilter: Record<string, unknown> = {};
  if (filter.jobId) {
    mongoFilter.jobId = toObjectId(filter.jobId);
  }
  if (filter.status) {
    mongoFilter.status = filter.status;
  }
  if (filter.email) {
    mongoFilter.email = filter.email.trim().toLowerCase();
  }
  if (filter.search) {
    mongoFilter.$text = { $search: filter.search };
  }
  if (filter.startDate || filter.endDate) {
    mongoFilter.appliedAt = {
      ...(filter.startDate ? { $gte: filter.startDate } : {}),
      ...(filter.endDate ? { $lte: filter.endDate } : {}),
    };
  }
  return mongoFilter;
};

export const buildActiveCareerApplyDuplicateFilter = (
  jobId: string,
  email: string,
  phone: string,
  excludeId?: string,
): Record<string, unknown> => {
  const phoneDigits = phone.replace(/\D/g, "");
  const phonePattern = new RegExp(
    `^\\+?${phoneDigits.split("").join("[\\s().-]*")}$`,
  );
  const filter: Record<string, unknown> = {
    jobId: toObjectId(jobId),
    status: { $ne: "rejected" },
    $or: [
      { email: email.trim().toLowerCase() },
      { phone: { $regex: phonePattern } },
    ],
  };
  if (excludeId) {
    filter._id = { $ne: toObjectId(excludeId) };
  }
  return filter;
};

const duplicateCareerApplicationMessage =
  "You already have an active application for this position.";

export class CareerApplyDao {
  public async createCareerApply(
    data: CreateCareerApplyInput,
  ): Promise<CareerApply> {
    const session = await JobApplyModel.startSession();
    let created: CareerApply | undefined;

    try {
      await session.withTransaction(async () => {
        const jobId = toObjectId(data.jobId);
        const postLock = await CareerPostModel.findOneAndUpdate(
          {
            _id: jobId,
            status: "published",
            isActive: true,
            $or: [
              { applicationDeadline: { $exists: false } },
              { applicationDeadline: null },
              { applicationDeadline: { $gt: new Date() } },
            ],
          },
          { $inc: { applicationRevision: 1 } },
          { session, returnDocument: "after", timestamps: false },
        )
          .select("_id jobTitle")
          .exec();

        if (!postLock) {
          throw new ApplicationError(
            "Applications are not open for this career post",
            409,
            "CAREER_POST_NOT_OPEN",
          );
        }

        const duplicate = await JobApplyModel.findOne(
          buildActiveCareerApplyDuplicateFilter(
            jobId.toString(),
            data.email,
            data.phone,
          ),
        )
          .session(session)
          .lean<CareerApply>()
          .exec();
        if (duplicate) {
          throw new ApplicationError(
            duplicateCareerApplicationMessage,
            409,
            "DUPLICATE_RESOURCE",
          );
        }

        const [createdDocument] = await JobApplyModel.create(
          [
            {
              ...data,
              jobId,
              email: data.email.trim().toLowerCase(),
            },
          ],
          { session },
        );
        await CareerApplicationNotificationModel.create(
          [
            {
              applicationId: createdDocument._id,
              applicantName: createdDocument.fullName,
              jobTitle: postLock.jobTitle,
            },
          ],
          { session },
        );
        created = createdDocument.toObject();
      });

      if (!created) {
        throw new ApplicationError(
          "Failed to submit career application",
          500,
          "INTERNAL_SERVER_ERROR",
        );
      }

      return created;
    } finally {
      await session.endSession();
    }
  }

  public async findCareerApplies(
    options: FindCareerAppliesOptions,
  ): Promise<PaginatedResult<CareerApplyWithJobTitle>> {
    const {
      page,
      limit,
      filter = {},
      sortBy = "appliedAt",
      sortOrder = "desc",
    } = options;
    const mongoFilter = buildCareerApplyMongoFilter(filter);

    const skip = (page - 1) * limit;
    const direction: 1 | -1 = sortOrder === "asc" ? 1 : -1;
    const sort = { [sortBy]: direction, _id: direction };

    const pipeline: PipelineStage[] = [
      { $match: mongoFilter },
      {
        $lookup: {
          from: CareerPostModel.collection.name,
          localField: "jobId",
          foreignField: "_id",
          as: "careerPost",
        },
      },
      { $unwind: { path: "$careerPost", preserveNullAndEmptyArrays: true } },
    ];

    if (filter.jobCategory) {
      pipeline.push({
        $match: {
          "careerPost.jobCategory": toObjectId(filter.jobCategory),
        },
      });
    }

    pipeline.push({
      $facet: {
        items: [
          { $sort: sort },
          { $skip: skip },
          { $limit: limit },
          { $addFields: { jobTitle: "$careerPost.jobTitle" } },
          { $project: { careerPost: 0 } },
        ],
        total: [{ $count: "count" }],
      },
    });

    const [facet] = await JobApplyModel.aggregate<CareerApplyCategoryFacet>(
      pipeline,
    )
      .exec();
    const total = facet?.total[0]?.count ?? 0;
    return createPaginatedResult(facet?.items ?? [], total, page, limit);
  }

  public async findCareerApplyById(id: string): Promise<CareerApply | null> {
    return JobApplyModel.findById(id).lean<CareerApply>().exec();
  }

  public async findCareerApplyByJobAndContact(
    jobId: string,
    email: string,
    phone: string,
    excludeId?: string,
  ): Promise<CareerApply | null> {
    return JobApplyModel.findOne(
      buildActiveCareerApplyDuplicateFilter(jobId, email, phone, excludeId),
    )
      .lean<CareerApply>()
      .exec();
  }

  public async updateCareerApplyById(
    id: string,
    data: UpdateCareerApplyInput,
    expectedStatus?: CareerApplyStatus,
  ): Promise<CareerApply | null> {
    const filter: Record<string, unknown> = {
      _id: toObjectId(id),
    };
    if (expectedStatus) {
      filter.status = expectedStatus;
    }

    return JobApplyModel.findOneAndUpdate(filter, data, {
      returnDocument: "after",
      runValidators: true,
    })
      .lean<CareerApply>()
      .exec();
  }

  public async deleteCareerApplyById(id: string): Promise<CareerApply | null> {
    return JobApplyModel.findByIdAndDelete(id).lean<CareerApply>().exec();
  }

}

export const careerApplyDao = new CareerApplyDao();
