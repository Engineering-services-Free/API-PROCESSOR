import { Router } from "express";

import serviceRoute from "../routes/service.route";
import projectRoute from "../routes/project.route.js";
import clientRoute from "../routes/client.route.js";
import blogRoute from "../routes/blog.route.js";
import founderRoute from "../routes/founder.route.js";
import aboutRoute from "../routes/about.route.js";
import landingPageRoute from "../routes/landing-page.route.js";
import contactRoute from "../routes/contact.route.js";
import documentRoute from "../routes/document.route.js";
import authRoute from "../routes/auth.route.js";
import uploadRoute from "../routes/upload.route.js";
import adminRoute from "../routes/admin.route.js";
import websiteRoute from "../routes/website.route.js";
import landingPageDashboardRoute from "../routes/landing-page-dashboard.route.js";
import careerRoute from "./career.routes.js";

const router = Router();

const apiPath = "/api/v1";

// Authentication
router.use(`${apiPath}/auth`, authRoute);

// Admin dashboard
router.use(`${apiPath}/admin`, adminRoute);

// Public website data
router.use(`${apiPath}/website/dashboard`, landingPageDashboardRoute);
router.use(`${apiPath}/website`, websiteRoute);

// Uploads
router.use(`${apiPath}/uploads`, uploadRoute);

// Services
router.use(`${apiPath}/services`, serviceRoute);

// Projects
router.use(`${apiPath}/projects`, projectRoute);

// Clients
router.use(`${apiPath}/clients`, clientRoute);

// Blogs
router.use(`${apiPath}/blogs`, blogRoute);

// Founder
router.use(`${apiPath}/founder`, founderRoute);

// About
router.use(`${apiPath}/about`, aboutRoute);

// Landing Page
router.use(`${apiPath}/landing-page`, landingPageRoute);

// Contact
router.use(`${apiPath}/contact`, contactRoute);

// Documents
router.use(`${apiPath}/documents`, documentRoute);

// Careers
router.use(`${apiPath}/careers`, careerRoute);

export default router;
