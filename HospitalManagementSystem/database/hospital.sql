-- =========================================================
-- HOSPITAL MANAGEMENT SYSTEM - MySQL Database Script
-- Second Year AIML - DBMS Mini Project
-- Covers: Normalization, Stored Procedures, Functions,
--         Triggers, Cursors, Transactions (COMMIT/ROLLBACK/SAVEPOINT)
-- =========================================================

DROP DATABASE IF EXISTS hospital_db;
CREATE DATABASE hospital_db;
USE hospital_db;

-- ---------------------------------------------------------
-- 1. PATIENTS TABLE  (1NF, 2NF, 3NF compliant)
-- ---------------------------------------------------------
CREATE TABLE Patients (
    patient_id   INT AUTO_INCREMENT PRIMARY KEY,
    name         VARCHAR(100) NOT NULL,
    age          INT NOT NULL CHECK (age > 0 AND age < 130),
    gender       ENUM('Male','Female','Other') NOT NULL,
    phone        VARCHAR(15) NOT NULL UNIQUE,
    address      VARCHAR(255),
    created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------
-- 2. DOCTORS TABLE
-- ---------------------------------------------------------
CREATE TABLE Doctors (
    doctor_id     INT AUTO_INCREMENT PRIMARY KEY,
    name          VARCHAR(100) NOT NULL,
    specialization VARCHAR(100) NOT NULL,
    phone         VARCHAR(15) NOT NULL UNIQUE,
    fees          DECIMAL(10,2) NOT NULL CHECK (fees >= 0)
);

-- ---------------------------------------------------------
-- 3. APPOINTMENTS TABLE (Foreign Keys -> Patients, Doctors)
-- ---------------------------------------------------------
CREATE TABLE Appointments (
    appointment_id   INT AUTO_INCREMENT PRIMARY KEY,
    patient_id       INT NOT NULL,
    doctor_id        INT NOT NULL,
    appointment_date DATE NOT NULL,
    status           ENUM('Scheduled','Completed','Cancelled') DEFAULT 'Scheduled',
    FOREIGN KEY (patient_id) REFERENCES Patients(patient_id) ON DELETE CASCADE,
    FOREIGN KEY (doctor_id)  REFERENCES Doctors(doctor_id)   ON DELETE CASCADE
);

-- ---------------------------------------------------------
-- 4. BILLS TABLE
-- ---------------------------------------------------------
CREATE TABLE Bills (
    bill_id      INT AUTO_INCREMENT PRIMARY KEY,
    patient_id   INT NOT NULL,
    amount       DECIMAL(10,2) NOT NULL CHECK (amount >= 0),
    gst          DECIMAL(10,2) DEFAULT 0,
    total        DECIMAL(10,2) DEFAULT 0,
    bill_date    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (patient_id) REFERENCES Patients(patient_id) ON DELETE CASCADE
);

-- ---------------------------------------------------------
-- 5. AUDIT LOG TABLE (for Trigger demonstration)
-- ---------------------------------------------------------
CREATE TABLE AuditLog (
    log_id     INT AUTO_INCREMENT PRIMARY KEY,
    action     VARCHAR(100),
    patient_id INT,
    patient_name VARCHAR(100),
    log_time   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =========================================================
-- SAMPLE DATA
-- =========================================================
INSERT INTO Patients (name, age, gender, phone, address) VALUES
('Rahul Sharma', 28, 'Male',   '9876543210', 'Mumbai'),
('Priya Patel',  34, 'Female', '9876501234', 'Pune'),
('Amit Verma',   45, 'Male',   '9988776655', 'Delhi');

INSERT INTO Doctors (name, specialization, phone, fees) VALUES
('Dr. Mehta',  'Cardiologist',  '9000000001', 800.00),
('Dr. Singh',  'Neurologist',   '9000000002', 1000.00),
('Dr. Kapoor', 'General Physician','9000000003', 500.00);

-- =========================================================
-- EXPERIMENT 8: STORED PROCEDURE
-- Book Appointment (encapsulates insert logic)
-- =========================================================
DELIMITER $$
CREATE PROCEDURE BookAppointment(
    IN p_patient_id INT,
    IN p_doctor_id  INT,
    IN p_date       DATE
)
BEGIN
    INSERT INTO Appointments(patient_id, doctor_id, appointment_date, status)
    VALUES (p_patient_id, p_doctor_id, p_date, 'Scheduled');
    SELECT LAST_INSERT_ID() AS appointment_id;
END$$
DELIMITER ;

-- =========================================================
-- EXPERIMENT 8: SQL FUNCTION
-- Calculate GST (18%) on a given amount
-- =========================================================
DELIMITER $$
CREATE FUNCTION CalculateGST(amount DECIMAL(10,2))
RETURNS DECIMAL(10,2)
DETERMINISTIC
BEGIN
    RETURN ROUND(amount * 0.18, 2);
END$$
DELIMITER ;

-- =========================================================
-- EXPERIMENT 9: TRIGGER
-- Log deleted patients into AuditLog
-- =========================================================
DELIMITER $$
CREATE TRIGGER trg_patient_delete
BEFORE DELETE ON Patients
FOR EACH ROW
BEGIN
    INSERT INTO AuditLog(action, patient_id, patient_name)
    VALUES ('DELETE', OLD.patient_id, OLD.name);
END$$
DELIMITER ;

-- =========================================================
-- EXPERIMENT 9: CURSOR EXAMPLE
-- Procedure: Calculate total revenue using a cursor over Bills
-- =========================================================
DELIMITER $$
CREATE PROCEDURE GetTotalRevenue(OUT total_revenue DECIMAL(12,2))
BEGIN
    DECLARE done INT DEFAULT 0;
    DECLARE bill_total DECIMAL(10,2);
    DECLARE sum_total  DECIMAL(12,2) DEFAULT 0;

    DECLARE bill_cursor CURSOR FOR SELECT total FROM Bills;
    DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = 1;

    OPEN bill_cursor;
    read_loop: LOOP
        FETCH bill_cursor INTO bill_total;
        IF done = 1 THEN
            LEAVE read_loop;
        END IF;
        SET sum_total = sum_total + bill_total;
    END LOOP;
    CLOSE bill_cursor;

    SET total_revenue = sum_total;
END$$
DELIMITER ;

-- =========================================================
-- EXPERIMENT 10: TRANSACTION CONTROL
-- Stored procedure demonstrating COMMIT, ROLLBACK, SAVEPOINT
-- Generates a bill atomically with GST applied
-- =========================================================
DELIMITER $$
CREATE PROCEDURE GenerateBillTxn(
    IN p_patient_id INT,
    IN p_amount     DECIMAL(10,2)
)
BEGIN
    DECLARE v_gst   DECIMAL(10,2);
    DECLARE v_total DECIMAL(10,2);
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;
        SAVEPOINT before_insert;
        SET v_gst   = CalculateGST(p_amount);
        SET v_total = p_amount + v_gst;

        INSERT INTO Bills(patient_id, amount, gst, total)
        VALUES (p_patient_id, p_amount, v_gst, v_total);

        -- Demo: if amount is 0, rollback to savepoint
        IF p_amount = 0 THEN
            ROLLBACK TO before_insert;
        END IF;
    COMMIT;

    SELECT LAST_INSERT_ID() AS bill_id, v_gst AS gst, v_total AS total;
END$$
DELIMITER ;
