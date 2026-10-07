import { initializeApp } from "firebase/app";
import { 
  getFirestore, 
  collection, 
  getDocs, 
  query, 
  where, 
  doc, 
  getDoc,
  setDoc, 
  deleteDoc, 
  updateDoc 
} from "firebase/firestore";
import fs from "fs";
import path from "path";

let db: any = null;
let isFirebaseEnabled = false;

try {
  const configPath = path.join(process.cwd(), "firebase-applet-config.json");
  if (fs.existsSync(configPath)) {
    const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
    const firebaseConfig = {
      apiKey: config.apiKey,
      authDomain: config.authDomain,
      projectId: config.projectId,
      storageBucket: config.storageBucket,
      messagingSenderId: config.messagingSenderId,
      appId: config.appId,
    };
    const app = initializeApp(firebaseConfig);
    db = getFirestore(app, config.firestoreDatabaseId || "(default)");
    isFirebaseEnabled = true;
    console.log("[Firebase] Successfully initialized Firestore with database ID:", config.firestoreDatabaseId);
  } else {
    console.warn("[Firebase] firebase-applet-config.json not found, falling back to in-memory store.");
  }
} catch (error) {
  console.error("[Firebase] Error initializing Firebase:", error);
}

export { db, isFirebaseEnabled };

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: "server-unauthenticated",
      email: null,
      emailVerified: null,
      isAnonymous: null,
      tenantId: null,
      providerInfo: []
    },
    operationType,
    path
  };
  console.error('[Firebase] Firestore Error details: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function dbGetDecisions(userId: string): Promise<any[]> {
  if (!isFirebaseEnabled || !db) return [];
  try {
    const decisionsCol = collection(db, "decisions");
    const q = query(decisionsCol, where("user_id", "==", userId));
    const snapshot = await getDocs(q);
    const list: any[] = [];
    snapshot.forEach((docSnap) => {
      list.push({ ...docSnap.data() });
    });

    if (list.length === 0) {
      console.log(`[Firebase] No decisions found for user ${userId}. Seeding initial high-quality decisions.`);
      const seedDecisions = [
        {
          id: `dec_seed_1_${userId}`,
          user_id: userId,
          question: "Should I quit my stable software engineering job to build an indie studio?",
          category: "Career",
          created_at: new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString(),
          final_verdict: "Transition gradually instead of making an abrupt departure. High general viability, but your risk exposure is currently too high. Set a concrete cash runway threshold of 9-12 months, build a functional MVP during off-hours, and validate demand before submitting a formal resignation.",
          confidence: 0.82,
          caution_note: null,
          clarifying_question: null,
          perspectives: [
            {
              name: "Logic",
              summary: "The cost of building a startup is low, but the cost of complete revenue failure is highly probable (90%+ fail rate). Quitting abruptly creates immense immediate cash-flow pressure, forcing desperate, short-term project choices.",
              advice: "Establish a 9-month financial runway strictly reserved for living costs, separate from project capital.",
              risk: "Delaying your dreams indefinitely is also a logical failure, as comfort diminishes urgency."
            },
            {
              name: "Risk",
              summary: "Your current primary asset is regular cash flow. Severing this source without validated market traction represents a high-entropy move with weak safety boundaries.",
              advice: "De-risk by building a prototype and securing your first 5 paid customers before leaving your current employer.",
              risk: "Over-analyzing risk may lead to total paralysis, locking you in a comfortable golden cage."
            },
            {
              name: "Human",
              summary: "Your current mental state is likely drained. The urge to quit might be a reaction to corporate fatigue rather than a burning vision. Startups introduce a different, isolated form of intense psychological pressure.",
              advice: "Take a formal vacation to reset your nervous system first, then evaluate the indie studio dream with a clear head.",
              risk: "Ignoring your intrinsic drive for agency and creative ownership breeds deep, lifelong resentment."
            },
            {
              name: "Growth",
              summary: "True disruption requires focused attention. Part-time efforts rarely produce breakout software. Taking a bold leap forces resourcefulness and rapid, authentic learning.",
              advice: "Set a hard deadline (e.g., 6 months from now) to execute the transition, utilizing every evening to lay the groundwork.",
              risk: "Premature scaling before product-market validation will lead to rapid bankruptcy."
            }
          ],
          feedback: {
            helpful: true,
            comment: "This grounded me. I was about to quit on an impulse, but taking a temporary leave first is much wiser."
          }
        },
        {
          id: `dec_seed_2_${userId}`,
          user_id: userId,
          question: "I want to invest half of my life savings into cryptocurrency next week because of a market dip.",
          category: "Money",
          created_at: new Date(Date.now() - 20 * 3600 * 1000).toISOString(),
          final_verdict: "Do not execute this lump-sum transaction. While buying dips can be logical, allocating 50% of your total life savings into a highly volatile asset class violates fundamental wealth preservation parameters. If you seek exposure, cap the allocation at 5-10% of savings and deploy it incrementally over a 6-month period (Dollar-Cost Averaging).",
          confidence: 0.90,
          caution_note: "Cryptocurrency represents speculative assets. This response does not constitute professional financial advice. Never invest capital you cannot afford to lose entirely.",
          clarifying_question: null,
          perspectives: [
            {
              name: "Logic",
              summary: "Lump-sum investing during high-volatility events relies on timing the market, which is statistically inferior to structured Dollar-Cost Averaging. High volatility cuts both ways.",
              advice: "Divide your target investment amount into 12 equal portions and invest monthly to smooth out purchase prices.",
              risk: "Missing sudden rapid recoveries is the logical trade-off of structured, cautious deployment."
            },
            {
              name: "Risk",
              summary: "Allocating 50% of savings into one asset class creates a singular point of failure. The psychological impact of a further 30% drop would likely trigger emotional, panic selling.",
              advice: "Restrict total speculative capital exposure to under 10% of your net worth to protect core survival funds.",
              risk: "Over-caution might exclude you from high-upside asymmetric asset classes entirely."
            },
            {
              name: "Human",
              summary: "This decision is heavily amplified by FOMO (Fear of Missing Out) and the excitement of catching a bottom. It's an adrenaline-seeking trade, not an investment strategy.",
              advice: "Wait 72 hours without looking at charts. If the desperation to buy has faded, it was an emotional impulse.",
              risk: "Ignoring your ambition for financial expansion can make standard 3% yields feel demoralizing."
            },
            {
              name: "Growth",
              summary: "Calculated bets on asymmetric growth are how wealth is accelerated. However, asymmetric bets are only viable when the downside is capped. Half of life savings is not capped downside.",
              advice: "Reallocate the capital to double down on self-education or high-yielding business assets where you control the outcome.",
              risk: "A purely defensive posture ensures long-term erosion of purchasing power via inflation."
            }
          ],
          feedback: null
        }
      ];

      for (const d of seedDecisions) {
        await dbSaveDecision(d);
        list.push(d);
      }
    }

    return list;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `decisions (query user_id == ${userId})`);
  }
}

