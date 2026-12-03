import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

import { getJwtExpiresIn, getJwtSecret } from "../config/jwt";
import { AppDataSource } from "../data-source";
import { UserEntity } from "../entities/User";
import {
  getEmailValidationError,
  getPasswordValidationError,
  normalizeEmail,
} from "../validation/auth.validation";

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface LoginResult {
  token: string;
  user: PublicUser;
}

const userRepository = AppDataSource.getRepository(UserEntity);

function createHttpError(message: string, statusCode: number): Error & { statusCode: number } {
  const error = new Error(message) as Error & { statusCode: number };
  error.statusCode = statusCode;
  return error;
}

function isDuplicateEntryError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "ER_DUP_ENTRY"
  );
}

function toPublicUser(user: UserEntity): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export const registerUser = async (data: RegisterInput): Promise<PublicUser> => {
  const name = data.name.trim();
  const email = normalizeEmail(data.email);
  const password = data.password;

  // Validate again in the service so every caller gets the same guarantees,
  // not only the HTTP controller.
  if (name.length === 0) {
    throw createHttpError("name is required", 400);
  }

  if (name.length > 100) {
    throw createHttpError("name must be at most 100 characters", 400);
  }

  const emailError = getEmailValidationError(email);
  if (emailError) {
    throw createHttpError(emailError, 400);
  }

  const passwordError = getPasswordValidationError(password);
  if (passwordError) {
    throw createHttpError(passwordError, 400);
  }

  const existingUser = await userRepository.findOne({ where: { email } });
  if (existingUser) {
    throw createHttpError("Email is already registered", 409);
  }

  const saltRounds = 10;
  const hashedPassword = await bcrypt.hash(password, saltRounds);

  const newUser = userRepository.create({
    name,
    email,
    password: hashedPassword,
  });

  try {
    const savedUser = await userRepository.save(newUser);
    return toPublicUser(savedUser);
  } catch (error) {
    if (isDuplicateEntryError(error)) {
      throw createHttpError("Email is already registered", 409);
    }

    throw error;
  }
};

export const loginUser = async (data: LoginInput): Promise<LoginResult> => {
  const email = normalizeEmail(data.email);
  const password = data.password;

  const emailError = getEmailValidationError(email);
  if (emailError) {
    throw createHttpError(emailError, 400);
  }

  const passwordError = getPasswordValidationError(password);
  if (passwordError) {
    throw createHttpError(passwordError, 400);
  }

  const user = await userRepository
    .createQueryBuilder("account")
    .addSelect("account.password")
    .where("account.email = :email", { email })
    .getOne();

  if (!user || !user.password || !(await bcrypt.compare(password, user.password))) {
    throw createHttpError("Invalid email or password", 401);
  }

  const token = jwt.sign(
    {
      sub: user.id,
      email: user.email,
      name: user.name,
    },
    getJwtSecret(),
    { algorithm: "HS256", expiresIn: getJwtExpiresIn() }
  );

  return {
    token,
    user: toPublicUser(user),
  };
};
