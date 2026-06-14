import express from "express";
import {
  publishApprovedLinkedInPost,
  runLinkedInAutoPosterWorkflow,
} from "../agents/linkedinAutoPoster/workflow.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/health", (req, res) => {
  res.json({
    status: "ok",
    service: "linkedin-auto-poster",
  });
});

router.post("/generate", authMiddleware, async (req, res) => {
  try {
    const result = await runLinkedInAutoPosterWorkflow({
      githubUsername: req.body.githubUsername || req.user.githubUsername,
      ...req.body,
      publishMode: req.body.publishMode || (req.user.postingMode === "auto-post" ? "auto" : "approval"),
      linkedinAccessToken: req.body.linkedinAccessToken || req.user.accessToken,
      linkedinAuthorUrn: req.body.linkedinAuthorUrn || `urn:li:person:${req.user.linkedinId}`,
    });

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

router.post("/publish", authMiddleware, async (req, res) => {
  try {
    const result = await publishApprovedLinkedInPost({
      ...req.body,
      linkedinAccessToken: req.body.linkedinAccessToken || req.user.accessToken,
      linkedinAuthorUrn: req.body.linkedinAuthorUrn || `urn:li:person:${req.user.linkedinId}`,
    });

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

export default router;
