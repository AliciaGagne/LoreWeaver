
import "dotenv/config";
import pg from "pg";

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: 10000
});

pool.on("error", (error) => {
  console.error("Erreur PostgreSQL :", error);
});

export default pool;
