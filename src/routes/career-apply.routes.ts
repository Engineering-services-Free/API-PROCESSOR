import { Router } from "express";
import { authenticate } from "../common/middleware/auth.middleware.js";
import { authorize } from "../common/middleware/authorization.middleware.js";
import { careerApplyController } from "../controller/index.js";

const router = Router();
const adminOnly = [authenticate, authorize("admin")];

router.post("/", (req, res, next) =>
  careerApplyController.createCareerApply(req, res, next),
);

router.get("/", ...adminOnly, (req, res, next) =>
  careerApplyController.getCareerApplies(req, res, next),
);

router.get("/:id", ...adminOnly, (req, res, next) =>
  careerApplyController.getCareerApply(req, res, next),
);

router.patch("/:id", ...adminOnly, (req, res, next) =>
  careerApplyController.updateCareerApply(req, res, next),
);

router.delete("/:id", ...adminOnly, (req, res, next) =>
  careerApplyController.deleteCareerApply(req, res, next),
);

export default router;
