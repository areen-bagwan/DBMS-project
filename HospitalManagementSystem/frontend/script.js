// ==========================================
// Hospital Management System - Frontend JS
// Communicates with backend via fetch API
// ==========================================
const API = 'http://localhost:5000/api';

// ---------- Tab Navigation ----------
document.querySelectorAll('.nav-link').forEach(link => {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    const tab = link.dataset.tab;
    document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    link.classList.add('active');
    document.getElementById(tab).classList.add('active');
  });
});

// ---------- Notification ----------
function notify(msg, type = 'success') {
  const n = document.getElementById('notification');
  n.textContent = msg;
  n.className = `notification show ${type}`;
  setTimeout(() => n.className = 'notification', 2800);
}

// ---------- Generic fetch helper ----------
async function api(url, options = {}) {
  const res = await fetch(API + url, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}

// ===================== DASHBOARD =====================
async function loadStats() {
  try {
    const s = await api('/stats');
    document.getElementById('stat-patients').textContent     = s.patients;
    document.getElementById('stat-doctors').textContent      = s.doctors;
    document.getElementById('stat-appointments').textContent = s.appointments;
    document.getElementById('stat-revenue').textContent      = Number(s.revenue).toFixed(2);
  } catch (e) { notify(e.message, 'error'); }
}

async function loadRevenueCursor() {
  try {
    const r = await api('/reports/revenue');
    notify('Cursor result – Total Revenue: ₹' + Number(r.total_revenue).toFixed(2));
  } catch (e) { notify(e.message, 'error'); }
}

// ===================== PATIENTS =====================
async function loadPatients(search = '') {
  try {
    const list = await api('/patients?search=' + encodeURIComponent(search));
    const tbody = document.getElementById('patientTable');
    tbody.innerHTML = list.map(p => `
      <tr>
        <td>${p.patient_id}</td><td>${p.name}</td><td>${p.age}</td>
        <td>${p.gender}</td><td>${p.phone}</td><td>${p.address || '-'}</td>
        <td><button class="btn danger" onclick="deletePatient(${p.patient_id})">Delete</button></td>
      </tr>`).join('');
    // refresh patient dropdowns
    const opts = list.map(p => `<option value="${p.patient_id}">${p.name}</option>`).join('');
    document.getElementById('apptPatient').innerHTML = '<option value="">Select Patient</option>' + opts;
    document.getElementById('billPatient').innerHTML = '<option value="">Select Patient</option>' + opts;
  } catch (e) { notify(e.message, 'error'); }
}

document.getElementById('patientForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target));
  try {
    await api('/patients', { method: 'POST', body: JSON.stringify(data) });
    notify('Patient added successfully');
    e.target.reset();
    loadPatients(); loadStats();
  } catch (err) { notify(err.message, 'error'); }
});

async function deletePatient(id) {
  if (!confirm('Delete this patient? (will be logged via trigger)')) return;
  try {
    await api('/patients/' + id, { method: 'DELETE' });
    notify('Patient deleted (audit logged)');
    loadPatients(); loadStats(); loadAudit();
  } catch (e) { notify(e.message, 'error'); }
}

document.getElementById('searchPatient').addEventListener('input', (e) => {
  loadPatients(e.target.value);
});

// ===================== DOCTORS =====================
async function loadDoctors() {
  try {
    const list = await api('/doctors');
    document.getElementById('doctorTable').innerHTML = list.map(d => `
      <tr><td>${d.doctor_id}</td><td>${d.name}</td><td>${d.specialization}</td>
          <td>${d.phone}</td><td>${Number(d.fees).toFixed(2)}</td></tr>`).join('');
    const opts = list.map(d => `<option value="${d.doctor_id}">${d.name} (${d.specialization})</option>`).join('');
    document.getElementById('apptDoctor').innerHTML = '<option value="">Select Doctor</option>' + opts;
  } catch (e) { notify(e.message, 'error'); }
}

document.getElementById('doctorForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target));
  try {
    await api('/doctors', { method: 'POST', body: JSON.stringify(data) });
    notify('Doctor added successfully');
    e.target.reset();
    loadDoctors(); loadStats();
  } catch (err) { notify(err.message, 'error'); }
});

// ===================== APPOINTMENTS =====================
async function loadAppointments() {
  try {
    const list = await api('/appointments');
    document.getElementById('appointmentTable').innerHTML = list.map(a => `
      <tr><td>${a.appointment_id}</td><td>${a.patient_name}</td>
          <td>${a.doctor_name}</td><td>${a.specialization}</td>
          <td>${a.appointment_date.split('T')[0]}</td><td>${a.status}</td></tr>`).join('');
  } catch (e) { notify(e.message, 'error'); }
}

document.getElementById('appointmentForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target));
  try {
    await api('/appointments', { method: 'POST', body: JSON.stringify(data) });
    notify('Appointment booked via Stored Procedure');
    e.target.reset();
    loadAppointments(); loadStats();
  } catch (err) { notify(err.message, 'error'); }
});

// ===================== BILLS =====================
async function loadBills() {
  try {
    const list = await api('/bills');
    document.getElementById('billTable').innerHTML = list.map(b => `
      <tr><td>${b.bill_id}</td><td>${b.patient_name}</td>
          <td>${Number(b.amount).toFixed(2)}</td>
          <td>${Number(b.gst).toFixed(2)}</td>
          <td>${Number(b.total).toFixed(2)}</td>
          <td>${new Date(b.bill_date).toLocaleString()}</td></tr>`).join('');
  } catch (e) { notify(e.message, 'error'); }
}

document.getElementById('billForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target));
  try {
    const r = await api('/bills', { method: 'POST', body: JSON.stringify(data) });
    notify(`Bill generated. GST: ₹${r.result.gst}, Total: ₹${r.result.total}`);
    e.target.reset();
    loadBills(); loadStats();
  } catch (err) { notify(err.message, 'error'); }
});

// ===================== AUDIT LOG =====================
async function loadAudit() {
  try {
    const list = await api('/audit');
    document.getElementById('auditTable').innerHTML = list.map(a => `
      <tr><td>${a.log_id}</td><td>${a.action}</td>
          <td>${a.patient_id}</td><td>${a.patient_name}</td>
          <td>${new Date(a.log_time).toLocaleString()}</td></tr>`).join('') ||
      '<tr><td colspan="5" style="text-align:center;color:#888">No audit entries yet. Delete a patient to test the trigger.</td></tr>';
  } catch (e) { notify(e.message, 'error'); }
}

// ===================== INIT =====================
window.addEventListener('DOMContentLoaded', () => {
  loadStats();
  loadPatients();
  loadDoctors();
  loadAppointments();
  loadBills();
  loadAudit();
});
