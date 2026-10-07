import fs from "fs";
import path from "path";
import { eq } from "drizzle-orm";
import { getDb, schema, isPostgresConfigured } from "./index.ts";

export { isPostgresConfigured };

export interface StorageProvider {
  getSettings(userId: string): Promise<any>;
  saveSettings(userId: string, settings: any): Promise<void>;
  getDecisions(userId: string): Promise<any[]>;
  getDecision(id: string): Promise<any | null>;
  saveDecision(decision: any): Promise<void>;
  updateFeedback(decisionId: string, feedback: any): Promise<void>;
  clearHistory(userId: string): Promise<void>;
  getOrCreateUser(uid: string, email: string, name?: string, avatarUrl?: string): Promise<any>;
  createSession(userId: string, token: string): Promise<any>;
  verifySession(token: string): Promise<any>;
  getNotes(userId: string): Promise<any[]>;
  saveNote(note: any): Promise<void>;
  deleteNote(id: string, userId: string): Promise<void>;
}

// ---------------------------------------------------------
// 1. PostgreSQL Storage Provider (Drizzle ORM)
// ---------------------------------------------------------
export class PostgresStorageProvider implements StorageProvider {
  async getSettings(userId: string): Promise<any> {
    const db = getDb();
    if (!db) throw new Error("Database not initialized");
    try {
      const rows = await db.select().from(schema.settings).where(eq(schema.settings.userId, userId)).limit(1);
      if (rows.length > 0) {
        return {
          privacy_mode: rows[0].privacyMode,
          theme_color: rows[0].themeColor,
          confirm_on_reset: rows[0].confirmOnReset,
          notifications_enabled: rows[0].notificationsEnabled,
        };
      }
      return null;
    } catch (error) {
      console.error("[Postgres] Error in getSettings:", error);
      throw new Error("Failed to get settings from database.", { cause: error });
    }
  }

  async saveSettings(userId: string, settings: any): Promise<void> {
    const db = getDb();
    if (!db) throw new Error("Database not initialized");
    try {
      // Ensure user exists first
      await this.getOrCreateUser(userId, `${userId}@council.app`, userId);

      await db.insert(schema.settings).values({
        userId,
        privacyMode: settings.privacy_mode ?? true,
        themeColor: settings.theme_color ?? "deep-forest",
        confirmOnReset: settings.confirm_on_reset ?? true,
        notificationsEnabled: settings.notifications_enabled ?? false,
      }).onConflictDoUpdate({
        target: schema.settings.userId,
        set: {
          privacyMode: settings.privacy_mode ?? true,
          themeColor: settings.theme_color ?? "deep-forest",
          confirmOnReset: settings.confirm_on_reset ?? true,
          notificationsEnabled: settings.notifications_enabled ?? false,
        }
      });
    } catch (error) {
      console.error("[Postgres] Error in saveSettings:", error);
      throw new Error("Failed to save settings to database.", { cause: error });
    }
  }

  async getDecisions(userId: string): Promise<any[]> {
    const db = getDb();
    if (!db) throw new Error("Database not initialized");
    try {
      const rows = await db.select().from(schema.decisions).where(eq(schema.decisions.userId, userId));
      const list = [];

      for (const d of rows) {
        const vRows = await db.select().from(schema.verdicts).where(eq(schema.verdicts.decisionId, d.id)).limit(1);
        const verdict = vRows[0] || null;
        
        let perspectives = [];
        if (verdict) {
          perspectives = await db.select().from(schema.perspectives).where(eq(schema.perspectives.verdictId, verdict.id));
        }

        const fRows = await db.select().from(schema.feedback).where(eq(schema.feedback.decisionId, d.id)).limit(1);
        const fb = fRows[0] || null;

        list.push({
          id: d.id,
          user_id: d.userId,
          question: d.question,
          category: d.category,
          created_at: d.createdAt.toISOString(),
          final_verdict: verdict ? verdict.finalVerdict : "A verdict is unavailable.",
          confidence: verdict ? verdict.confidence : 0.5,
          caution_note: verdict ? verdict.cautionNote : null,
          clarifying_question: verdict ? verdict.clarifyingQuestion : null,
          perspectives: perspectives.map(p => ({
            name: p.name,
            summary: p.summary,
            advice: p.advice,
            risk: p.risk,
          })),
          feedback: fb ? { helpful: fb.helpful, comment: fb.comment } : null
        });
      }
      return list;
    } catch (error) {
      console.error("[Postgres] Error in getDecisions:", error);
      throw new Error("Failed to load decisions from database.", { cause: error });
    }
  }

