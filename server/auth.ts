import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import { db } from "./db";
import { users, associates } from "@shared/schema";
import { eq } from "drizzle-orm";
import type { Express, Request, Response, NextFunction } from "express";
import crypto from "crypto";

function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password).digest("hex");
}

export function verifyPassword(password: string, hash: string): boolean {
  return hashPassword(password) === hash;
}

export function generatePassword(): string {
  const chars = "abcdefghijkmnpqrstuvwxyz23456789";
  let result = "";
  for (let i = 0; i < 10; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export function setupAuth(app: Express) {
  const PgStore = connectPgSimple(session);

  app.use(
    session({
      store: new PgStore({
        conString: process.env.DATABASE_URL,
        tableName: "session",
      }),
      secret: process.env.SESSION_SECRET || "cfm-session-secret-dev",
      resave: false,
      saveUninitialized: false,
      cookie: {
        maxAge: 24 * 60 * 60 * 1000,
        httpOnly: true,
        secure: false,
      },
    })
  );

  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(
    new LocalStrategy(async (username, password, done) => {
      try {
        const [user] = await db
          .select()
          .from(users)
          .where(eq(users.username, username.toLowerCase()));
        if (!user) return done(null, false, { message: "Invalid username" });
        if (!verifyPassword(password, user.password))
          return done(null, false, { message: "Invalid password" });
        return done(null, user);
      } catch (err) {
        return done(err);
      }
    })
  );

  passport.serializeUser((user: any, done) => {
    done(null, user.id);
  });

  passport.deserializeUser(async (id: number, done) => {
    try {
      const [user] = await db.select().from(users).where(eq(users.id, id));
      if (!user) return done(null, false);
      done(null, user);
    } catch (err) {
      done(err);
    }
  });

  app.post("/api/auth/login", (req, res, next) => {
    passport.authenticate("local", (err: any, user: any, info: any) => {
      if (err) return next(err);
      if (!user) return res.status(401).json({ message: info?.message || "Login failed" });
      req.logIn(user, (err) => {
        if (err) return next(err);
        const { password, ...safeUser } = user;
        return res.json(safeUser);
      });
    })(req, res, next);
  });

  app.post("/api/auth/logout", (req, res) => {
    req.logout(() => {
      req.session.destroy(() => {
        res.clearCookie("connect.sid");
        res.json({ message: "Logged out" });
      });
    });
  });

  app.get("/api/auth/me", (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Not authenticated" });
    const user = req.user as any;
    const { password, ...safeUser } = user;
    res.json(safeUser);
  });

  app.post("/api/auth/forgot-password", async (req, res) => {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "Email is required" });

    const [user] = await db.select().from(users).where(eq(users.email, email.toLowerCase()));
    if (!user) return res.status(404).json({ message: "No account found with that email" });

    const newPassword = generatePassword();
    await db
      .update(users)
      .set({ password: hashPassword(newPassword) })
      .where(eq(users.id, user.id));

    res.json({
      message: "Password reset successful",
      username: user.username,
      newPassword,
    });
  });
}

export async function seedUsers() {
  const allAssociates = await db.select().from(associates);
  if (allAssociates.length === 0) return;

  const hashPw = hashPassword("sps@2025");
  const existingUsers = await db.select().from(users);

  if (existingUsers.length === 0) {
    for (const a of allAssociates) {
      const nameParts = a.name.split(" ");
      const firstName = nameParts[0] || "";
      const lastName = nameParts[nameParts.length - 1] || "";
      const isOwner = a.role === "Owner";

      if (isOwner) {
        const adminUsername = (firstName[0] + lastName).toLowerCase();
        const assocUsername = (firstName.slice(0, 2) + lastName).toLowerCase();
        await db.insert(users).values({
          username: adminUsername,
          password: hashPw,
          associateId: a.id,
          role: "admin",
          email: a.email || null,
        }).onConflictDoNothing();
        await db.insert(users).values({
          username: assocUsername,
          password: hashPw,
          associateId: a.id,
          role: "associate",
          email: a.email || null,
        }).onConflictDoNothing();
      } else {
        const username = (firstName[0] + lastName).toLowerCase();
        await db.insert(users).values({
          username,
          password: hashPw,
          associateId: a.id,
          role: "associate",
          email: a.email || null,
        }).onConflictDoNothing();
      }
    }
    console.log(`Seeded user accounts`);
  }

  for (const a of allAssociates) {
    if (a.role === "Owner") {
      const nameParts = a.name.split(" ");
      const firstName = nameParts[0] || "";
      const lastName = nameParts[nameParts.length - 1] || "";
      const adminUsername = (firstName[0] + lastName).toLowerCase();
      const adminUser = existingUsers.find(u => u.username === adminUsername);
      if (adminUser && adminUser.role !== "admin") {
        await db.update(users).set({ role: "admin" }).where(eq(users.id, adminUser.id));
        console.log(`Fixed role for ${adminUsername} to admin`);
      }
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ message: "Not authenticated" });
  }
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ message: "Not authenticated" });
  }
  const user = req.user as any;
  if (user.role !== "admin") {
    return res.status(403).json({ message: "Admin access required" });
  }
  next();
}
