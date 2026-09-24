import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Role } from "./roles";

const sessionCookie = "hero_session";
const sessionDurationSeconds = 60 * 60 * 8;
function sessionSecret() {
  const configured = process.env.AUTH_SECRET;
  if (configured) return configured;
  if (process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET is required outside the local demo environment.");
  }
  return "local-development-secret-change-me";
}

type SessionPayload = {
  userId: string;
  expiresAt: number;
};

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
};

const demoUsers: Array<AuthUser & { password: string }> = [
  {
    id: "user-owner",
    name: "Owner de prueba",
    email: "owner@agenciahero.test",
    password: "Owner123!",
    role: "owner",
  },
  {
    id: "user-operator",
    name: "Operador de prueba",
    email: "operator@agenciahero.test",
    password: "Operator123!",
    role: "operator",
  },
  {
    id: "user-viewer",
    name: "Viewer de prueba",
    email: "viewer@agenciahero.test",
    password: "Viewer123!",
    role: "viewer",
  },
];

function toSafeUser(user: AuthUser & { password: string }): AuthUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

function sign(value: string) {
  return createHmac("sha256", sessionSecret()).update(value).digest("base64url");
}

function encode(payload: SessionPayload) {
  const value = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${value}.${sign(value)}`;
}

function decode(value: string): SessionPayload | null {
  const [encodedPayload, signature] = value.split(".");

  if (!encodedPayload || !signature) {
    return null;
  }

  const expectedSignature = sign(encodedPayload);
  const suppliedBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expectedSignature);
  if (suppliedBuffer.length !== expectedBuffer.length) {
    return null;
  }
  const signaturesMatch = timingSafeEqual(suppliedBuffer, expectedBuffer);

  if (!signaturesMatch) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8"),
    ) as SessionPayload;

    return payload.expiresAt > Date.now() ? payload : null;
  } catch {
    return null;
  }
}

export function getDemoUsers() {
  return demoUsers.map(toSafeUser);
}

export function authenticate(email: string, password: string) {
  const user = demoUsers.find(
    (candidate) => candidate.email === email && candidate.password === password,
  );

  if (!user) {
    return null;
  }

  return toSafeUser(user);
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const value = cookieStore.get(sessionCookie)?.value;
  const payload = value ? decode(value) : null;

  if (!payload) {
    return null;
  }

  return getDemoUsers().find((user) => user.id === payload.userId) ?? null;
}

export async function getCurrentDemoSession() {
  const cookieStore = await cookies();
  const value = cookieStore.get(sessionCookie)?.value;
  const payload = value ? decode(value) : null;
  if (!payload) return null;

  const user = getDemoUsers().find((candidate) => candidate.id === payload.userId);
  return user ? { user, expiresAt: payload.expiresAt } : null;
}

export async function requireUser() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/");
  }

  return user;
}

export async function requireRole(role: Role) {
  const user = await requireUser();

  if (user.role !== role) {
    redirect("/forbidden");
  }

  return user;
}

export async function setSession(userId: string) {
  const cookieStore = await cookies();
  const expiresAt = Date.now() + sessionDurationSeconds * 1000;

  cookieStore.set(sessionCookie, encode({ userId, expiresAt }), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: sessionDurationSeconds,
    path: "/",
  });
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.delete(sessionCookie);
}
