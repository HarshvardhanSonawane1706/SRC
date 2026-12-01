import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import sheetsFirebaseConfig from '../firebase-sheets-config.json';

// 1. Primary Firebase App (Firestore Database + Admin Authentication)
const existingPrimary = getApps().find((a) => a.name === '[DEFAULT]');
export const app = existingPrimary ?? initializeApp(firebaseConfig);

export const db = getFirestore(
  app,
  (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId || '(default)'
);
export const auth = getAuth(app);

const adminProvider = new GoogleAuthProvider();
adminProvider.setCustomParameters({ prompt: 'select_account' });

export const BOOTSTRAPPED_ADMIN_EMAIL = 'sonawaneh1710@gmail.com';

// 2. Secondary Named Firebase App for Google Sheets Workspace OAuth
// Scopes strictly limited to Google Sheets per Least Privilege Principle
export const SHEETS_SCOPES = ['https://www.googleapis.com/auth/spreadsheets'];

const existingSheetsApp = getApps().find((a) => a.name === 'sheets-oauth');
const sheetsApp = existingSheetsApp ?? initializeApp(sheetsFirebaseConfig, 'sheets-oauth');
export const sheetsAuth = getAuth(sheetsApp);

const sheetsProvider = new GoogleAuthProvider();
SHEETS_SCOPES.forEach((scope) => sheetsProvider.addScope(scope));
sheetsProvider.setCustomParameters({ prompt: 'select_account' });

// In-memory access token cache (never stored in localStorage/sessionStorage)
let isSigningInSheets = false;
let cachedSheetsAccessToken: string | null = null;

export const initSheetsAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(sheetsAuth, (user: User | null) => {
    if (user && cachedSheetsAccessToken) {
      if (onAuthSuccess) onAuthSuccess(user, cachedSheetsAccessToken);
    } else if (!isSigningInSheets) {
      cachedSheetsAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

export const connectGoogleSheetsSignIn = async (): Promise<{
  user: User;
  accessToken: string;
}> => {
  try {
    isSigningInSheets = true;
    const result = await signInWithPopup(sheetsAuth, sheetsProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Could not obtain a Google Sheets access token.');
    }
    cachedSheetsAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedSheetsAccessToken };
  } finally {
    isSigningInSheets = false;
  }
};

export const getSheetsAccessToken = (): string | null => cachedSheetsAccessToken;

export const disconnectGoogleSheets = async (): Promise<void> => {
  cachedSheetsAccessToken = null;
  await signOut(sheetsAuth);
};

// Admin Firebase Authentication helpers
export const signInAdmin = async (): Promise<User> => {
  const result = await signInWithPopup(auth, adminProvider);
  return result.user;
};

export const signOutAdmin = async (): Promise<void> => {
  await signOut(auth);
};

// Connection Validation (MANDATORY startup check)
export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    // Permission denied on /test/connection confirms live server connectivity
    return true;
  }
}

void testConnection();

// Structured Firestore Error Handling (MANDATORY)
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
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
