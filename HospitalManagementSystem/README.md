# 🏥 Hospital Management System – DBMS Mini Project
**Stack:** HTML • CSS • JavaScript • Node.js • Express • MySQL
**For:** Second Year AIML Engineering – DBMS Lab

---

## 📁 Project Structure
```
HospitalManagementSystem/
├── backend/
│   ├── server.js          # Express REST API (localhost:5000)
│   ├── db.js              # MySQL connection (mysql2)
│   └── package.json
├── frontend/
│   ├── index.html         # UI (Dashboard, Patients, Doctors, Appointments, Bills, Audit)
│   ├── style.css          # Modern white-blue medical theme
│   └── script.js          # Fetch API calls + interactivity
├── database/
│   └── hospital.sql       # Tables, sample data, SP, function, trigger, cursor, transaction
└── README.md
```

---

## ⚙️ Setup Instructions (VS Code, localhost)

### 1. Install prerequisites
- **Node.js** (LTS) – https://nodejs.org
- **MySQL Server** (8.x) – https://dev.mysql.com/downloads/
- **VS Code** – https://code.visualstudio.com

### 2. Create the database
Open MySQL Workbench (or `mysql` CLI) and run the script:
```bash
mysql -u root -p < database/hospital.sql
```
This creates `hospital_db` with all tables, stored procedures, function, trigger, and cursor.

### 3. Configure DB credentials
Open `backend/db.js` and update the `password` field to match your local MySQL root password.

### 4. Install backend dependencies
Open the project folder in VS Code → open terminal:
```bash
cd backend
npm install
```

### 5. Run the server
```bash
npm start
```
You should see:
```
✅ Hospital Management API running at http://localhost:5000
```

### 6. Open the application
Visit **http://localhost:5000** in your browser.
(The Express server also serves the frontend files.)

---

## 🧠 DBMS Concepts Demonstrated

| Experiment | Concept | Where to find it |
|------------|---------|------------------|
| **Exp 7** | Normalization (1NF/2NF/3NF) – atomic columns, no partial/transitive dependencies, FK relationships | `hospital.sql` – `Patients`, `Doctors`, `Appointments`, `Bills` |
| **Exp 8** | Stored Procedure `BookAppointment` | Called by `POST /api/appointments` |
| **Exp 8** | SQL Function `CalculateGST(amount)` returning 18% GST | Used inside `GenerateBillTxn` |
| **Exp 9** | Trigger `trg_patient_delete` (BEFORE DELETE) → logs to `AuditLog` | Fires on `DELETE /api/patients/:id` |
| **Exp 9** | Cursor inside `GetTotalRevenue` procedure (loops over Bills) | `GET /api/reports/revenue` |
| **Exp 10** | Transaction `GenerateBillTxn` using `START TRANSACTION`, `SAVEPOINT`, `ROLLBACK`, `COMMIT` | `POST /api/bills` |

---

## 🔌 REST API Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET    | `/api/stats` | Dashboard totals |
| GET    | `/api/patients?search=` | List/search patients |
| POST   | `/api/patients` | Add patient |
| DELETE | `/api/patients/:id` | Delete patient (fires trigger) |
| GET/POST | `/api/doctors` | List / add doctors |
| GET/POST | `/api/appointments` | List / book (Stored Procedure) |
| GET/POST | `/api/bills` | List / generate bill (Transaction + Function) |
| GET    | `/api/reports/revenue` | Cursor demo |
| GET    | `/api/audit` | Trigger-generated audit log |

---

## ❓ Viva Questions & Answers

**Q1. What is Normalization? Which forms does your project follow?**
A. Normalization removes redundancy and update anomalies. The schema satisfies:
- **1NF**: all columns store atomic values.
- **2NF**: every non-key attribute is fully dependent on the primary key (single-column PKs used).
- **3NF**: no transitive dependencies – e.g., doctor’s specialization is stored only in `Doctors`, referenced by FK in `Appointments`.

**Q2. What is a Stored Procedure? Give an example from this project.**
A. A precompiled set of SQL statements stored in the DB and invoked by name. `BookAppointment(p_patient_id, p_doctor_id, p_date)` inserts a row in `Appointments` and returns the new `appointment_id`.

**Q3. Difference between Procedure and Function?**
A. A function **must return a value** and can be used inside SQL expressions; a procedure **may not return** and is called using `CALL`. `CalculateGST()` is a function; `BookAppointment()` is a procedure.

**Q4. What is a Trigger?**
A. A trigger is automatic code that fires on INSERT/UPDATE/DELETE. `trg_patient_delete` fires BEFORE DELETE on `Patients` and inserts into `AuditLog`, so deletions are tracked even if done manually.

**Q5. What is a Cursor?**
A. A cursor lets you iterate row-by-row through a query result inside PL/SQL. `GetTotalRevenue` opens a cursor on `Bills`, loops with `FETCH`, accumulates the total, and closes it.

**Q6. What is a Transaction? Explain COMMIT, ROLLBACK, SAVEPOINT.**
A. A transaction is a logical unit of work that must satisfy **ACID**.
- `COMMIT` makes changes permanent.
- `ROLLBACK` undoes uncommitted changes.
- `SAVEPOINT` marks a point you can roll back to without aborting the whole transaction.
Used in `GenerateBillTxn`.

**Q7. What are Primary and Foreign Keys?**
A. PK uniquely identifies each row (e.g., `patient_id`). FK enforces referential integrity between tables (e.g., `Appointments.patient_id` → `Patients.patient_id`).

**Q8. Why use stored procedures instead of plain queries in Node.js?**
A. Reusability, security (less SQL injection surface), performance (precompiled), and central business logic.

**Q9. What ACID properties does your project demonstrate?**
A. Atomicity & Consistency via transactions in `GenerateBillTxn`; Isolation via MySQL’s default REPEATABLE READ; Durability via `COMMIT`.

**Q10. Why MySQL + Node.js + Express?**
A. Lightweight, beginner-friendly stack: MySQL for relational integrity, Express for REST APIs, vanilla JS for a clean separation of frontend and backend.

---

## 🧪 How to demonstrate each concept (Viva flow)

1. Open dashboard → cards show counts (basic CRUD working).
2. **Add Patient** → record appears in table (INSERT).
3. **Add Doctor** → dropdown updates in Appointments.
4. **Book Appointment** → fires **Stored Procedure**.
5. **Generate Bill** → triggers **Transaction + SQL Function (GST)**.
6. Click **“Run Cursor: Total Revenue”** on Dashboard → calls **Cursor procedure**.
7. **Delete a Patient** → check **Audit Log** tab to see the **Trigger** in action.

---

## 🛠️ Commands Cheat Sheet
```bash
# Database
mysql -u root -p < database/hospital.sql

# Backend
cd backend
npm install
npm start         # http://localhost:5000
```

That’s it – open the browser and demo away! 🎓
