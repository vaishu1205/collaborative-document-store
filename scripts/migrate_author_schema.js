require("dotenv").config();
const { MongoClient } = require("mongodb");

const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017";
const DATABASE_NAME = process.env.DATABASE_NAME || "wikidb";
const BATCH_SIZE = 1000;

async function migrate() {
  const client = new MongoClient(MONGO_URI, {
    serverSelectionTimeoutMS: 30000,
    connectTimeoutMS: 30000,
  });

  try {
    await client.connect();
    console.log(`Connected to MongoDB: ${DATABASE_NAME}`);

    const db = client.db(DATABASE_NAME);
    const collection = db.collection("documents");

    const total = await collection.countDocuments({
      "metadata.author": { $type: "string" },
    });

    console.log(`Found ${total} documents with old author schema.`);

    if (total === 0) {
      console.log("Nothing to migrate.");
      return;
    }

    let processed = 0;
    let skip = 0;

    while (processed < total) {
      const batch = await collection
        .find({ "metadata.author": { $type: "string" } })
        .skip(skip)
        .limit(BATCH_SIZE)
        .toArray();

      if (batch.length === 0) break;

      const operations = batch.map((doc) => ({
        updateOne: {
          filter: { _id: doc._id },
          update: {
            $set: {
              "metadata.author": {
                id: null,
                name: doc.metadata.author,
                email: null,
              },
            },
          },
        },
      }));

      await collection.bulkWrite(operations, { ordered: false });

      processed += batch.length;
      console.log(`Migrated ${processed} / ${total} documents.`);
    }

    console.log("Migration complete.");
  } catch (err) {
    console.error("Migration failed:", err);
    process.exit(1);
  } finally {
    await client.close();
    console.log("Connection closed.");
  }
}

migrate();
