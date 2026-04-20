import { createClient } from "redis";

const redisUrl = process.env.REDIS_URL || "redis://redis:6379";

export const redisClient = createClient({
  url: redisUrl,
});

redisClient.on("error", (err) => {
  console.error("Redis Client Error:", err);
});

let isRedisConnected = false;

export const connectRedis = async () => {
  if (isRedisConnected) return redisClient;
  if (!redisClient.isOpen) {
    await redisClient.connect();
  }
  isRedisConnected = true;
  console.log("Redis cache connected:", redisUrl);
  return redisClient;
};

export default redisClient;