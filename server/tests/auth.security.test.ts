import "./helpers/testEnv.js";
import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import express from "express";
import jwt from "jsonwebtoken";
import { env, loadEnv } from "@/configs/env.js";
import { auth } from "@/middlewares/auth.middleware.js";
import { globalErrorHandler } from "@/middlewares/globalErrorHandler.js";
import { createLoginAccountRateLimiter } from "@/middlewares/rateLimit.middleware.js";
import { isValidJwtUserId } from "@/utils/jwt.util.js";

test("JWT user IDs must be positive safe integers", () => {
  for (const id of [1, Number.MAX_SAFE_INTEGER]) {
    assert.equal(isValidJwtUserId(id), true);
  }

  for (const id of [
    0,
    -1,
    1.5,
    Number.MAX_SAFE_INTEGER + 1,
    "1",
    null,
    undefined,
  ]) {
    assert.equal(isValidJwtUserId(id), false);
  }
});

test("auth middleware rejects invalid JWT user IDs before database lookup", async () => {
  const app = express();
  app.get("/protected", auth, (_req, res) => res.sendStatus(204));
  app.use(globalErrorHandler);

  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");

  try {
    for (const id of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1, "1"]) {
      const token = jwt.sign({ id }, env.ACCESS_TOKEN_SECRET, {
        algorithm: "HS256",
        expiresIn: "1m",
      });
      const response = await fetch(
        `http://127.0.0.1:${address.port}/protected`,
        { headers: { authorization: `Bearer ${token}` } },
      );

      assert.equal(response.status, 401, `id=${String(id)} must be rejected`);
    }
  } finally {
    server.close();
    await once(server, "close");
  }
});

test("login account limit is shared across client IPs and ignores successful logins", async () => {
  const app = express();
  app.set("trust proxy", 1);
  app.use(express.json());
  app.post(
    "/login",
    createLoginAccountRateLimiter(),
    (req, res) => res.sendStatus(req.body.password === "correct" ? 204 : 401),
  );
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const login = (email: string, password: string, ip: string) =>
    fetch(`http://127.0.0.1:${address.port}/login`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": ip,
      },
      body: JSON.stringify({ email, password }),
    });

  try {
    for (let attempt = 0; attempt < 25; attempt++) {
      const response = await login("USER@example.com", "correct", "192.0.2.1");
      assert.equal(response.status, 204);
    }

    for (let attempt = 0; attempt < 20; attempt++) {
      const response = await login("USER@example.com", "wrong", "192.0.2.1");
      assert.equal(response.status, 401);
    }

    assert.equal(
      (await login("user@example.com", "wrong", "192.0.2.2")).status,
      429,
    );
    assert.equal(
      (await login("another@example.com", "wrong", "192.0.2.2")).status,
      401,
    );
  } finally {
    server.close();
    await once(server, "close");
  }
});

test("production JWT secrets require unique, strong, non-placeholder values", () => {
  const secretFields = [
    "ACCESS_TOKEN_SECRET",
    "REFRESH_TOKEN_SECRET",
    "VERIFY_TOKEN_SECRET",
  ] as const;
  const originalValues = new Map(
    secretFields.map((field) => [field, process.env[field]]),
  );
  const originalNodeEnv = process.env.NODE_ENV;
  const originalConsoleError = console.error;

  const validSecrets = {
    ACCESS_TOKEN_SECRET: "A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6",
    REFRESH_TOKEN_SECRET: "P6o5N4m3L2k1J0i9H8g7F6e5D4c3B2a1",
    VERIFY_TOKEN_SECRET: "Z9y8X7w6V5u4T3s2R1q0P9o8N7m6L5k4",
  };

  const assertRejected = (
    overrides: Partial<Record<(typeof secretFields)[number], string>>,
  ) => {
    Object.assign(process.env, validSecrets, overrides);
    console.error = () => undefined;
    try {
      assert.throws(() => loadEnv(), /Invalid environment variables/);
    } finally {
      console.error = originalConsoleError;
    }
  };

  try {
    process.env.NODE_ENV = "production";
    Object.assign(process.env, validSecrets);
    assert.equal(loadEnv().NODE_ENV, "production");

    assertRejected({ ACCESS_TOKEN_SECRET: "short" });
    assertRejected({
      ACCESS_TOKEN_SECRET: "replace_me_with_a_real_secret_1234567890",
    });
    assertRejected({ VERIFY_TOKEN_SECRET: validSecrets.ACCESS_TOKEN_SECRET });
  } finally {
    process.env.NODE_ENV = originalNodeEnv;
    for (const field of secretFields) {
      const value = originalValues.get(field);
      if (value === undefined) delete process.env[field];
      else process.env[field] = value;
    }
  }
});
