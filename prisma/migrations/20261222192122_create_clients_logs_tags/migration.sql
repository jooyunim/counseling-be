-- CreateEnum
CREATE TYPE "client_type" AS ENUM ('CHILD', 'ADOLESCENT', 'ADULT');

-- CreateTable
CREATE TABLE "clients" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT,
    "type" "client_type" NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "clients_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "counseling_logs" (
    "id" SERIAL NOT NULL,
    "client_id" INTEGER NOT NULL,
    "session_number" INTEGER NOT NULL,
    "session_date" DATE NOT NULL,
    "content" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "counseling_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tags" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "tags_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "counseling_log_tags" (
    "log_id" INTEGER NOT NULL,
    "tag_id" INTEGER NOT NULL,

    CONSTRAINT "counseling_log_tags_pkey" PRIMARY KEY ("log_id","tag_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "clients_code_key" ON "clients"("code");

-- CreateIndex
CREATE UNIQUE INDEX "counseling_logs_client_id_session_number_key" ON "counseling_logs"("client_id", "session_number");

-- CreateIndex
CREATE UNIQUE INDEX "tags_name_key" ON "tags"("name");

-- AddForeignKey
ALTER TABLE "counseling_logs" ADD CONSTRAINT "counseling_logs_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "clients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "counseling_log_tags" ADD CONSTRAINT "counseling_log_tags_log_id_fkey" FOREIGN KEY ("log_id") REFERENCES "counseling_logs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "counseling_log_tags" ADD CONSTRAINT "counseling_log_tags_tag_id_fkey" FOREIGN KEY ("tag_id") REFERENCES "tags"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- 기본 태그. 태그는 이 목록에서만 고른다
INSERT INTO "tags" ("name") VALUES
  ('불안'),
  ('우울'),
  ('트라우마·PTSD'),
  ('대인관계'),
  ('가족'),
  ('진로·직장'),
  ('기타');
