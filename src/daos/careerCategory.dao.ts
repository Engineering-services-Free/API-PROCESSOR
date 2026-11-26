import { toObjectId } from "../common/database/object-id.js";
import {
  PaginatedResult,
  PaginationQuery,
} from "../common/pagination/pagination.types";
import { createPaginatedResult } from "../common/pagination/pagination.utils.js";
import { CareerPostModel, JobCategoryModel } from "../persistance/model";
import { JobCategory } from "../persistance/typings";

export type CreateCareerCategoryInput = Pick<JobCategory, "jobcategory">;

export type UpdateCareerCategoryInput = Partial<
  Pick<JobCategory, "jobcategory">
>;

export interface FindCareerCategoriesOptions extends PaginationQuery {
  search?: string;
  sortBy?: "jobcategory" | "createdAt";
  sortOrder?: "asc" | "desc";
}

export class CareerCategoryDao {
  public async createCareerCategory(
    data: CreateCareerCategoryInput,
  ): Promise<JobCategory> {
    const category = await JobCategoryModel.create(data);
    const result = category.toObject();
    delete result.postRevision;
    return result;
  }

  public async findCareerCategories(
    options: FindCareerCategoriesOptions,
  ): Promise<PaginatedResult<JobCategory>> {
    const {
      page,
      limit,
      search,
      sortBy = "jobcategory",
      sortOrder = "asc",
    } = options;
    const skip = (page - 1) * limit;
    const filter = search ? { $text: { $search: search } } : {};
    const direction: 1 | -1 = sortOrder === "asc" ? 1 : -1;

    const itemsQuery = JobCategoryModel.find(filter).sort({
      [sortBy]: direction,
      _id: direction,
    });
    if (!search && sortBy === "jobcategory") {
      itemsQuery.collation({ locale: "en", strength: 2 });
    }

    const [items, total] = await Promise.all([
      itemsQuery.skip(skip).limit(limit).lean<JobCategory[]>().exec(),
      JobCategoryModel.countDocuments(filter).exec(),
    ]);

    return createPaginatedResult(items, total, page, limit);
  }

  public async findCareerCategoryById(id: string): Promise<JobCategory | null> {
    return JobCategoryModel.findById(id).lean<JobCategory>().exec();
  }

  public async findCareerCategoryByName(
    jobcategory: string,
  ): Promise<JobCategory | null> {
    return JobCategoryModel.findOne({ jobcategory })
      .collation({ locale: "en", strength: 2 })
      .lean<JobCategory>()
      .exec();
  }

  public async updateCareerCategoryById(
    id: string,
    data: UpdateCareerCategoryInput,
  ): Promise<JobCategory | null> {
    return JobCategoryModel.findByIdAndUpdate(id, data, {
      returnDocument: "after",
      runValidators: true,
    })
      .lean<JobCategory>()
      .exec();
  }

  public async deleteCareerCategoryIfUnused(
    id: string,
  ): Promise<{ category: JobCategory | null; hasCareerPosts: boolean }> {
    const session = await JobCategoryModel.startSession();
    let category: JobCategory | null = null;
    let hasCareerPosts = false;

    try {
      await session.withTransaction(async () => {
        const categoryId = toObjectId(id);
        const lock = await JobCategoryModel.updateOne(
          { _id: categoryId },
          { $inc: { postRevision: 1 } },
          { session, timestamps: false },
        ).exec();

        if (lock.matchedCount === 0) {
          return;
        }

        const postCount = await CareerPostModel.countDocuments({
          jobCategory: categoryId,
        })
          .session(session)
          .exec();

        if (postCount > 0) {
          hasCareerPosts = true;
          return;
        }

        category = await JobCategoryModel.findByIdAndDelete(categoryId)
          .session(session)
          .lean<JobCategory>()
          .exec();
      });

      return { category, hasCareerPosts };
    } finally {
      await session.endSession();
    }
  }
}

export const careerCategoryDao = new CareerCategoryDao();
