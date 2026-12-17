import {
  MigrationInterface,
  QueryRunner,
} from 'typeorm';

export class CreateUsersAndAddUserIdToTasks1797000000000 implements MigrationInterface {
    name = 'CreateUsersAndAddUserIdToTasks1797000000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE \`users\` (
                \`id\` varchar(36) NOT NULL,
                \`name\` varchar(100) NOT NULL,
                \`email\` varchar(255) NOT NULL,
                \`password\` varchar(255) NOT NULL,
                \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                UNIQUE INDEX \`IDX_users_email\` (\`email\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE=InnoDB
        `);

        await queryRunner.query(`
            ALTER TABLE \`tasks\`
            ADD COLUMN \`userId\` varchar(36) NULL
        `);

        await queryRunner.query(`
            ALTER TABLE \`tasks\`
            ADD CONSTRAINT \`FK_tasks_userId\`
            FOREIGN KEY (\`userId\`) REFERENCES \`users\`(\`id\`)
            ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE \`tasks\`
            DROP FOREIGN KEY \`FK_tasks_userId\`
        `);

        await queryRunner.query(`
            ALTER TABLE \`tasks\`
            DROP COLUMN \`userId\`
        `);

        await queryRunner.query(`
            DROP TABLE \`users\`
        `);
    }
}