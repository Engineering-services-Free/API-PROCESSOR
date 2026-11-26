import { type Model, model } from "mongoose";
import { CareerApply } from "../typings";
import { jobApply_Schema } from "../schema";

export const JobApplyModel: Model<CareerApply> = model<CareerApply>(
  "CareerApply",
  jobApply_Schema,
);
