const { getDb } = require("../config/database");
const slugify = require("slugify");
const { createPatch } = require("diff");

const TAGS_POOL = [
  "mongodb",
  "guide",
  "api-design",
  "backend",
  "nodejs",
  "database",
  "javascript",
  "python",
  "docker",
  "microservices",
  "rest",
  "graphql",
  "security",
  "performance",
  "scalability",
  "devops",
  "cloud",
  "linux",
  "networking",
  "architecture",
];

const SAMPLE_TITLES = [
  "Introduction to MongoDB",
  "API Design Best Practices",
  "Docker Fundamentals",
  "Node.js Performance Tips",
  "Database Indexing Strategies",
  "REST vs GraphQL",
  "Microservices Architecture",
  "Security in Web Applications",
  "Cloud Computing Basics",
  "Linux Command Line Guide",
  "Networking Fundamentals",
  "Scalability Patterns",
  "JavaScript Async Patterns",
  "Python Data Structures",
  "DevOps Practices",
  "Backend Development Guide",
  "System Design Principles",
  "Cache Strategies",
  "Message Queue Patterns",
  "Authentication and Authorization",
  "Load Balancing Techniques",
  "CI/CD Pipelines",
  "Kubernetes Basics",
  "Serverless Architecture",
  "Event Driven Design",
  "Domain Driven Design",
  "SOLID Principles",
  "Clean Code Practices",
  "Testing Strategies",
  "Monitoring and Logging",
  "Data Modeling in NoSQL",
  "Graph Databases",
  "Time Series Databases",
  "Full Text Search",
  "Geospatial Queries",
  "Aggregation Pipelines",
  "Schema Design Patterns",
  "Replication and Sharding",
  "Backup and Recovery",
  "Database Migrations",
  "Connection Pooling",
  "Rate Limiting Patterns",
  "Circuit Breaker Pattern",
  "Saga Pattern",
  "CQRS Pattern",
  "Event Sourcing",
  "Hexagonal Architecture",
  "API Gateway Design",
  "Service Mesh",
  "Distributed Tracing",
  "Chaos Engineering",
  "Blue Green Deployment",
  "Canary Releases",
  "Feature Flags",
  "A/B Testing",
  "Observability Practices",
  "SRE Fundamentals",
  "Incident Management",
  "Postmortem Culture",
  "Technical Debt Management",
  "Code Review Best Practices",
  "Documentation Standards",
  "Open Source Contribution",
  "Git Workflows",
  "Semantic Versioning",
  "Dependency Management",
  "Package Security",
  "Container Security",
  "Network Policies",
  "Secret Management",
  "Infrastructure as Code",
  "Terraform Basics",
  "Ansible Automation",
  "Prometheus Monitoring",
  "Grafana Dashboards",
  "ELK Stack",
  "Redis Caching",
  "Elasticsearch Guide",
  "RabbitMQ Patterns",
  "Kafka Streaming",
  "gRPC Communication",
  "WebSocket Patterns",
  "HTTP2 and HTTP3",
  "TLS and SSL",
  "OAuth and OpenID Connect",
  "JWT Tokens",
  "CORS Configuration",
  "Content Delivery Networks",
  "Web Application Firewall",
  "DDoS Protection",
  "Data Encryption",
  "GDPR Compliance",
  "Data Retention Policies",
  "Audit Logging",
  "Multi Tenancy Patterns",
  "Internationalization",
  "Accessibility Standards",
  "Progressive Web Apps",
  "Mobile API Design",
  "Pagination Strategies",
  "File Upload Handling",
  "Image Processing",
  "PDF Generation",
  "Email Service Integration",
  "SMS Gateway",
  "Push Notifications",
  "Webhooks Design",
  "Idempotency Patterns",
  "Retry Mechanisms",
];

const SAMPLE_CONTENT = [
  "This document covers the fundamental concepts and advanced techniques for building robust backend systems.",
  "Understanding the core principles helps developers make better architectural decisions.",
  "Performance optimization requires careful analysis of bottlenecks and resource utilization.",
  "Security should be considered at every layer of the application stack.",
  "Scalability patterns allow systems to handle growing loads gracefully.",
  "Proper documentation ensures maintainability and knowledge transfer across teams.",
  "Testing at multiple levels provides confidence in system correctness and reliability.",
  "Monitoring and observability are essential for operating production systems effectively.",
  "Distributed systems introduce unique challenges around consistency and availability.",
  "Choosing the right data store depends on access patterns and consistency requirements.",
];

