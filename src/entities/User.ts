import { randomUUID } from "node:crypto";
import { model, Schema } from "mongoose";

export interface UserRecord {
    id: string;
    name: string;
    email: string;
    password: string;
    createdAt: Date;
    updatedAt: Date;
}

const userSchema = new Schema<UserRecord>(
    {
        id: {
            type: String,
            required: true,
            unique: true,
            default: () => randomUUID()
        },
        name: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            maxlength: 255
        },
        password: {
            type: String,
            required: true,
            select: false
        }
    },
    {
        timestamps: true,
        id: false
    }
);

export const UserModel = model<UserRecord>("User", userSchema);