  async getDecision(id: string): Promise<any | null> {
    const db = getDb();
    if (!db) throw new Error("Database not initialized");
    try {
      const dRows = await db.select().from(schema.decisions).where(eq(schema.decisions.id, id)).limit(1);
      const d = dRows[0];
      if (!d) return null;

      const vRows = await db.select().from(schema.verdicts).where(eq(schema.verdicts.decisionId, d.id)).limit(1);
      const verdict = vRows[0] || null;
      
      let perspectives = [];
      if (verdict) {
        perspectives = await db.select().from(schema.perspectives).where(eq(schema.perspectives.verdictId, verdict.id));
      }

      const fRows = await db.select().from(schema.feedback).where(eq(schema.feedback.decisionId, d.id)).limit(1);
      const fb = fRows[0] || null;

      return {
        id: d.id,
        user_id: d.userId,
        question: d.question,
        category: d.category,
        created_at: d.createdAt.toISOString(),
        final_verdict: verdict ? verdict.finalVerdict : "A verdict is unavailable.",
        confidence: verdict ? verdict.confidence : 0.5,
        caution_note: verdict ? verdict.cautionNote : null,
        clarifying_question: verdict ? verdict.clarifyingQuestion : null,
        perspectives: perspectives.map(p => ({
          name: p.name,
          summary: p.summary,
          advice: p.advice,
          risk: p.risk,
        })),
        feedback: fb ? { helpful: fb.helpful, comment: fb.comment } : null
      };
    } catch (error) {
      console.error("[Postgres] Error in getDecision:", error);
      throw new Error("Failed to load decision from database.", { cause: error });
    }
  }

  async saveDecision(decision: any): Promise<void> {
    const db = getDb();
    if (!db) throw new Error("Database not initialized");
    try {
      // Ensure user exists
      await this.getOrCreateUser(decision.user_id, `${decision.user_id}@council.app`, decision.user_id);

      // Insert Decision
      await db.insert(schema.decisions).values({
        id: decision.id,
        userId: decision.user_id,
        question: decision.question,
        category: decision.category,
        createdAt: decision.created_at ? new Date(decision.created_at) : new Date(),
      });

      // Insert Verdict
      const insertedVerdicts = await db.insert(schema.verdicts).values({
        decisionId: decision.id,
        finalVerdict: decision.final_verdict || "A verdict is unavailable.",
        confidence: decision.confidence ?? 0.5,
        cautionNote: decision.caution_note || null,
        clarifyingQuestion: decision.clarifying_question || null,
        createdAt: decision.created_at ? new Date(decision.created_at) : new Date(),
      }).returning();

      const verdictId = insertedVerdicts[0]?.id;

      // Insert Perspectives
      if (verdictId && decision.perspectives && decision.perspectives.length > 0) {
        for (const p of decision.perspectives) {
          await db.insert(schema.perspectives).values({
            verdictId: verdictId,
            name: p.name,
            summary: p.summary,
            advice: p.advice,
            risk: p.risk,
          });
        }
      }
    } catch (error) {
      console.error("[Postgres] Error in saveDecision:", error);
      throw new Error("Failed to save decision to database.", { cause: error });
    }
  }

  async updateFeedback(decisionId: string, feedback: any): Promise<void> {
    const db = getDb();
    if (!db) throw new Error("Database not initialized");
    try {
      await db.insert(schema.feedback).values({
        decisionId,
        helpful: feedback.helpful,
        comment: feedback.comment || null,
      }).onConflictDoUpdate({
        target: schema.feedback.decisionId,
        set: {
          helpful: feedback.helpful,
          comment: feedback.comment || null,
        }
      });
    } catch (error) {
      console.error("[Postgres] Error in updateFeedback:", error);
      throw new Error("Failed to update feedback in database.", { cause: error });
    }
  }

  async clearHistory(userId: string): Promise<void> {
    const db = getDb();
    if (!db) throw new Error("Database not initialized");
    try {
      await db.delete(schema.decisions).where(eq(schema.decisions.userId, userId));
    } catch (error) {
      console.error("[Postgres] Error in clearHistory:", error);
      throw new Error("Failed to clear history from database.", { cause: error });
    }
  }

