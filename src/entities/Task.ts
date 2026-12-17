import { randomUUID } from 'node:crypto';
import { model, Schema } from 'mongoose';

import { TASK_PRIORITIES, TASK_STATUSES } from '../types/task.types';

export interface TaskRecord {
  id: string;
  userId: string | null;
  title: string;
  description: string;
  status: (typeof TASK_STATUSES)[number];
  priority: (typeof TASK_PRIORITIES)[number];
  dueDate: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const taskSchema = new Schema<TaskRecord>(
  {
    userId: {
      type: String,
      default: null,
      index: true,
    },
    id: {
      type: String,
      required: true,
      unique: true,
      default: () => randomUUID(),
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      default: '',
      maxlength: 1000,
    },
    status: {
      type: String,
      enum: TASK_STATUSES,
      default: 'pending',
    },
    priority: {
      type: String,
      enum: TASK_PRIORITIES,
      default: 'medium',
    },
    dueDate: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    id: false,
  },
);

export const TaskModel = model<TaskRecord>('Task', taskSchema);
