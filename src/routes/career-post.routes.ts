import { Router } from "express";
import { authenticate } from "../common/middleware/auth.middleware.js";
import { authorize } from "../common/middleware/authorization.middleware.js";
import { careerPostController } from "../controller/index.js";

const router = Router();
const adminOnly = [authenticate, authorize("admin")];

router.get("/", (req, res, next) =>
  careerPostController.getAdminCareerPosts(req, res, next),
);

router.post("/", ...adminOnly, (req, res, next) =>
  careerPostController.createCareerPost(req, res, next),
);

router.get("/:id", ...adminOnly, (req, res, next) =>
  careerPostController.getCareerPost(req, res, next),
);

router.patch("/:id", ...adminOnly, (req, res, next) =>
  careerPostController.updateCareerPost(req, res, next),
);

router.delete("/:id", ...adminOnly, (req, res, next) =>
  careerPostController.deleteCareerPost(req, res, next),
);

export default router;
