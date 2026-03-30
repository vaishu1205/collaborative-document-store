const express = require("express");
const { getDb } = require("../config/database");

const router = express.Router();

router.get("/most-edited", async (req, res) => {
  try {
    const db = await getDb();
    const collection = db.collection("documents");

    const results = await collection
      .aggregate([
        {
          $project: {
            slug: 1,
            title: 1,
            version: 1,
            editCount: { $size: "$revision_history" },
          },
        },
        {
          $sort: { editCount: -1 },
        },
        {
          $limit: 10,
        },
      ])
      .toArray();

    return res.status(200).json(results);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/tag-cooccurrence", async (req, res) => {
  try {
    const db = await getDb();
    const collection = db.collection("documents");

    const results = await collection
      .aggregate([
        {
          $match: {
            tags: { $exists: true, $not: { $size: 0 } },
          },
        },
        {
          $project: {
            tags: 1,
          },
        },
        {
          $unwind: "$tags",
        },
        {
          $group: {
            _id: "$_id",
            tags: { $push: "$tags" },
          },
        },
        {
          $unwind: {
            path: "$tags",
            includeArrayIndex: "idx1",
          },
        },
        {
          $lookup: {
            from: "documents",
            localField: "_id",
            foreignField: "_id",
            as: "self",
          },
        },
        {
          $project: {
            tag1: "$tags",
            tags: { $arrayElemAt: ["$self.tags", 0] },
          },
        },
        {
          $unwind: "$tags",
        },
        {
          $match: {
            $expr: { $lt: ["$tag1", "$tags"] },
          },
        },
        {
          $group: {
            _id: { tag1: "$tag1", tag2: "$tags" },
            count: { $sum: 1 },
          },
        },
        {
          $sort: { count: -1 },
        },
        {
          $limit: 50,
        },
        {
          $project: {
            _id: 0,
            tags: ["$_id.tag1", "$_id.tag2"],
            count: 1,
          },
        },
      ])
      .toArray();

    return res.status(200).json(results);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

module.exports = router;
