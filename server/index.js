import express from "express";
import http from "http";
import cors from "cors";
import dotenv from "dotenv";
import connectDB from "./src/config/db.js";
import authRoutes from "./src/routes/auth.routes.js";
import messageRoutes from "./src/routes/message.route.js";
import userRoutes from "./src/routes/users.routes.js";
import setupSocket from "./src/socket.js";
import contactRoutes from "./src/routes/ContactRoutes.js";
import groupRoutes from "./src/routes/group.routes.js";
import path from "path";
import { connectRedis } from "./src/config/redis.js";

dotenv.config();

const startServer = async () => {
  try {
    await connectDB();
    await connectRedis();

    const app = express();
    app.set("etag", false);

    app.use((req, res, next) => {
      res.set("Cache-Control", "no-store");
      next();
    });
    const server = http.createServer(app);

    app.use(
      cors({
        origin: (origin, callback) => {
          callback(null, true);
        },
        methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization"],
        credentials: true,
      })
    );

    app.use(express.json());

    app.use("/api/auth", authRoutes);
    app.use("/api/messages", messageRoutes);
    app.use("/api/users", userRoutes);
    app.use("/api/contacts", contactRoutes);
    app.use("/api/groups", groupRoutes);
    app.use("/uploads", express.static(path.resolve("uploads")));

    app.get("/health", (req, res) => {
      res.json({
        status: "OK",
        message: "Server is running",
        instance: process.env.INSTANCE_NAME || "backend",
      });
    });

    const io = await setupSocket(server);
    app.set("io", io);

    const PORT = process.env.PORT || 3000;
    server.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on port ${PORT}`);
      console.log("INSTANCE_NAME =", process.env.INSTANCE_NAME || "backend");
      console.log("REDIS_URL =", process.env.REDIS_URL || "redis://redis:6379");
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
};

startServer();