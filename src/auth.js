import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "./firebase";

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      setUser(u || null);
      setProfile(null);

      if (u) {
        const ref = doc(db, "users", u.uid);
        const snap = await getDoc(ref);
        if (snap.exists()) setProfile(snap.data());
        else {
          const data = { role: "team", createdAt: serverTimestamp() };
          await setDoc(ref, data, { merge: true });
          setProfile({ role: "team" });
        }
      }
      setLoading(false);
    });
  }, []);

  const api = useMemo(() => ({
    user,
    profile,
    loading,
    async login(email, password) { await signInWithEmailAndPassword(auth, email, password); },
    async register(email, password) {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await setDoc(doc(db, "users", cred.user.uid), { role: "team", createdAt: serverTimestamp() }, { merge: true });
    },
    async logout() { await signOut(auth); },
  }), [user, profile, loading]);

  return <AuthCtx.Provider value={api}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
