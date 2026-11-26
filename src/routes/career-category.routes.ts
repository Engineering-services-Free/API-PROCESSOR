import { Router } from "express";
import { authenticate } from "../common/middleware/auth.middleware.js";
import { authorize } from "../common/middleware/authorization.middleware.js";
import { careerCategoryController } from "../controller/index.js";

const router = Router();
const adminOnly = [authenticate, authorize("admin")];

router.get("/", (req, res, next) =>
  careerCategoryController.getCareerCategories(req, res, next),
);

router.post("/", ...adminOnly, (req, res, next) =>
  careerCategoryController.createCareerCategory(req, res, next),
);

router.get("/:id", ...adminOnly, (req, res, next) =>
  careerCategoryController.getCareerCategory(req, res, next),
);

router.patch("/:id", ...adminOnly, (req, res, next) =>
  careerCategoryController.updateCareerCategory(req, res, next),
);

router.delete("/:id", ...adminOnly, (req, res, next) =>
  careerCategoryController.deleteCareerCategory(req, res, next),
);

export default router;
