import React, { useMemo, useState } from "react";
import { I } from "./ui";
import { PAYMENT_PLANS } from "./data";
import { doc, serverTimestamp, updateDoc } from "firebase/firestore";
import { db } from "./firebase";

export default function PaymentsView({ clients, payments, onRefresh }) {
  const [filter, setFilter] = useState("all");
  const [selectedPayment, setSelectedPayment] = useState(null);

  const toDate = (iso) => {
    if (!iso) return null;
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, m - 1, d);
  };

  const getPaymentStatus = (payment) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const nextPayment = toDate(payment.nextPaymentDate);
    const daysDiff = nextPayment ? Math.floor((nextPayment - today) / 86400000) : null;

    const isPaid = payment.status === "paid";
    const isOverdue = payment.status === "overdue" || (!isPaid && nextPayment && daysDiff < 0);
    const isUpcoming = !isPaid && !isOverdue && nextPayment && daysDiff >= 0 && daysDiff <= 10;
    const isPending = !isPaid && !isOverdue && !isUpcoming;

    if (isOverdue) {
      const d = daysDiff === null ? 0 : Math.abs(daysDiff);
      return { status: "overdue", label: "Vencido", color: "#ef4444", days: d, message: d ? `Vencido hace ${d} días` : "Vencido" };
    }
    if (isUpcoming) return { status: "upcoming", label: "Próximo", color: "#3b82f6", days: daysDiff, message: `Vence en ${daysDiff} días` };
    if (isPending) {
      if (daysDiff !== null && daysDiff > 10) return { status: "pending", label: "Pendiente", color: "#f59e0b", days: daysDiff, message: `Vence en ${daysDiff} días` };
      return { status: "pending", label: "Pendiente", color: "#f59e0b", days: daysDiff ?? 0, message: "Pendiente" };
    }
    return { status: "paid", label: "Pagado", color: "#22c55e", days: daysDiff ?? 0, message: daysDiff !== null ? `Próximo pago en ${daysDiff} días` : "Pagado" };
  };

  const matchesFilter = (p) => (filter === "all" ? true : getPaymentStatus(p).status === filter);

  const sortByAttention = (a, b) => {
    const rank = (p) => {
      const s = getPaymentStatus(p).status;
      if (s === "overdue") return 0;
      if (s === "pending") return 1;
      if (s === "upcoming") return 2;
      return 3;
    };
    const ra = rank(a), rb = rank(b);
    if (ra !== rb) return ra - rb;

    const sa = getPaymentStatus(a).status;
    const sb = getPaymentStatus(b).status;
    const da = getPaymentStatus(a).days ?? 0;
    const dbb = getPaymentStatus(b).days ?? 0;

    if (sa === "overdue" && sb === "overdue") return dbb - da;
    return da - dbb;
  };

  const filtered = useMemo(() => payments.filter(matchesFilter).slice().sort(sortByAttention), [payments, filter]);

  const sumAmount = (arr) => arr.reduce((sum, p) => sum + (Number(p.monthlyAmount) || 0), 0);

  const paymentsBy = useMemo(() => ({
    paid: payments.filter(p => getPaymentStatus(p).status === "paid"),
    pending: payments.filter(p => getPaymentStatus(p).status === "pending"),
    upcoming: payments.filter(p => getPaymentStatus(p).status === "upcoming"),
    overdue: payments.filter(p => getPaymentStatus(p).status === "overdue"),
  }), [payments]);

  const stats = useMemo(() => ({
    total: sumAmount(payments),
    paid: sumAmount(paymentsBy.paid),
    pending: sumAmount(paymentsBy.pending),
    overdue: sumAmount(paymentsBy.overdue),
  }), [payments, paymentsBy]);

  const markAsPaid = async (paymentId) => {
    const todayIso = new Date().toISOString().split("T")[0];
    const p = payments.find(x => x.id === paymentId);
    if (!p) return;

    const currentNext = toDate(p.nextPaymentDate) || toDate(todayIso) || new Date();
    const nextMonth = new Date(currentNext.getFullYear(), currentNext.getMonth() + 1, p.billingDay);
    const nextIso = nextMonth.toISOString().split("T")[0];

    await updateDoc(doc(db, "payments", paymentId), {
      status: "paid",
      lastPaymentDate: todayIso,
      nextPaymentDate: nextIso,
      updatedAt: serverTimestamp(),
    });

    setSelectedPayment(null);
    onRefresh?.();
  };

  const sendReminder = (payment) => {
    const client = clients.find(c => c.id === payment.clientId);
    if (!client) return;
    alert(
      `Recordatorio (demo)\n\nPara: ${client.name} (${client.email})\nPlan: ${PAYMENT_PLANS[payment.plan]?.name || payment.plan}\nMonto: $${payment.monthlyAmount} ${payment.currency}`
    );
  };

  return (
    <div>
      {selectedPayment && (() => {
        const client = clients.find(c => c.id === selectedPayment.clientId);
        const plan = PAYMENT_PLANS[selectedPayment.plan];
        const statusInfo = getPaymentStatus(selectedPayment);
        if (!client) return null;

        return (
          <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.5)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:300, backdropFilter:"blur(4px)" }}>
            <div style={{ background:"#fff", borderRadius:16, width:700, maxWidth:"92vw", maxHeight:"90vh", overflowY:"auto", boxShadow:"0 24px 48px rgba(0,0,0,0.2)" }}>
              <div style={{ padding:"24px 28px", borderBottom:"1px solid #eef0f4", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                <div>
                  <h2 style={{ margin:0, fontSize:20, fontWeight:700, color:"#1e1e2e" }}>{client.name}</h2>
                  <p style={{ margin:"4px 0 0", fontSize:13, color:"#6b7280" }}>
                    {plan?.name || "Plan"} · ${selectedPayment.monthlyAmount} {selectedPayment.currency}/mes
                  </p>
                </div>
                <button onClick={()=>setSelectedPayment(null)} style={{ background:"#f3f4f6", border:"none", borderRadius:8, width:32, height:32, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", color:"#6b7280" }}>
                  <I name="x" size={16}/>
                </button>
              </div>

              <div style={{ padding:"24px 28px", background:statusInfo.color+"10", borderBottom:"1px solid #eef0f4" }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
                  <div>
                    <div style={{ fontSize:12, color:"#6b7280", fontWeight:600, marginBottom:4 }}>ESTADO DEL PAGO</div>
                    <div style={{ fontSize:24, fontWeight:700, color:statusInfo.color }}>{statusInfo.label}</div>
                  </div>
                  <div style={{ textAlign:"right" }}>
                    <div style={{ fontSize:12, color:"#6b7280", fontWeight:600, marginBottom:4 }}>PRÓXIMO PAGO</div>
                    <div style={{ fontSize:18, fontWeight:700, color:"#1e1e2e" }}>{selectedPayment.nextPaymentDate}</div>
                  </div>
                </div>
                <div style={{ fontSize:14, color:statusInfo.color, fontWeight:600, background:"#fff", padding:"10px 14px", borderRadius:8 }}>
                  {statusInfo.message}
                </div>
              </div>

              <div style={{ padding:"20px 28px", borderTop:"1px solid #eef0f4", display:"flex", gap:12 }}>
                {(getPaymentStatus(selectedPayment).status === "pending" || getPaymentStatus(selectedPayment).status === "overdue") && (
                  <>
                    <button onClick={()=>sendReminder(selectedPayment)} style={{ flex:1, padding:"10px 0", borderRadius:9, border:"1.5px solid #e2e4e9", background:"#fff", color:"#6b7280", fontWeight:600, fontSize:13, cursor:"pointer" }}>
                      Enviar recordatorio
                    </button>
                    <button onClick={()=>markAsPaid(selectedPayment.id)} style={{ flex:1, padding:"10px 0", borderRadius:9, border:"none", background:"linear-gradient(135deg,#22c55e,#16a34a)", color:"#fff", fontWeight:600, fontSize:13, cursor:"pointer" }}>
                      Marcar como pagado
                    </button>
                  </>
                )}
                {getPaymentStatus(selectedPayment).status === "paid" && (
                  <button onClick={()=>setSelectedPayment(null)} style={{ flex:1, padding:"10px 0", borderRadius:9, border:"none", background:"#f3f4f6", color:"#6b7280", fontWeight:600, fontSize:13, cursor:"pointer" }}>
                    Cerrar
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:24 }}>
        <div>
          <h2 style={{ margin:0, fontSize:18, fontWeight:700, color:"#1e1e2e" }}>Gestión de Pagos</h2>
          <p style={{ margin:"4px 0 0", fontSize:13, color:"#6b7280" }}>Tracking financiero de clientes</p>
        </div>
        <div style={{ display:"flex", gap:12 }}>
          <select
            value={filter}
            onChange={e=>setFilter(e.target.value)}
            style={{ background:"#fff", border:"1px solid #e2e4e9", borderRadius:8, padding:"8px 12px", fontSize:13, color:"#374151", outline:"none", fontFamily:"inherit" }}
          >
            <option value="all">Todos los estados</option>
            <option value="paid">Pagados</option>
            <option value="upcoming">Próximos (10 días)</option>
            <option value="pending">Pendientes</option>
            <option value="overdue">Vencidos</option>
          </select>
        </div>
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:14, marginBottom:28 }}>
        {[
          { label:"Ingresos mensuales", val:`$${stats.total.toLocaleString()}`, color:"#7c5cfc", icon:"dollar", desc:"Total esperado" },
          { label:"Pagos confirmados", val:`$${stats.paid.toLocaleString()}`, color:"#22c55e", icon:"check", desc:`${paymentsBy.paid.length} clientes` },
          { label:"Pendientes de cobro", val:`$${stats.pending.toLocaleString()}`, color:"#f59e0b", icon:"clock", desc:`${paymentsBy.pending.length} clientes` },
          { label:"Pagos vencidos", val:`$${stats.overdue.toLocaleString()}`, color:"#ef4444", icon:"x", desc:`${paymentsBy.overdue.length} clientes` },
        ].map((s,i)=>(
          <div key={i} style={{ background:"#fff", border:"1px solid #eef0f4", borderRadius:12, padding:"18px 20px", position:"relative", overflow:"hidden" }}>
            <div style={{ position:"absolute", top:-12, right:-12, width:60, height:60, borderRadius:"50%", background:s.color+"15" }}/>
            <div style={{ position:"relative" }}>
              <div style={{ width:30, height:30, borderRadius:10, display:"flex", alignItems:"center", justifyContent:"center", background:s.color+"12", marginBottom:10 }}>
                <I name={s.icon} size={16} stroke={s.color}/>
              </div>
              <div style={{ fontSize:11, fontWeight:600, color:"#9ca3af", textTransform:"uppercase", letterSpacing:"0.5px", marginBottom:6 }}>{s.label}</div>
              <div style={{ fontSize:26, fontWeight:700, color:s.color, marginBottom:4, lineHeight:1 }}>{s.val}</div>
              <div style={{ fontSize:11, color:"#6b7280" }}>{s.desc}</div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ background:"#fff", border:"1px solid #eef0f4", borderRadius:14, overflow:"hidden" }}>
        <div style={{ display:"grid", gridTemplateColumns:"2fr 1.5fr 1fr 1fr 1.5fr 0.8fr", gap:12, padding:"16px 20px", background:"#f9fafb", borderBottom:"2px solid #eef0f4", fontSize:11, fontWeight:700, color:"#6b7280", textTransform:"uppercase", letterSpacing:"0.5px" }}>
          <div>Cliente</div>
          <div>Plan</div>
          <div>Monto</div>
          <div>Estado</div>
          <div>Próximo pago</div>
          <div>Acción</div>
        </div>

        {filtered.length === 0 && (
          <div style={{ padding:"40px 20px", textAlign:"center", color:"#9ca3af", fontSize:13 }}>
            No hay pagos que coincidan con el filtro seleccionado
          </div>
        )}

        {filtered.map((payment, idx) => {
          const client = clients.find(c => c.id === payment.clientId);
          const plan = PAYMENT_PLANS[payment.plan];
          const statusInfo = getPaymentStatus(payment);
          if (!client) return null;

          return (
            <div
              key={payment.id}
              style={{ display:"grid", gridTemplateColumns:"2fr 1.5fr 1fr 1fr 1.5fr 0.8fr", gap:12, padding:"16px 20px", borderBottom: idx < filtered.length-1 ? "1px solid #f3f4f6" : "none", alignItems:"center", transition:"background .15s" }}
              onMouseEnter={e=>e.currentTarget.style.background="#fafafa"}
              onMouseLeave={e=>e.currentTarget.style.background="#fff"}
            >
              <div>
                <div style={{ fontSize:14, fontWeight:600, color:"#1e1e2e", marginBottom:2 }}>{client.name}</div>
                <div style={{ fontSize:11, color:"#9ca3af" }}>{client.industry}</div>
              </div>

              <div>
                <div style={{ fontSize:13, fontWeight:600, color:"#7c5cfc", background:"#ede9fe", padding:"4px 10px", borderRadius:6, display:"inline-block" }}>
                  {plan?.name || "Plan"}
                </div>
              </div>

              <div>
                <div style={{ fontSize:16, fontWeight:700, color:"#1e1e2e" }}>${payment.monthlyAmount}</div>
                <div style={{ fontSize:10, color:"#9ca3af" }}>{payment.currency}/mes</div>
              </div>

              <div>
                <div style={{ fontSize:11, fontWeight:600, padding:"5px 12px", borderRadius:20, display:"inline-block", background:statusInfo.color+"15", color:statusInfo.color }}>
                  {statusInfo.label}
                </div>
                <div style={{ fontSize:10, color:statusInfo.color, marginTop:4, fontWeight:600 }}>
                  {statusInfo.message}
                </div>
              </div>

              <div>
                <div style={{ fontSize:13, fontWeight:600, color:"#1e1e2e" }}>{payment.nextPaymentDate}</div>
                <div style={{ fontSize:10, color:"#9ca3af" }}>Día {payment.billingDay} c/mes</div>
              </div>

              <div>
                <button onClick={()=>setSelectedPayment(payment)} style={{ background:"#dbeafe", border:"none", borderRadius:7, padding:"6px 12px", cursor:"pointer", color:"#1e40af", fontSize:11, fontWeight:600 }}>
                  Ver
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
