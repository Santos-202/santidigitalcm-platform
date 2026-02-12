import { collection, doc, getDocs, query, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase";

export const PAYMENT_PLANS = {
  basic: { name: "Plan Básico", price: 250, features: ["Contenido base", "Soporte"] },
  pro: { name: "Plan Pro", price: 450, features: ["Todo el básico", "Reels + Portada", "Asesoría"] },
  premium: { name: "Plan Premium", price: 800, features: ["Full equipo", "Prioridad", "Extras"] },
};

export async function seedDemo() {
  const clients = [
    { id: "c_001", name: "Cafeteros", email: "cafeteros@demo.com", industry: "Gastronomía" },
    { id: "c_002", name: "Pancitos", email: "pancitos@demo.com", industry: "Panadería" },
    { id: "c_003", name: "Costa Brava", email: "costabrava@demo.com", industry: "Eventos" },
  ];

  const payments = [
    { id: "p_001", clientId: "c_001", plan: "pro", monthlyAmount: 450, currency: "USD", billingDay: 10, nextPaymentDate: nextIsoFromToday(6), lastPaymentDate: isoTodayMinus(24), status: "pending", invoiceNumber: "INV-2026-021", notes: "" },
    { id: "p_002", clientId: "c_002", plan: "basic", monthlyAmount: 250, currency: "USD", billingDay: 5, nextPaymentDate: nextIsoFromToday(-4), lastPaymentDate: isoTodayMinus(35), status: "overdue", invoiceNumber: "INV-2026-018", notes: "Llamar y ofrecer débito" },
    { id: "p_003", clientId: "c_003", plan: "premium", monthlyAmount: 800, currency: "USD", billingDay: 15, nextPaymentDate: nextIsoFromToday(18), lastPaymentDate: isoTodayMinus(12), status: "paid", invoiceNumber: "INV-2026-020", notes: "" },
  ];

  for (const c of clients) {
    await setDoc(doc(db, "clients", c.id), { ...c, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }, { merge: true });
  }
  for (const p of payments) {
    await setDoc(doc(db, "payments", p.id), { ...p, updatedAt: serverTimestamp() }, { merge: true });
  }
}

export async function loadAll() {
  const clientsSnap = await getDocs(query(collection(db, "clients")));
  const paymentsSnap = await getDocs(query(collection(db, "payments")));
  const clients = clientsSnap.docs.map(d => ({ id: d.id, ...d.data() }));
  const payments = paymentsSnap.docs.map(d => ({ id: d.id, ...d.data() }));
  return { clients, payments };
}

function pad2(n){ return String(n).padStart(2,"0"); }
function iso(d){
  const y=d.getFullYear(), m=pad2(d.getMonth()+1), dd=pad2(d.getDate());
  return `${y}-${m}-${dd}`;
}
function nextIsoFromToday(deltaDays){
  const d = new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate()+deltaDays);
  return iso(d);
}
function isoTodayMinus(days){
  const d = new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate()-days);
  return iso(d);
}
