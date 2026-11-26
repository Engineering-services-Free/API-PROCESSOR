import { Types } from "mongoose";
import { ApplicationError } from "../errors/application.error.js";

export const toObjectId = (id: string | Types.ObjectId): Types.ObjectId => {
  if (id instanceof Types.ObjectId) {
    return id;
  }

  if (!Types.ObjectId.isValid(id)) {
    throw new ApplicationError("Invalid resource ID", 400, "INVALID_ID");
  }

  return new Types.ObjectId(id);
};
