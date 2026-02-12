import React, { useEffect, useState } from "react";
import { AuthProvider, useAuth } from "./auth";
import Login from "./Login";
import PaymentsView from "./PaymentsView";
import { loadAll, seedDemo } from "./data";
import { I } from "./ui";

function Shell() {
  const { user, profile, loading, logout } = useAuth();
  const [clients, setClients] = useState([]);
  const [payments, setPayments] = useState([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const refresh = async () => {
    setErr("");
    try {
      const { clients, payments } = await loadAll();
      setClients(clients);
      setPayments(payments);
    } catch (e) {
      setErr(e?.message || "No se pudo cargar Firestore");
    }
  };

  useEffect(() => {
    if (!user) return;
    refresh();
  }, [user]);

  if (loading) return <div style={{ padding:24, fontFamily:"system-ui" }}>Cargando…</div>;
  if (!user) return <Login />;

  const role = profile?.role || "team";

  const seed = async () => {
    setBusy(true);
    try {
      await seedDemo();
      await refresh();
    } catch (e) {
      setErr(e?.message || "No se pudo sembrar");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ minHeight:"100vh", background:"#0b0b12", padding:24 }}>
      <div style={{ maxWidth:1100, margin:"0 auto" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
          <div style={{ color:"#fff" }}>
            <div style={{ fontSize:14, opacity:0.85 }}>Plataforma (Firebase)</div>
            <div style={{ fontSize:22, fontWeight:900 }}>Gestión de Pagos</div>
          </div>

          <div style={{ display:"flex", gap:10, alignItems:"center" }}>
            <div style={{ color:"#c7c9d1", fontSize:12, display:"flex", alignItems:"center", gap:8, background:"rgba(255,255,255,0.06)", padding:"8px 10px", borderRadius:12 }}>
              <I name="user" size={14} stroke="#c7c9d1" />
              {user.email} · {role}
            </div>
            <button onClick={seed} disabled={busy} style={{ border:"none", borderRadius:12, padding:"10px 12px", cursor:"pointer", background:"rgba(255,255,255,0.08)", color:"#fff", fontWeight:800 }}>
              {busy ? "Cargando…" : "Cargar datos demo"}
            </button>
            <button onClick={logout} style={{ border:"none", borderRadius:12, padding:"10px 12px", cursor:"pointer", background:"rgba(255,255,255,0.08)", color:"#fff", fontWeight:800, display:"flex", alignItems:"center", gap:8 }}>
              <I name="log-out" size={14} stroke="#fff" /> Salir
            </button>
          </div>
        </div>

        {err && (
          <div style={{ background:"#fee2e2", color:"#991b1b", padding:"10px 12px", borderRadius:12, marginBottom:12 }}>
            {err}
          </div>
        )}

        <div style={{ background:"#fff", borderRadius:18, padding:18 }}>
          <PaymentsView clients={clients} payments={payments} onRefresh={refresh} />
        </div>

        <div style={{ color:"#9ca3af", fontSize:12, marginTop:12, lineHeight:1.4 }}>
          Tip: roles en <code>users/{user.uid}.role</code>. Para portal cliente: agregá <code>users/{uid}.clientId</code> y filtramos por ese clientId.
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Shell />
    </AuthProvider>
  );
}
