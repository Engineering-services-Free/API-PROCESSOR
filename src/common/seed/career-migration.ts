import "dotenv/config";
import mongoose from "mongoose";
import {
  CareerPostModel,
  JobCategoryModel,
} from "../../persistance/model/career.model.js";
import { JobApplyModel } from "../../persistance/model/jobApply.model.js";

const mongoUri = process.env.MONGODB_URI;

if (!mongoUri) {
  throw new Error("MONGODB_URI is not defined");
}

const migrateCareerData = async (): Promise<void> => {
  await mongoose.connect(mongoUri, { autoIndex: false });

  try {
    const categoryCollection = JobCategoryModel.collection;
    const applicationCollection = JobApplyModel.collection;
    const invalidCategories =
      (await categoryCollection.countDocuments({})) -
      (await categoryCollection.countDocuments({
        jobcategory: { $type: "string" },
      }));
    if (invalidCategories > 0) {
      throw new Error(
        "Career categories with missing or non-string names exist; resolve them before migration",
      );
    }

    const [duplicateCategory] = await JobCategoryModel.aggregate([
      {
        $group: {
          _id: { $trim: { input: "$jobcategory" } },
          count: { $sum: 1 },
        },
      },
      { $match: { count: { $gt: 1 } } },
      { $limit: 1 },
    ])
      .collation({ locale: "en", strength: 2 })
      .exec();
    if (duplicateCategory) {
      throw new Error(
        "Case-insensitive duplicate career categories exist; resolve them before index deployment",
      );
    }

    const invalidApplications =
      (await applicationCollection.countDocuments({})) -
      (await applicationCollection.countDocuments({
        jobId: { $type: "objectId" },
        email: { $type: "string", $regex: /\S/ },
      }));
    if (invalidApplications > 0) {
      throw new Error(
        "Career applications with an invalid job ID or email exist; resolve them before migration",
      );
    }

    const [duplicateApplication] = await JobApplyModel.aggregate([
      {
        $group: {
          _id: {
            jobId: "$jobId",
            email: { $toLower: { $trim: { input: "$email" } } },
          },
          count: { $sum: 1 },
        },
      },
      { $match: { count: { $gt: 1 } } },
      { $limit: 1 },
    ]).exec();
    if (duplicateApplication) {
      throw new Error(
        "Duplicate applications exist for a job and email; resolve them before index deployment",
      );
    }

    await CareerPostModel.collection.updateMany({}, [
      {
        $set: {
          status: {
            $ifNull: [
              "$status",
              {
                $cond: [
                  { $eq: ["$postType", "published"] },
                  "published",
                  {
                    $cond: [
                      { $eq: ["$postType", "archived"] },
                      "closed",
                      "draft",
                    ],
                  },
                ],
              },
            ],
          },
          applicationRevision: { $ifNull: ["$applicationRevision", 0] },
        },
      },
      {
        $set: {
          isActive: {
            $and: [
              { $eq: ["$status", "published"] },
              { $ifNull: ["$isActive", true] },
            ],
          },
        },
      },
      { $unset: "postType" },
    ]);

    await JobApplyModel.collection.updateMany(
      { status: { $exists: false } },
      { $set: { status: "pending" } },
    );
    await JobApplyModel.collection.updateMany(
      { email: { $type: "string" } },
      [{ $set: { email: { $toLower: { $trim: { input: "$email" } } } } }],
    );
    await JobCategoryModel.collection.updateMany(
      { jobcategory: { $type: "string" } },
      [{ $set: { jobcategory: { $trim: { input: "$jobcategory" } } } }],
    );
    await JobCategoryModel.collection.updateMany(
      { postRevision: { $exists: false } },
      { $set: { postRevision: 0 } },
    );

    const categoryIndexes = await JobCategoryModel.collection.indexes();
    for (const index of categoryIndexes) {
      const isCategoryNameIndex =
        index.name !== "_id_" &&
        index.key.jobcategory === 1 &&
        Object.keys(index.key).length === 1;
      const hasCaseInsensitiveCollation =
        index.collation?.locale === "en" && index.collation.strength === 2;

      if (isCategoryNameIndex && !hasCaseInsensitiveCollation && index.name) {
        await JobCategoryModel.collection.dropIndex(index.name);
      }
    }

    await Promise.all([
      CareerPostModel.createIndexes(),
      JobCategoryModel.createIndexes(),
      JobApplyModel.createIndexes(),
    ]);

    const applicationIndexes = await JobApplyModel.collection.indexes();
    for (const index of applicationIndexes) {
      if (
        index.name === "jobId_1" &&
        index.key.jobId === 1 &&
        Object.keys(index.key).length === 1
      ) {
        await JobApplyModel.collection.dropIndex(index.name);
      }
    }

    console.log("Career data migration and index creation completed");
  } finally {
    await mongoose.disconnect();
  }
};

migrateCareerData().catch((error: unknown) => {
  console.error("Career data migration failed:", error);
  process.exitCode = 1;
});
