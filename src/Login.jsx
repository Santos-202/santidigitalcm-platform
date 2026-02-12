import React, { useState } from "react";
import { useAuth } from "./auth";

export default function Login() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [err, setErr] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    try {
      if (mode === "login") await login(email, pass);
      else await register(email, pass);
    } catch (e2) {
      setErr(e2?.message || "Error");
    }
  };

  return (
    <div style={{ minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center", background:"#0b0b12" }}>
      <div style={{ width:420, maxWidth:"92vw", background:"#fff", borderRadius:16, padding:"22px 22px", boxShadow:"0 28px 56px rgba(0,0,0,0.35)" }}>
        <h2 style={{ margin:"0 0 6px", fontSize:18, fontWeight:800, color:"#1e1e2e" }}>Acceso</h2>
        <p style={{ margin:"0 0 16px", fontSize:13, color:"#6b7280" }}>
          {mode === "login" ? "Ingresá con tu usuario." : "Creá un usuario (demo)."}
        </p>

        <form onSubmit={submit}>
          <label style={{ display:"block", fontSize:11, fontWeight:700, color:"#6b7280", marginBottom:6 }}>Email</label>
          <input value={email} onChange={e=>setEmail(e.target.value)} type="email" required
            style={{ width:"100%", padding:"10px 12px", borderRadius:10, border:"1px solid #e5e7eb", outline:"none", marginBottom:12 }} />
          <label style={{ display:"block", fontSize:11, fontWeight:700, color:"#6b7280", marginBottom:6 }}>Contraseña</label>
          <input value={pass} onChange={e=>setPass(e.target.value)} type="password" required
            style={{ width:"100%", padding:"10px 12px", borderRadius:10, border:"1px solid #e5e7eb", outline:"none", marginBottom:12 }} />

          {err && <div style={{ background:"#fee2e2", color:"#991b1b", padding:"10px 12px", borderRadius:10, fontSize:12, marginBottom:12 }}>{err}</div>}

          <button type="submit" style={{ width:"100%", padding:"10px 12px", borderRadius:10, border:"none", background:"linear-gradient(135deg,#7c5cfc,#5b3cf0)", color:"#fff", fontWeight:800, cursor:"pointer" }}>
            {mode === "login" ? "Ingresar" : "Crear usuario"}
          </button>

          <div style={{ display:"flex", justifyContent:"space-between", marginTop:12, fontSize:12 }}>
            <button type="button" onClick={()=>setMode(mode==="login" ? "register" : "login")} style={{ border:"none", background:"transparent", color:"#6b7280", cursor:"pointer", padding:0 }}>
              {mode === "login" ? "Crear cuenta" : "Ya tengo cuenta"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
