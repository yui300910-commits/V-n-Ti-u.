import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {
  ADMIN_EMAIL,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  normalizeUsernameKey,
  OperationType,
} from '../lib/firebase';
import type { PlayerAccount } from '../types';

interface AuthContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  isAdmin: boolean;
  nonAdminGmailWarning: boolean;
  playerAccount: PlayerAccount | null;
  playerSessionToken: string | null;
  signInAdminGoogle: () => Promise<void>;
  signOutAdmin: () => Promise<void>;
  registerPlayer: (username: string, password: string) => Promise<void>;
  loginPlayer: (username: string, password: string) => Promise<void>;
  logoutPlayer: () => void;
  refreshPlayerAccount: () => Promise<void>;
  authModalOpen: boolean;
  authModalTab: 'player' | 'admin';
  openAuthModal: (tab?: 'player' | 'admin') => void;
  closeAuthModal: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [playerAccount, setPlayerAccount] = useState<PlayerAccount | null>(null);
  const [playerSessionToken, setPlayerSessionToken] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'player' | 'admin'>('player');

  const isAdmin = Boolean(
    firebaseUser &&
      firebaseUser.emailVerified &&
      firebaseUser.email?.toLowerCase() === ADMIN_EMAIL,
  );

  const nonAdminGmailWarning = Boolean(
    firebaseUser &&
      (!firebaseUser.emailVerified ||
        firebaseUser.email?.toLowerCase() !== ADMIN_EMAIL),
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Keep currently logged-in player's balance/points updated live when Admin changes them
  const activePlayerKey = playerAccount?.usernameKey;
  useEffect(() => {
    if (!activePlayerKey) return;
    const path = `playerAccounts/${activePlayerKey}`;
    const unsubscribe = onSnapshot(
      doc(db, 'playerAccounts', activePlayerKey),
      (snap) => {
        if (snap.exists()) {
          setPlayerAccount(snap.data() as PlayerAccount);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, path);
      },
    );
    return unsubscribe;
  }, [activePlayerKey]);

  const signInAdminGoogle = async () => {
    const result = await signInWithPopup(auth, googleProvider);
    const email = result.user.email?.toLowerCase() ?? '';
    if (!result.user.emailVerified || email !== ADMIN_EMAIL) {
      await signOut(auth);
      throw new Error(
        `Chỉ Gmail quản trị ${ADMIN_EMAIL} mới có quyền truy cập quyền quản trị hệ thống.`,
      );
    }
    setAuthModalOpen(false);
  };

  const signOutAdmin = async () => {
    await signOut(auth);
  };

  const registerPlayer = async (username: string, password: string) => {
    const displayUsername = username.trim();
    const usernameKey = normalizeUsernameKey(displayUsername);
    if (usernameKey.length < 3 || usernameKey.length > 40) {
      throw new Error('Tên đăng nhập cần từ 3 đến 40 ký tự (chữ không dấu, số, dấu gạch dưới).');
    }
    if (password.length < 6) {
      throw new Error('Mật khẩu cần ít nhất 6 ký tự.');
    }

    const existingAuthRef = doc(db, 'playerAuth', usernameKey);
    const existingSnap = await getDoc(existingAuthRef);
    if (existingSnap.exists()) {
      throw new Error('Tên đăng nhập này đã tồn tại. Vui lòng chọn tên khác hoặc đăng nhập.');
    }

    const res = await fetch('/api/auth/hash-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ usernameKey, password }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Không thể tạo tài khoản.');
    }

    try {
      await setDoc(existingAuthRef, {
        usernameKey,
        salt: data.salt,
        passwordHash: data.passwordHash,
        createdAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'playerAccounts', usernameKey), {
        usernameKey,
        displayUsername: displayUsername.slice(0, 40),
        balance: 0,
        points: 0,
        status: 'active',
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `playerAccounts/${usernameKey}`);
    }

    setPlayerSessionToken(data.token);
    setPlayerAccount({
      usernameKey,
      displayUsername: displayUsername.slice(0, 40),
      balance: 0,
      points: 0,
      status: 'active',
    });
    setAuthModalOpen(false);
  };

  const loginPlayer = async (username: string, password: string) => {
    const usernameKey = normalizeUsernameKey(username);
    if (usernameKey.length < 3) {
      throw new Error('Tên đăng nhập không hợp lệ.');
    }

    let authSnap;
    try {
      authSnap = await getDoc(doc(db, 'playerAuth', usernameKey));
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `playerAuth/${usernameKey}`);
    }
    if (!authSnap.exists()) {
      throw new Error('Tên đăng nhập hoặc mật khẩu không đúng.');
    }

    const authData = authSnap.data() as { salt: string; passwordHash: string };
    const res = await fetch('/api/auth/verify-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        usernameKey,
        password,
        salt: authData.salt,
        passwordHash: authData.passwordHash,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Tên đăng nhập hoặc mật khẩu không đúng.');
    }

    let accountSnap;
    try {
      accountSnap = await getDoc(doc(db, 'playerAccounts', usernameKey));
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `playerAccounts/${usernameKey}`);
    }
    if (!accountSnap.exists()) {
      throw new Error('Không tìm thấy hồ sơ tài khoản.');
    }

    const account = accountSnap.data() as PlayerAccount;
    if (account.status === 'suspended') {
      throw new Error('Tài khoản của bạn đã bị tạm khóa bởi Quản trị.');
    }

    setPlayerSessionToken(data.token);
    setPlayerAccount(account);
    setAuthModalOpen(false);
  };

  const logoutPlayer = () => {
    setPlayerAccount(null);
    setPlayerSessionToken(null);
  };

  const refreshPlayerAccount = async () => {
    if (!playerAccount?.usernameKey) return;
    try {
      const snap = await getDoc(doc(db, 'playerAccounts', playerAccount.usernameKey));
      if (snap.exists()) {
        setPlayerAccount(snap.data() as PlayerAccount);
      }
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.GET,
        `playerAccounts/${playerAccount.usernameKey}`,
      );
    }
  };

  const openAuthModal = (tab: 'player' | 'admin' = 'player') => {
    setAuthModalTab(tab);
    setAuthModalOpen(true);
  };

  const closeAuthModal = () => setAuthModalOpen(false);

  return (
    <AuthContext.Provider
      value={{
        authReady,
        firebaseUser,
        isAdmin,
        nonAdminGmailWarning,
        playerAccount,
        playerSessionToken,
        signInAdminGoogle,
        signOutAdmin,
        registerPlayer,
        loginPlayer,
        logoutPlayer,
        refreshPlayerAccount,
        authModalOpen,
        authModalTab,
        openAuthModal,
        closeAuthModal,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
