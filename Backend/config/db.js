import { MongoClient } from "mongodb";
const uri = process.env.MONGO_URI;
const dbName = process.env.DB_NAME || "Sharpener_Practice";
console.log("MONGO_URI value:", process.env.MONGO_URI);
let cachedClient = null;
let cachedDb = null;
let connectionPromise = null;
export async function getDb() {
  if(cachedDb) 
  {
    return cachedDb;
  }
  if(!connectionPromise) 
  {
    const client = new MongoClient(uri, {
      maxPoolSize: 20,
      minPoolSize: 2,
    });
    connectionPromise = client
      .connect()
      .then((connectedClient) => {
        cachedClient = connectedClient;
        cachedDb = connectedClient.db(dbName);
        return cachedDb;
      })
      .catch((err) => {
        connectionPromise = null;
        throw err;
      });
  }
  return connectionPromise;
}
export async function closeDb() {
  if (cachedClient) {
    await cachedClient.close();
    cachedClient = null;
    cachedDb = null;
    connectionPromise = null;
  }
}
