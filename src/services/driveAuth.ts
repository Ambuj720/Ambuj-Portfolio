import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import driveConfig from '../../firebase-drive-config.json';

const DRIVE_APP_NAME = 'google-drive-oauth';
export const GOOGLE_DRIVE_SCOPES = ['https://www.googleapis.com/auth/drive'];

const existingDriveApp = getApps().find((app) => app.name === DRIVE_APP_NAME);
const driveApp = existingDriveApp ?? initializeApp(driveConfig, DRIVE_APP_NAME);
export const driveAuth = getAuth(driveApp);

const driveProvider = new GoogleAuthProvider();
for (const scope of GOOGLE_DRIVE_SCOPES) {
  driveProvider.addScope(scope);
}
driveProvider.setCustomParameters({ prompt: 'consent select_account' });

// Strictly in-memory OAuth access token cache — NEVER persisted to localStorage or sessionStorage.
let isConnectingDrive = false;
let cachedDriveAccessToken: string | null = null;

export function subscribeDriveAuth(
  onConnected: (user: User, token: string) => void,
  onDisconnected: () => void
) {
  return onAuthStateChanged(driveAuth, (user) => {
    if (user && cachedDriveAccessToken) {
      onConnected(user, cachedDriveAccessToken);
    } else if (!isConnectingDrive) {
      cachedDriveAccessToken = null;
      onDisconnected();
    }
  });
}

export async function connectGoogleDrive(): Promise<{ user: User; accessToken: string }> {
  try {
    isConnectingDrive = true;
    const result = await signInWithPopup(driveAuth, driveProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Could not obtain a Google Drive access token. Please try connecting again.');
    }
    cachedDriveAccessToken = credential.accessToken;
    return {
      user: result.user,
      accessToken: cachedDriveAccessToken,
    };
  } finally {
    isConnectingDrive = false;
  }
}

export function getDriveAccessToken(): string | null {
  return cachedDriveAccessToken;
}

export async function disconnectGoogleDrive(): Promise<void> {
  cachedDriveAccessToken = null;
  await signOut(driveAuth);
}
