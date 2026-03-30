const express = require("express");
const { getDb } = require("../config/database");

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const { q, tags } = req.query;

    if (!q) {
      return res.status(400).json({ error: "Query parameter q is required" });
    }

    const db = await getDb();
    const collection = db.collection("documents");

    const query = {
      $text: { $search: q },
    };

    if (tags) {
      const tagList = tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      if (tagList.length > 0) {
        query.tags = { $all: tagList };
      }
    }

    const results = await collection
      .find(query, {
        projection: {
          score: { $meta: "textScore" },
          slug: 1,
          title: 1,
          content: 1,
          tags: 1,
          version: 1,
          metadata: 1,
          revision_history: 1,
        },
      })
      .sort({ score: { $meta: "textScore" } })
      .toArray();

    return res.status(200).json(results);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

module.exports = router;
