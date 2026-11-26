import { type Model, model } from "mongoose";
import { careerSchema, categorySchema } from "../schema";
import { CareerPost, JobCategory } from "../typings";

export const JobCategoryModel: Model<JobCategory> = model<JobCategory>(
  "JobCategory",
  categorySchema,
);

export const CareerPostModel: Model<CareerPost> = model<CareerPost>(
  "CareerPost",
  careerSchema,
);
