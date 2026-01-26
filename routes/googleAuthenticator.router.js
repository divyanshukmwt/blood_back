// Google auth route removed — kept as stub to avoid require errors
const express = require("express");
const router = express.Router();
router.post("/verify", (req, res) => res.status(404).json({ error: "Google auth removed" }));
module.exports = router;
