import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from "typeorm";

import type { TaskStatus, TaskPriority } from "../types/task.types";
import { UserEntity } from "./User";

@Entity("tasks")
export class TaskEntity {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "varchar", length: 255 })
  title!: string;

  @Column({ type: "text" })
  description!: string;

  @Column({ type: "varchar", length: 20 })
  status!: TaskStatus;

  @Column({ type: "varchar", length: 20 })
  priority!: TaskPriority;

  @Column({ type: "date", nullable: true })
  dueDate!: string | null;

  @Column({ type: "varchar", length: 36, nullable: true })
  userId!: string | null;

  @ManyToOne(() => UserEntity, (user) => user.tasks, {
    onDelete: "CASCADE",
    nullable: true,
  })
  @JoinColumn({ name: "userId" })
  user!: UserEntity | null;

  @CreateDateColumn({ type: "datetime" })
  createdAt!: Date;

  @UpdateDateColumn({ type: "datetime" })
  updatedAt!: Date;
}
