// =========================================================
// MySQL Database Connection
// Edit user/password according to your local MySQL setup
// =========================================================
const mysql = require('mysql2');

const pool = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: 'root',        // <-- change to your MySQL password
  database: 'hospital_db',
  waitForConnections: true,
  connectionLimit: 10,
  multipleStatements: false
});

// Promise wrapper for async/await support
module.exports = pool.promise();
