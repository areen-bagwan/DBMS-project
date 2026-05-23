// =========================================================
// HOSPITAL MANAGEMENT SYSTEM - Express REST API
// Runs on http://localhost:5000
// =========================================================
const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./db');

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

// Serve frontend statically from /frontend
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// ---------- Helper ----------
const handleError = (res, err) => {
  console.error(err);
  res.status(500).json({ success: false, message: err.message });
};

// =========================================================
// DASHBOARD STATS
// =========================================================
app.get('/api/stats', async (req, res) => {
  try {
    const [[p]] = await db.query('SELECT COUNT(*) AS c FROM Patients');
    const [[d]] = await db.query('SELECT COUNT(*) AS c FROM Doctors');
    const [[a]] = await db.query('SELECT COUNT(*) AS c FROM Appointments');
    const [[b]] = await db.query('SELECT COALESCE(SUM(total),0) AS revenue FROM Bills');
    res.json({
      patients: p.c, doctors: d.c, appointments: a.c, revenue: b.revenue
    });
  } catch (err) { handleError(res, err); }
});

// =========================================================
// PATIENTS - CRUD
// =========================================================
app.get('/api/patients', async (req, res) => {
  try {
    const q = req.query.search || '';
    const [rows] = await db.query(
      'SELECT * FROM Patients WHERE name LIKE ? OR phone LIKE ? ORDER BY patient_id DESC',
      [`%${q}%`, `%${q}%`]
    );
    res.json(rows);
  } catch (err) { handleError(res, err); }
});

app.post('/api/patients', async (req, res) => {
  try {
    const { name, age, gender, phone, address } = req.body;
    // Input validation
    if (!name || !age || !gender || !phone) {
      return res.status(400).json({ success: false, message: 'Missing required fields' });
    }
    const [result] = await db.query(
      'INSERT INTO Patients(name, age, gender, phone, address) VALUES (?,?,?,?,?)',
      [name, age, gender, phone, address || '']
    );
    res.json({ success: true, patient_id: result.insertId });
  } catch (err) { handleError(res, err); }
});

app.delete('/api/patients/:id', async (req, res) => {
  try {
    // Trigger trg_patient_delete will auto-log this in AuditLog
    await db.query('DELETE FROM Patients WHERE patient_id = ?', [req.params.id]);
    res.json({ success: true, message: 'Patient deleted (audit logged via trigger)' });
  } catch (err) { handleError(res, err); }
});

// =========================================================
// DOCTORS - CRUD
// =========================================================
app.get('/api/doctors', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM Doctors ORDER BY doctor_id DESC');
    res.json(rows);
  } catch (err) { handleError(res, err); }
});

app.post('/api/doctors', async (req, res) => {
  try {
    const { name, specialization, phone, fees } = req.body;
    if (!name || !specialization || !phone || fees == null) {
      return res.status(400).json({ success: false, message: 'Missing required fields' });
    }
    const [result] = await db.query(
      'INSERT INTO Doctors(name, specialization, phone, fees) VALUES (?,?,?,?)',
      [name, specialization, phone, fees]
    );
    res.json({ success: true, doctor_id: result.insertId });
  } catch (err) { handleError(res, err); }
});

// =========================================================
// APPOINTMENTS - uses STORED PROCEDURE BookAppointment
// =========================================================
app.get('/api/appointments', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT a.appointment_id, a.appointment_date, a.status,
             p.name AS patient_name, d.name AS doctor_name, d.specialization
      FROM Appointments a
      JOIN Patients p ON a.patient_id = p.patient_id
      JOIN Doctors d  ON a.doctor_id  = d.doctor_id
      ORDER BY a.appointment_id DESC
    `);
    res.json(rows);
  } catch (err) { handleError(res, err); }
});

app.post('/api/appointments', async (req, res) => {
  try {
    const { patient_id, doctor_id, appointment_date } = req.body;
    if (!patient_id || !doctor_id || !appointment_date) {
      return res.status(400).json({ success: false, message: 'Missing required fields' });
    }
    // Call stored procedure
    const [rows] = await db.query('CALL BookAppointment(?, ?, ?)',
      [patient_id, doctor_id, appointment_date]);
    res.json({ success: true, result: rows[0][0] });
  } catch (err) { handleError(res, err); }
});

// =========================================================
// BILLS - uses TRANSACTION procedure (COMMIT/ROLLBACK/SAVEPOINT)
// GST is computed by SQL FUNCTION CalculateGST
// =========================================================
app.get('/api/bills', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT b.bill_id, b.amount, b.gst, b.total, b.bill_date,
             p.name AS patient_name
      FROM Bills b
      JOIN Patients p ON b.patient_id = p.patient_id
      ORDER BY b.bill_id DESC
    `);
    res.json(rows);
  } catch (err) { handleError(res, err); }
});

app.post('/api/bills', async (req, res) => {
  try {
    const { patient_id, amount } = req.body;
    if (!patient_id || amount == null) {
      return res.status(400).json({ success: false, message: 'Missing required fields' });
    }
    const [rows] = await db.query('CALL GenerateBillTxn(?, ?)', [patient_id, amount]);
    res.json({ success: true, result: rows[0][0] });
  } catch (err) { handleError(res, err); }
});

// =========================================================
// REPORTS - uses CURSOR procedure GetTotalRevenue
// =========================================================
app.get('/api/reports/revenue', async (req, res) => {
  try {
    await db.query('CALL GetTotalRevenue(@rev)');
    const [[row]] = await db.query('SELECT @rev AS total_revenue');
    res.json({ total_revenue: row.total_revenue || 0 });
  } catch (err) { handleError(res, err); }
});

// =========================================================
// AUDIT LOG - read trigger results
// =========================================================
app.get('/api/audit', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM AuditLog ORDER BY log_id DESC LIMIT 50');
    res.json(rows);
  } catch (err) { handleError(res, err); }
});

// =========================================================
app.listen(PORT, () => {
  console.log(`✅ Hospital Management API running at http://localhost:${PORT}`);
  console.log(`✅ Open the frontend at http://localhost:${PORT}`);
});
