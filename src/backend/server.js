import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import session from "express-session";
import MongoStore from "connect-mongo";
import mongoose from "mongoose";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";

import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import tokenRoutes from "./routes/tokenRoutes.js";

dotenv.config();

const app = express();
const isProduction = process.env.NODE_ENV === "production";

const requiredEnv = ["MONGO_URI", "SESSION_SECRET", "JWT_SECRET"];
const missingEnv = requiredEnv.filter((key) => !process.env[key]);

if (missingEnv.length > 0) {
  throw new Error(`Missing required environment variables: ${missingEnv.join(", ")}`);
}

if (isProduction) {
  // Render terminates HTTPS at its proxy.
  app.set("trust proxy", 1);
}

const allowedOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

// The deployed frontend and API share one origin, so CORS is only needed locally.
if (!isProduction) {
  app.use(cors({
    origin: allowedOrigins,
    credentials: true
  }));
}

app.use(express.json());

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const frontendDistPath = path.resolve(currentDir, "../../dist");
const frontendIndexPath = path.join(frontendDistPath, "index.html");

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  // Connect once and let Mongoose report any initial database/TLS errors.
  await connectDB();

  // Reuse the connected MongoClient for express-session storage.
  const mongoClient = mongoose.connection.getClient();
  const sessionStore = MongoStore.create({
    client: mongoClient,
    collectionName: "sessions"
  });

  // Session middleware must be registered before session-auth routes.
  app.use(session({
    name: "authlab.sid",
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: sessionStore,
    cookie: {
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax",
      maxAge: 24 * 60 * 60 * 1000
    }
  }));

  app.use("/api/auth", authRoutes);
  app.use("/api/token", tokenRoutes);

  app.get("/health", (req, res) => {
    res.status(200).json({ status: "ok", service: "authlab" });
  });

  // Serve the built Vite frontend and API from the same Render origin.
  if (existsSync(frontendIndexPath)) {
    app.use(express.static(frontendDistPath));

    app.use((req, res, next) => {
      if (req.method === "GET" && !req.path.startsWith("/api/") && req.path !== "/health") {
        return res.sendFile(frontendIndexPath);
      }

      return next();
    });
  } else {
    app.get("/", (req, res) => {
      res.send("AuthLab API is running. Build the frontend to serve the web app.");
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AuthLab server running on port ${PORT}`);
  });
};

startServer().catch((error) => {
  console.error("AuthLab startup failed:", error);
  process.exit(1);
});