  async getOrCreateUser(uid: string, email: string, name?: string, avatarUrl?: string): Promise<any> {
    const db = getDb();
    if (!db) throw new Error("Database not initialized");
    try {
      const rows = await db.select().from(schema.users).where(eq(schema.users.id, uid)).limit(1);
      if (rows.length > 0) {
        return rows[0];
      }

      const cleanName = name || email.split("@")[0] || "User";
      const cleanAvatar = avatarUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${uid}`;
      
      const newUser = {
        id: uid,
        name: cleanName,
        email,
        avatarUrl: cleanAvatar,
      };

      await db.insert(schema.users).values(newUser);
      return newUser;
    } catch (error) {
      console.error("[Postgres] Error in getOrCreateUser:", error);
      throw new Error("Failed to fetch/create user in database.", { cause: error });
    }
  }

  async createSession(userId: string, token: string): Promise<any> {
    const db = getDb();
    if (!db) throw new Error("Database not initialized");
    try {
      await db.insert(schema.sessions).values({
        userId,
        token,
      });
      return { userId, token };
    } catch (error) {
      console.error("[Postgres] Error in createSession:", error);
      throw new Error("Failed to create session in database.", { cause: error });
    }
  }

  async verifySession(token: string): Promise<any> {
    const db = getDb();
    if (!db) throw new Error("Database not initialized");
    try {
      const rows = await db.select().from(schema.sessions).where(eq(schema.sessions.token, token)).limit(1);
      if (rows.length > 0) {
        const userRows = await db.select().from(schema.users).where(eq(schema.users.id, rows[0].userId)).limit(1);
        if (userRows.length > 0) {
          return {
            id: userRows[0].id,
            name: userRows[0].name,
            email: userRows[0].email,
            avatar_url: userRows[0].avatarUrl,
            created_at: userRows[0].createdAt.toISOString(),
          };
        }
      }
      return null;
    } catch (error) {
      console.error("[Postgres] Error in verifySession:", error);
      throw new Error("Failed to verify session from database.", { cause: error });
    }
  }

  async getNotes(userId: string): Promise<any[]> {
    const db = getDb();
    if (!db) throw new Error("Database not initialized");
    try {
      const rows = await db.select().from(schema.journalNotes).where(eq(schema.journalNotes.userId, userId));
      return rows.map((r: any) => ({
        id: r.id,
        user_id: r.userId,
        title: r.title,
        content: r.content,
        mood: r.mood || null,
        created_at: r.createdAt ? new Date(r.createdAt).toISOString() : new Date().toISOString()
      }));
    } catch (error) {
      console.error("[Postgres] Error in getNotes:", error);
      throw new Error("Failed to fetch journal notes from database.", { cause: error });
    }
  }

  async saveNote(note: any): Promise<void> {
    const db = getDb();
    if (!db) throw new Error("Database not initialized");
    try {
      await this.getOrCreateUser(note.user_id, `${note.user_id}@council.app`);
      await db.insert(schema.journalNotes).values({
        id: note.id,
        userId: note.user_id,
        title: note.title,
        content: note.content,
        mood: note.mood || null,
        createdAt: note.created_at ? new Date(note.created_at) : new Date(),
      }).onConflictDoUpdate({
        target: schema.journalNotes.id,
        set: {
          title: note.title,
          content: note.content,
          mood: note.mood || null,
        }
      });
    } catch (error) {
      console.error("[Postgres] Error in saveNote:", error);
      throw new Error("Failed to save journal note to database.", { cause: error });
    }
  }

  async deleteNote(id: string, _userId: string): Promise<void> {
    const db = getDb();
    if (!db) throw new Error("Database not initialized");
    try {
      await db.delete(schema.journalNotes).where(eq(schema.journalNotes.id, id));
    } catch (error) {
      console.error("[Postgres] Error in deleteNote:", error);
      throw new Error("Failed to delete journal note from database.", { cause: error });
    }
  }
}

// ---------------------------------------------------------
// 2. Local JSON File Storage Provider (Fallback / Preview)
// ---------------------------------------------------------
export class FileStorageProvider implements StorageProvider {
  private filePath: string;

  constructor() {
    const dirPath = path.join(process.cwd(), "data");
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
    this.filePath = path.join(dirPath, "council-db.json");
  }

  private readData(): any {
    if (!fs.existsSync(this.filePath)) {
      return {
        users: [],
        decisions: [],
        settings: {},
        sessions: [],
        notes: [],
      };
    }
    try {
      const raw = fs.readFileSync(this.filePath, "utf-8");
      const parsed = JSON.parse(raw);
      if (!parsed.notes) parsed.notes = [];
      return parsed;
    } catch (err) {
      console.error("[FileDB] Error reading JSON file:", err);
      return {
        users: [],
        decisions: [],
        settings: {},
        sessions: [],
        notes: [],
      };
    }
  }

  private writeData(data: any) {
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(data, null, 2), "utf-8");
    } catch (err) {
      console.error("[FileDB] Error writing JSON file:", err);
    }
  }

  async getSettings(userId: string): Promise<any> {
    const data = this.readData();
    return data.settings[userId] || null;
  }

  async saveSettings(userId: string, settings: any): Promise<void> {
    const data = this.readData();
    data.settings[userId] = { ...data.settings[userId], ...settings };
    this.writeData(data);
  }

  async getDecisions(userId: string): Promise<any[]> {
    const data = this.readData();
    return data.decisions.filter((d: any) => d.user_id === userId);
  }

  async getDecision(id: string): Promise<any | null> {
    const data = this.readData();
    return data.decisions.find((d: any) => d.id === id) || null;
  }

  async saveDecision(decision: any): Promise<void> {
    const data = this.readData();
    // Overwrite if existing, otherwise append
    const index = data.decisions.findIndex((d: any) => d.id === decision.id);
    if (index !== -1) {
      data.decisions[index] = decision;
    } else {
      data.decisions.push(decision);
    }
    this.writeData(data);
  }

  async updateFeedback(decisionId: string, feedback: any): Promise<void> {
    const data = this.readData();
    const index = data.decisions.findIndex((d: any) => d.id === decisionId);
    if (index !== -1) {
      data.decisions[index].feedback = feedback;
      this.writeData(data);
    }
  }

  async clearHistory(userId: string): Promise<void> {
    const data = this.readData();
    data.decisions = data.decisions.filter((d: any) => d.user_id !== userId);
    this.writeData(data);
  }

  async getOrCreateUser(uid: string, email: string, name?: string, avatarUrl?: string): Promise<any> {
    const data = this.readData();
    let user = data.users.find((u: any) => u.id === uid);
    if (!user) {
      user = {
        id: uid,
        name: name || email.split("@")[0] || "User",
        email,
        avatar_url: avatarUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${uid}`,
        created_at: new Date().toISOString(),
      };
      data.users.push(user);
      this.writeData(data);
    }
    return user;
  }

  async createSession(userId: string, token: string): Promise<any> {
    const data = this.readData();
    data.sessions.push({ userId, token });
    this.writeData(data);
    return { userId, token };
  }

  async verifySession(token: string): Promise<any> {
    const data = this.readData();
    const sess = data.sessions.find((s: any) => s.token === token);
    if (sess) {
      return data.users.find((u: any) => u.id === sess.userId) || null;
    }
    return null;
  }

  async getNotes(userId: string): Promise<any[]> {
    const data = this.readData();
    const notes = (data.notes || []).filter((n: any) => n.user_id === userId);
    return notes;
  }

  async saveNote(note: any): Promise<void> {
    const data = this.readData();
    if (!data.notes) data.notes = [];
    const index = data.notes.findIndex((n: any) => n.id === note.id);
    if (index !== -1) {
      data.notes[index] = note;
    } else {
      data.notes.push(note);
    }
    this.writeData(data);
  }

  async deleteNote(id: string, userId: string): Promise<void> {
    const data = this.readData();
    if (!data.notes) data.notes = [];
    data.notes = data.notes.filter((n: any) => n.id !== id || n.user_id !== userId);
    this.writeData(data);
  }
}

// ---------------------------------------------------------
// 3. Main Storage Selector Helper
// ---------------------------------------------------------
export const storage: StorageProvider = isPostgresConfigured()
  ? new PostgresStorageProvider()
  : new FileStorageProvider();

console.log(
  `[Storage] Using storage engine: ${
    isPostgresConfigured() ? "PostgreSQL (Drizzle)" : "Persistent Local JSON File"
  }`
);
