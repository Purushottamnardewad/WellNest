const express = require("express");
const verifyToken = require("../../middleware/verifyToken");
const requireRole = require("../../middleware/requireRole");
const {
  getRecords,
  uploadDocument,
  downloadDocument,
  deleteDocument,
} = require("./records.controller");

const router = express.Router();

router.use(verifyToken, requireRole(["patient", "doctor"]));

router.get("/", getRecords);
// The request body is the file itself; its name and owner are in the query
router.post(
  "/documents",
  express.raw({ type: ["application/pdf", "image/png", "image/jpeg"], limit: "5mb" }),
  uploadDocument
);
router.get("/documents/:id/file", downloadDocument);
router.delete("/documents/:id", deleteDocument);

module.exports = router;
