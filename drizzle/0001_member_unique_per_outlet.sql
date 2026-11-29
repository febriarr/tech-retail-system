-- Better Auth membuat tabel `member` tanpa unique (outlet, user); kita menjaganya di database.
CREATE UNIQUE INDEX "member_organization_user_unique" ON "member" ("organization_id", "user_id");
