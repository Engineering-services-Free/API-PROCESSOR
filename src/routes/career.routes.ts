import { Router } from "express";
import careerPostRoutes from "./career-post.routes.js";
import careerCategoryRoutes from "./career-category.routes.js";
import careerApplyRoutes from "./career-apply.routes.js";
import notificationRoutes from "./notification.routes.js";
import {
  careerPostController,
  careerCategoryController,
  careerApplyController,
} from "../controller/index.js";

const router = Router();

router.get("/", (req, res, next) =>
  careerPostController.getPublicCareerPosts(req, res, next),
);

router.get("/categories", (req, res, next) =>
  careerCategoryController.getCareerCategories(req, res, next),
);

router.post("/applications", (req, res, next) =>
  careerApplyController.createCareerApply(req, res, next),
);

router.post("/applications/check", (req, res, next) =>
  careerApplyController.checkCareerApply(req, res, next),
);

router.get("/:id", (req, res, next) =>
  careerPostController.getPublicCareerPost(req, res, next),
);

router.use("/admin/posts", careerPostRoutes);
router.use("/admin/categories", careerCategoryRoutes);
router.use("/admin/applications", careerApplyRoutes);
router.use("/admin/notifications", notificationRoutes);

export default router;
