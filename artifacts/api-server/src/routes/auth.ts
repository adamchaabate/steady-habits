import { Router } from "express";
import { and, eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import {
  LoginBody,
  RegisterBody,
  GetCurrentUserResponse,
  LoginResponse,
  RegisterResponse,
} from "@workspace/api-zod";
import {
  createSession,
  getSessionUserId,
  getUserById,
  hashPassword,
  publicUser,
  removeSession,
  sessionCookieName,
  verifyPassword,
} from "../lib/auth";

const router = Router();

router.post("/auth/register", async (req, res): Promise<void> => {
  const parsed = RegisterBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Enter a username, valid email, and password of at least 8 characters." });
    return;
  }
  const email = parsed.data.email.trim().toLowerCase();
  const [existing] = await db.select().from(usersTable).where(eq(usersTable.email, email));
  if (existing) {
    res.status(400).json({ error: "An account with that email already exists." });
    return;
  }

  // MySQL: ma kaynch .returning(), donc n-insert o n-select
  const [result] = await db.insert(usersTable).values({
    username: parsed.data.username.trim(),
    email,
    passwordHash: hashPassword(parsed.data.password),
  }).$returningId();

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, result.id));
  if (!user) {
    res.status(500).json({ error: "Failed to create user." });
    return;
  }

  const token = createSession(user.id);
  res.cookie(sessionCookieName, token, { httpOnly: true, sameSite: "lax", maxAge: 1000 * 60 * 60 * 24 * 30 });
  res.status(201).json(RegisterResponse.parse(publicUser(user)));
});

router.post("/auth/login", async (req, res): Promise<void> => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(401).json({ error: "Invalid email or password." });
    return;
  }
  const [user] = await db.select().from(usersTable).where(and(eq(usersTable.email, parsed.data.email.trim().toLowerCase())));
  if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
    res.status(401).json({ error: "Invalid email or password." });
    return;
  }
  const token = createSession(user.id);
  res.cookie(sessionCookieName, token, { httpOnly: true, sameSite: "lax", maxAge: 1000 * 60 * 60 * 24 * 30 });
  res.json(LoginResponse.parse(publicUser(user)));
});

router.post("/auth/logout", async (req, res): Promise<void> => {
  removeSession(req.cookies?.[sessionCookieName]);
  res.clearCookie(sessionCookieName);
  res.sendStatus(204);
});

router.get("/auth/me", async (req, res): Promise<void> => {
  const userId = getSessionUserId(req.cookies?.[sessionCookieName]);
  const user = userId ? await getUserById(userId) : undefined;
  if (!user) {
    res.status(401).json({ error: "Not signed in." });
    return;
  }
  res.json(GetCurrentUserResponse.parse(publicUser(user)));
});

export default router;
