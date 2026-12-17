import "dotenv/config";
import app from "./app";
import { assertJwtConfiguration } from "./config/jwt";
import { connectToDatabase } from "./data-source";

const PORT = Number(process.env.PORT) || 3000;

async function bootstrap() {
  try {
    assertJwtConfiguration();
    await connectToDatabase();
    console.log("MongoDB connected");
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  } catch (error) {
    console.error(
      "Application startup failed:",
      error instanceof Error ? `${error.name}: ${error.message}` : error
    );
    process.exit(1);
  }
}

bootstrap();
