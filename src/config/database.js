import "dotenv/config";
import pg from "pg";

const { Pool } = pg;

const config = process.env.DATABASE_URL
    ? {
        connectionString: process.env.DATABASE_URL
      }
    : {
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT || 5432),
        database: process.env.DB_NAME,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD
      };

const pool = new Pool({
    ...config,
    connectionTimeoutMillis: 10000
});

pool.on("error", (error) => {
    console.error("Erreur PostgreSQL :", error);
});

export default pool;