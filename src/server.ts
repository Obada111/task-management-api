import "dotenv/config";
import app from "./app";
import { connectRedis } from "./config/redis";

const PORT = Number(process.env.PORT) || 3000;

// Redis connects in the background. The API starts even if Redis is down.
connectRedis();

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
