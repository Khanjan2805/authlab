



import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import session from "express-session";
import MongoStore from "connect-mongo";

import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import tokenRoutes from "./routes/tokenRoutes.js";

dotenv.config();

const app = express();

// CORS Configuration
app.use(cors({
  origin: "http://localhost:5173",
  credentials: true
}));

// Parse JSON request bodies
app.use(express.json());

// SESSION AUTHENTICATION CONFIGURATION
app.use(session({
  name: "authlab.sid",
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,

  store: MongoStore.create({
    mongoUrl: process.env.MONGO_URI,
    collectionName: "sessions"
  }),

  cookie: {
    httpOnly: true,
    secure: false,
    sameSite: "lax",
    maxAge: 24 * 60 * 60 * 1000
  }
}));

// SESSION AUTHENTICATION ROUTES
app.use("/api/auth", authRoutes);

// JWT TOKEN AUTHENTICATION ROUTES
app.use("/api/token", tokenRoutes);

// Home Route
app.get("/", (req, res) => {
  res.send("AuthLab Backend is running!");
});

// Server Configuration
const PORT = process.env.PORT || 5000;

// Start Server
const startServer = async () => {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer();
