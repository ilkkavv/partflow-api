import "dotenv/config";
import { Pool, types } from "pg";

const pool = new Pool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 5432,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    types: {
        getTypeParser: (oid, format) => {
            if (oid === types.builtins.DATE && format !== "binary") {
                return (value: string) => value;
            }

            return types.getTypeParser(oid, format);
        },
    },
    ssl: {
        rejectUnauthorized: false,
    },
});

pool.on("error", (err) => {
    console.error("Unexpected database error:", err);
});

export default pool;
