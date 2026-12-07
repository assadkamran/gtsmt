import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/** Add optional labels and section headings for safe HTML-table specification imports. */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "products_specs" ADD COLUMN IF NOT EXISTS "label" varchar;
    ALTER TABLE "products_specs" ADD COLUMN IF NOT EXISTS "section" varchar;
    ALTER TABLE "_products_v_version_specs" ADD COLUMN IF NOT EXISTS "label" varchar;
    ALTER TABLE "_products_v_version_specs" ADD COLUMN IF NOT EXISTS "section" varchar;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "products_specs" DROP COLUMN IF EXISTS "section";
    ALTER TABLE "products_specs" DROP COLUMN IF EXISTS "label";
    ALTER TABLE "_products_v_version_specs" DROP COLUMN IF EXISTS "section";
    ALTER TABLE "_products_v_version_specs" DROP COLUMN IF EXISTS "label";
  `)
}
