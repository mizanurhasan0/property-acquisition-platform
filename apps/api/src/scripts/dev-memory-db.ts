/**
 * Starts an in-memory MongoDB (dev/testing only) and prints a MONGODB_URI.
 * Usage: npm run dev:memory-db -w @huurbaken/api   (optionally PORT_DB=27099)
 * Data is lost when the process exits. Never use in production.
 */
import { MongoMemoryServer } from "mongodb-memory-server";

async function main(): Promise<void> {
  if (process.env.NODE_ENV === "production") throw new Error("Refusing to run in production");
  const port = Number(process.env.PORT_DB ?? 27099);
  const mongod = await MongoMemoryServer.create({
    instance: { port, ip: "127.0.0.1", dbName: "huurbaken" },
  });

  console.log(`MONGODB_URI=${mongod.getUri("huurbaken")}`);
  const stop = async (): Promise<void> => {
    await mongod.stop();
    process.exit(0);
  };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