const AUTHORS = [
  { id: "user-001", name: "Alice Johnson", email: "alice@example.com" },
  { id: "user-002", name: "Bob Smith", email: "bob@example.com" },
  { id: "user-003", name: "Carol White", email: "carol@example.com" },
  { id: "user-004", name: "David Brown", email: "david@example.com" },
  { id: "user-005", name: "Eve Davis", email: "eve@example.com" },
];

const OLD_AUTHORS = [
  "Frank Miller",
  "Grace Lee",
  "Henry Wilson",
  "Iris Taylor",
  "Jack Anderson",
];

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomChoice(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomTags() {
  const count = randomInt(2, 5);
  const shuffled = [...TAGS_POOL].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
}

function generateContent(title) {
  const paragraphs = randomInt(3, 6);
  let content = `# ${title}\n\n`;
  for (let i = 0; i < paragraphs; i++) {
    content += randomChoice(SAMPLE_CONTENT) + " ";
    content += randomChoice(SAMPLE_CONTENT) + "\n\n";
  }
  return content.trim();
}

function countWords(text) {
  return text.split(/\s+/).filter(Boolean).length;
}

function generateRevisionHistory(version, authorId) {
  const revisions = [];
  const count = Math.min(version, randomInt(1, 20));
  for (let v = Math.max(1, version - count + 1); v <= version; v++) {
    revisions.push({
      version: v,
      updatedAt: new Date(Date.now() - randomInt(1, 365) * 24 * 60 * 60 * 1000),
      authorId: randomChoice(AUTHORS).id,
      contentDiff: `Updated content in version ${v}`,
    });
  }
  return revisions.slice(-20);
}

function generateSlug(title, index) {
  const base = slugify(title, { lower: true, strict: true });
  return `${base}-${index}`;
}

async function seed() {
  const db = await getDb();
  const collection = db.collection("documents");

  const count = await collection.countDocuments();
  if (count >= 1000) {
    console.log(`Collection already has ${count} documents. Skipping seed.`);
    return;
  }

  console.log("Seeding database...");

  await collection.createIndex({ slug: 1 }, { unique: true });
  await collection.createIndex({ title: "text", content: "text" });

  console.log("Indexes created.");

  const documents = [];
  const total = 1000;

  for (let i = 0; i < total; i++) {
    const titleBase = SAMPLE_TITLES[i % SAMPLE_TITLES.length];
    const title =
      `${titleBase} ${Math.floor(i / SAMPLE_TITLES.length) > 0 ? "Vol " + (Math.floor(i / SAMPLE_TITLES.length) + 1) : ""}`.trim();
    const slug = generateSlug(titleBase, i);
    const content = generateContent(title);
    const version = randomInt(1, 25);
    const tags = randomTags();
    const createdAt = new Date(
      Date.now() - randomInt(30, 730) * 24 * 60 * 60 * 1000,
    );
    const updatedAt = new Date(
      Date.now() - randomInt(1, 29) * 24 * 60 * 60 * 1000,
    );

    const useOldSchema = i % 10 === 0;

    let author;
    if (useOldSchema) {
      author = randomChoice(OLD_AUTHORS);
    } else {
      author = randomChoice(AUTHORS);
    }

    const doc = {
      slug,
      title,
      content,
      version,
      tags,
      metadata: {
        author,
        createdAt,
        updatedAt,
        wordCount: countWords(content),
      },
      revision_history: generateRevisionHistory(
        version,
        typeof author === "string" ? "legacy" : author.id,
      ),
    };

    documents.push(doc);
  }

  const batchSize = 200;
  for (let i = 0; i < documents.length; i += batchSize) {
    const batch = documents.slice(i, i + batchSize);
    await collection.insertMany(batch, { ordered: false });
    console.log(
      `Inserted ${Math.min(i + batchSize, documents.length)} / ${total}`,
    );
  }

  console.log("Seeding complete.");
}

module.exports = { seed };
