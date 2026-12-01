import { MigrationInterface, QueryRunner } from "typeorm";

export class ChangeDueDateToDate1796129504228 implements MigrationInterface {
    name = 'ChangeDueDateToDate1796129504228'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`tasks\` MODIFY COLUMN \`dueDate\` date NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`tasks\` MODIFY COLUMN \`dueDate\` datetime NULL`);
    }
}
