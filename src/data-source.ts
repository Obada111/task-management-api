import mongoose from 'mongoose';

export async function connectToDatabase(): Promise<void> {
  const uri =
    process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/task_management';

  await mongoose.connect(uri);
}