export async function dbSaveDecision(decision: any): Promise<void> {
  if (!isFirebaseEnabled || !db) return;
  try {
    const docRef = doc(db, "decisions", decision.id);
    await setDoc(docRef, decision);
    console.log("[Firebase] Saved decision to Firestore:", decision.id);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `decisions/${decision.id}`);
  }
}

export async function dbUpdateFeedback(decisionId: string, feedback: any): Promise<void> {
  if (!isFirebaseEnabled || !db) return;
  try {
    const docRef = doc(db, "decisions", decisionId);
    await updateDoc(docRef, { feedback });
    console.log("[Firebase] Updated feedback for decision:", decisionId);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `decisions/${decisionId}`);
  }
}

export async function dbClearHistory(userId: string): Promise<void> {
  if (!isFirebaseEnabled || !db) return;
  try {
    const decisionsCol = collection(db, "decisions");
    const q = query(decisionsCol, where("user_id", "==", userId));
    const snapshot = await getDocs(q);
    const promises: Promise<any>[] = [];
    snapshot.forEach((docSnap) => {
      promises.push(deleteDoc(doc(db, "decisions", docSnap.id)));
    });
    await Promise.all(promises);
    console.log("[Firebase] Cleared history for user:", userId);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `decisions (clear user_id == ${userId})`);
  }
}

export async function dbGetSettings(userId: string, defaultSettings: any): Promise<any> {
  if (!isFirebaseEnabled || !db) return defaultSettings;
  try {
    const docRef = doc(db, "settings", userId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return docSnap.data().settings;
    } else {
      // save default settings
      await setDoc(docRef, { userId, settings: defaultSettings });
      return defaultSettings;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `settings/${userId}`);
  }
}

export async function dbSaveSettings(userId: string, settings: any): Promise<void> {
  if (!isFirebaseEnabled || !db) return;
  try {
    const docRef = doc(db, "settings", userId);
    await setDoc(docRef, { userId, settings }, { merge: true });
    console.log("[Firebase] Saved settings to Firestore for user:", userId);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `settings/${userId}`);
  }
}
