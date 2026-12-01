import "reflect-metadata";
import { DataSource } from "typeorm";
import dotenv from "dotenv";

dotenv.config();

export const AppDataSource = new DataSource({
  type: "mysql",

  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 3306,
  username: process.env.DB_USER || process.env.DB_USERNAME || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || process.env.DB_DATABASE || "task_management",

  synchronize: false,
  logging: false,
  dateStrings: ["DATE"],

  entities: [__dirname + "/entities/**/*{.js,.ts}"],
  migrations: [__dirname + "/migrations/**/*{.js,.ts}"],
});
