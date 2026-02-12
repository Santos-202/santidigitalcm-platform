# EAPY Firebase Platform (base)

## 1) Crear proyecto Firebase
- Firebase Console -> Add project
- Authentication -> Sign-in method -> habilitá Email/Password
- Firestore Database -> Create database
- (Opcional) Storage

## 2) Variables de entorno
- Copiá `.env.example` a `.env`
- Pegá tu config (Project settings -> Web app)

## 3) Instalar y correr
```bash
npm install
npm run dev
```

## 4) Deploy (Vercel)
- Build: `npm run build`
- Output: `dist`
- Variables en Vercel: cargá `VITE_FIREBASE_*`

## Colecciones Firestore
- users/{uid}: { role: "admin" | "team" | "client", clientId?: string }
- clients/{id}: { name, email, industry, createdAt }
- payments/{id}: { clientId, plan, monthlyAmount, currency, billingDay, nextPaymentDate, lastPaymentDate, status, invoiceNumber, notes, updatedAt }

La UI trae botón "Cargar datos demo" para sembrar Firestore.
