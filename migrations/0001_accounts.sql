-- The optional account (docs/agents/ACCOUNTS.md): Better Auth's tables as its
-- CLI generates them for this configuration (src/auth.ts, Better Auth 1.7),
-- and the request limits (src/rate-limit.ts). Migrations only go forward.

create table "user" ("id" text not null primary key, "name" text not null, "email" text not null unique, "emailVerified" integer not null, "image" text, "createdAt" date not null, "updatedAt" date not null);

-- ipAddress and userAgent stay empty: src/auth.ts clears them.
create table "session" ("id" text not null primary key, "expiresAt" date not null, "token" text not null unique, "createdAt" date not null, "updatedAt" date not null, "ipAddress" text, "userAgent" text, "userId" text not null references "user" ("id") on delete cascade);

-- Unused while sign-in is by email code only; kept for a sign-in provider.
create table "account" ("id" text not null primary key, "accountId" text not null, "providerId" text not null, "userId" text not null references "user" ("id") on delete cascade, "accessToken" text, "refreshToken" text, "idToken" text, "accessTokenExpiresAt" date, "refreshTokenExpiresAt" date, "scope" text, "password" text, "createdAt" date not null, "updatedAt" date not null);

-- Sign-in codes, hashed, one per address.
create table "verification" ("id" text not null primary key, "identifier" text not null, "value" text not null, "expiresAt" date not null, "createdAt" date not null, "updatedAt" date not null);

create index "session_userId_idx" on "session" ("userId");

create index "account_userId_idx" on "account" ("userId");

create index "verification_identifier_idx" on "verification" ("identifier");

-- One row per HMAC-named key and window; no IP or address in clear.
create table "rate_limit" ("key" text not null primary key, "count" integer not null, "started" integer not null);

create index "rate_limit_started_idx" on "rate_limit" ("started");
