const express = require("express");
const { getDb } = require("../config/database");
const slugify = require("slugify");
const { createPatch } = require("diff");

const router = express.Router();

function transformAuthor(doc) {
  if (!doc) return doc;
  if (typeof doc.metadata.author === "string") {
    doc.metadata.author = {
      id: null,
      name: doc.metadata.author,
      email: null,
    };
  }
  return doc;
}

function generateSlug(title) {
  return (
    slugify(title, { lower: true, strict: true }) +
    "-" +
    Date.now().toString(36)
  );
}

function countWords(text) {
  return text.split(/\s+/).filter(Boolean).length;
}

router.post("/", async (req, res) => {
  try {
    const { title, content, tags, authorName, authorEmail } = req.body;

    if (!title || !content) {
      return res.status(400).json({ error: "title and content are required" });
    }

    const db = await getDb();
    const collection = db.collection("documents");

    const slug = generateSlug(title);
    const now = new Date();

    const doc = {
      slug,
      title,
      content,
      version: 1,
      tags: tags || [],
      metadata: {
        author: {
          id: null,
          name: authorName || "Anonymous",
          email: authorEmail || null,
        },
        createdAt: now,
        updatedAt: now,
        wordCount: countWords(content),
      },
      revision_history: [
        {
          version: 1,
          updatedAt: now,
          authorId: null,
          contentDiff: "Initial version",
        },
      ],
    };

    await collection.insertOne(doc);

    return res.status(201).json(doc);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:slug", async (req, res) => {
  try {
    const db = await getDb();
    const collection = db.collection("documents");

    const doc = await collection.findOne({ slug: req.params.slug });

    if (!doc) {
      return res.status(404).json({ error: "Document not found" });
    }

    const transformed = transformAuthor(doc);

    return res.status(200).json(transformed);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/:slug", async (req, res) => {
  try {
    const { title, content, version } = req.body;

    if (!title || !content || version === undefined) {
      return res
        .status(400)
        .json({ error: "title, content and version are required" });
    }

    const db = await getDb();
    const collection = db.collection("documents");

    const now = new Date();
    const newVersion = version + 1;

    const oldDoc = await collection.findOne({ slug: req.params.slug });
    const contentDiff = oldDoc
      ? createPatch(req.params.slug, oldDoc.content || "", content)
      : "Initial content";

    const updated = await collection.findOneAndUpdate(
      { slug: req.params.slug, version: version },
      {
        $set: {
          title,
          content,
          "metadata.updatedAt": now,
          "metadata.wordCount": countWords(content),
        },
        $inc: { version: 1 },
        $push: {
          revision_history: {
            $each: [
              {
                version: newVersion,
                updatedAt: now,
                authorId: null,
                contentDiff,
              },
            ],
            $slice: -20,
          },
        },
      },
      { returnDocument: "after" },
    );

    if (!updated) {
      const latest = await collection.findOne({ slug: req.params.slug });
      if (!latest) {
        return res.status(404).json({ error: "Document not found" });
      }
      return res.status(409).json(transformAuthor(latest));
    }

    return res.status(200).json(transformAuthor(updated));
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/:slug", async (req, res) => {
  try {
    const db = await getDb();
    const collection = db.collection("documents");

    const result = await collection.deleteOne({ slug: req.params.slug });

    if (result.deletedCount === 0) {
      return res.status(404).json({ error: "Document not found" });
    }

    return res.status(200).json({ message: "Document deleted successfully" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

module.exports = router;
