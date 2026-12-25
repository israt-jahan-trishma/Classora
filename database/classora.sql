-- Classora database (MySQL 8.0)
-- 34 tables, conflict triggers and views.
-- Run with:  npm run setup   (or open in MySQL Workbench and execute)
-- WARNING: this drops and recreates the `classora` database.

DROP DATABASE IF EXISTS classora;
CREATE DATABASE classora CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE classora;
CREATE TABLE department(dept_id INT AUTO_INCREMENT PRIMARY KEY,dept_code VARCHAR(10) NOT NULL UNIQUE,dept_name VARCHAR(100) NOT NULL);
CREATE TABLE semester(semester_id INT AUTO_INCREMENT PRIMARY KEY,semester_name VARCHAR(30) NOT NULL UNIQUE,start_date DATE NOT NULL,end_date DATE NOT NULL,CHECK(end_date>start_date));
CREATE TABLE holiday(semester_id INT,holiday_date DATE,title VARCHAR(100) NOT NULL,PRIMARY KEY(semester_id,holiday_date),FOREIGN KEY(semester_id) REFERENCES semester(semester_id) ON DELETE CASCADE);
CREATE TABLE building(building_id INT AUTO_INCREMENT PRIMARY KEY,building_name VARCHAR(50) NOT NULL UNIQUE,floors TINYINT);
CREATE TABLE room(room_id INT AUTO_INCREMENT PRIMARY KEY,building_id INT NOT NULL,room_no VARCHAR(15) NOT NULL,room_type ENUM('Theory','Lab') NOT NULL,capacity INT,UNIQUE(building_id,room_no),FOREIGN KEY(building_id) REFERENCES building(building_id));
CREATE TABLE period(period_id INT AUTO_INCREMENT PRIMARY KEY,period_no TINYINT NOT NULL UNIQUE,start_time TIME NOT NULL,end_time TIME NOT NULL,CHECK(end_time>start_time));
CREATE TABLE course(course_id INT AUTO_INCREMENT PRIMARY KEY,course_code VARCHAR(12) NOT NULL UNIQUE,title VARCHAR(100) NULL,credit DECIMAL(3,2) NULL,course_type ENUM('Theory','Lab') NOT NULL,dept_id INT NOT NULL,FOREIGN KEY(dept_id) REFERENCES department(dept_id));
CREATE TABLE batch(batch_id INT AUTO_INCREMENT PRIMARY KEY,dept_id INT NOT NULL,batch_no INT NOT NULL,level TINYINT NOT NULL CHECK(level BETWEEN 1 AND 4),term TINYINT NOT NULL CHECK(term IN(1,2)),UNIQUE(dept_id,batch_no),FOREIGN KEY(dept_id) REFERENCES department(dept_id));
CREATE TABLE section(section_id INT AUTO_INCREMENT PRIMARY KEY,batch_id INT NOT NULL,section_name CHAR(1) NOT NULL,UNIQUE(batch_id,section_name),FOREIGN KEY(batch_id) REFERENCES batch(batch_id));
CREATE TABLE lab_group(group_id INT AUTO_INCREMENT PRIMARY KEY,section_id INT NOT NULL,group_name VARCHAR(5) NOT NULL,UNIQUE(section_id,group_name),FOREIGN KEY(section_id) REFERENCES section(section_id));
CREATE TABLE app_user(user_id INT AUTO_INCREMENT PRIMARY KEY,first_name VARCHAR(50) NOT NULL,last_name VARCHAR(50) NOT NULL,email VARCHAR(100) NOT NULL UNIQUE,password_hash VARCHAR(255) NOT NULL,user_type ENUM('Student','Faculty','Admin') NOT NULL,account_status ENUM('Pending','Active','Inactive') NOT NULL DEFAULT 'Pending',created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE user_phone(user_id INT,phone VARCHAR(15),PRIMARY KEY(user_id,phone),FOREIGN KEY(user_id) REFERENCES app_user(user_id) ON DELETE CASCADE);
CREATE TABLE login_history(login_id INT AUTO_INCREMENT PRIMARY KEY,user_id INT NOT NULL,login_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,ip_address VARCHAR(45),success BOOLEAN NOT NULL,FOREIGN KEY(user_id) REFERENCES app_user(user_id));
CREATE TABLE admin(user_id INT PRIMARY KEY,designation VARCHAR(50),FOREIGN KEY(user_id) REFERENCES app_user(user_id));
CREATE TABLE faculty(user_id INT PRIMARY KEY,designation VARCHAR(50) NOT NULL,dept_id INT NOT NULL,approved_by INT NULL,approved_at DATETIME NULL,FOREIGN KEY(user_id) REFERENCES app_user(user_id),FOREIGN KEY(dept_id) REFERENCES department(dept_id),FOREIGN KEY(approved_by) REFERENCES admin(user_id));
CREATE TABLE interest(interest_id INT AUTO_INCREMENT PRIMARY KEY,interest_name VARCHAR(50) NOT NULL UNIQUE);
CREATE TABLE student(user_id INT PRIMARY KEY,student_no VARCHAR(20) NOT NULL UNIQUE,group_id INT NOT NULL,FOREIGN KEY(user_id) REFERENCES app_user(user_id),FOREIGN KEY(group_id) REFERENCES lab_group(group_id));
CREATE TABLE student_interest(user_id INT,interest_id INT,PRIMARY KEY(user_id,interest_id),FOREIGN KEY(user_id) REFERENCES student(user_id),FOREIGN KEY(interest_id) REFERENCES interest(interest_id));
CREATE TABLE faculty_course(user_id INT,course_id INT,PRIMARY KEY(user_id,course_id),FOREIGN KEY(user_id) REFERENCES faculty(user_id),FOREIGN KEY(course_id) REFERENCES course(course_id));
CREATE TABLE offering(offering_id INT AUTO_INCREMENT PRIMARY KEY,course_id INT NOT NULL,section_id INT NOT NULL,semester_id INT NOT NULL,UNIQUE(course_id,section_id,semester_id),FOREIGN KEY(course_id) REFERENCES course(course_id),FOREIGN KEY(section_id) REFERENCES section(section_id),FOREIGN KEY(semester_id) REFERENCES semester(semester_id));
CREATE TABLE retake_request(request_id INT AUTO_INCREMENT PRIMARY KEY,user_id INT NOT NULL,offering_id INT NOT NULL,status ENUM('Pending','Approved','Rejected') NOT NULL DEFAULT 'Pending',requested_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,decided_at DATETIME NULL,UNIQUE(user_id,offering_id),FOREIGN KEY(user_id) REFERENCES student(user_id),FOREIGN KEY(offering_id) REFERENCES offering(offering_id));
CREATE TABLE class_slot(slot_id INT AUTO_INCREMENT PRIMARY KEY,offering_id INT NOT NULL,room_id INT NOT NULL,group_id INT NULL,period_id INT NOT NULL,day_of_week ENUM('Sun','Mon','Tue','Wed','Thu','Fri','Sat') NOT NULL,period_count TINYINT NOT NULL DEFAULT 1 CHECK(period_count BETWEEN 1 AND 3),is_active BOOLEAN NOT NULL DEFAULT TRUE,FOREIGN KEY(offering_id) REFERENCES offering(offering_id),FOREIGN KEY(room_id) REFERENCES room(room_id),FOREIGN KEY(group_id) REFERENCES lab_group(group_id),FOREIGN KEY(period_id) REFERENCES period(period_id));
-- A teacher of the routine. user_id is filled only when that teacher has an account here.
CREATE TABLE teacher(teacher_id INT AUTO_INCREMENT PRIMARY KEY,initials VARCHAR(10) NOT NULL,full_name VARCHAR(100) NULL,dept_name VARCHAR(30) NULL,user_id INT NULL UNIQUE,FOREIGN KEY(user_id) REFERENCES faculty(user_id) ON DELETE SET NULL);
-- Who takes a class: two rows for a lab with two teachers, no row for TBA.
CREATE TABLE slot_teacher(slot_id INT,teacher_id INT,PRIMARY KEY(slot_id,teacher_id),FOREIGN KEY(slot_id) REFERENCES class_slot(slot_id) ON DELETE CASCADE,FOREIGN KEY(teacher_id) REFERENCES teacher(teacher_id));
CREATE TABLE class_change(slot_id INT,change_date DATE,change_type ENUM('Cancelled','Modified') NOT NULL,new_room_id INT NULL,new_period_id INT NULL,new_period_count TINYINT NULL CHECK(new_period_count BETWEEN 1 AND 3),reason VARCHAR(255),PRIMARY KEY(slot_id,change_date),FOREIGN KEY(slot_id) REFERENCES class_slot(slot_id) ON DELETE CASCADE,FOREIGN KEY(new_room_id) REFERENCES room(room_id),FOREIGN KEY(new_period_id) REFERENCES period(period_id));
CREATE TABLE reminder(reminder_id INT AUTO_INCREMENT PRIMARY KEY,user_id INT NOT NULL,slot_id INT NOT NULL,minutes_before INT NOT NULL DEFAULT 10 CHECK(minutes_before>0),sound_on BOOLEAN NOT NULL DEFAULT TRUE,UNIQUE(user_id,slot_id),FOREIGN KEY(user_id) REFERENCES student(user_id),FOREIGN KEY(slot_id) REFERENCES class_slot(slot_id));
CREATE TABLE routine_log(log_id INT AUTO_INCREMENT PRIMARY KEY,slot_id INT NOT NULL,changed_by INT NOT NULL,action VARCHAR(20) NOT NULL,old_values JSON,new_values JSON,changed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(slot_id) REFERENCES class_slot(slot_id),FOREIGN KEY(changed_by) REFERENCES app_user(user_id));
CREATE TABLE notification(notification_id INT AUTO_INCREMENT PRIMARY KEY,user_id INT NOT NULL,message VARCHAR(255) NOT NULL,created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,read_at DATETIME NULL,FOREIGN KEY(user_id) REFERENCES app_user(user_id));
CREATE TABLE announcement(announcement_id INT AUTO_INCREMENT PRIMARY KEY,posted_by INT NOT NULL,section_id INT NOT NULL,title VARCHAR(150) NOT NULL,body TEXT NOT NULL,posted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(posted_by) REFERENCES faculty(user_id),FOREIGN KEY(section_id) REFERENCES section(section_id));
CREATE TABLE activity(activity_id INT AUTO_INCREMENT PRIMARY KEY,title VARCHAR(100) NOT NULL,min_minutes INT NOT NULL CHECK(min_minutes>0),added_by INT NOT NULL,FOREIGN KEY(added_by) REFERENCES admin(user_id));
CREATE TABLE activity_interest(activity_id INT,interest_id INT,PRIMARY KEY(activity_id,interest_id),FOREIGN KEY(activity_id) REFERENCES activity(activity_id),FOREIGN KEY(interest_id) REFERENCES interest(interest_id));
CREATE TABLE suggestion(suggestion_id INT AUTO_INCREMENT PRIMARY KEY,user_id INT NOT NULL,activity_id INT NULL,content VARCHAR(500) NOT NULL,source ENUM('AI','List') NOT NULL,gap_minutes INT NOT NULL,created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(user_id) REFERENCES student(user_id),FOREIGN KEY(activity_id) REFERENCES activity(activity_id));
CREATE TABLE routine_upload(upload_id INT AUTO_INCREMENT PRIMARY KEY,uploaded_by INT NOT NULL,file_name VARCHAR(255) NOT NULL,total_rows INT NOT NULL,saved_rows INT NOT NULL,uploaded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(uploaded_by) REFERENCES app_user(user_id));
CREATE TABLE upload_error(upload_id INT,cell_ref VARCHAR(10),error_message VARCHAR(255) NOT NULL,PRIMARY KEY(upload_id,cell_ref),FOREIGN KEY(upload_id) REFERENCES routine_upload(upload_id) ON DELETE CASCADE);

-- ---------------------------------------------------------------
-- Conflict rule: a class may not overlap another active class of the
-- same semester and day in the same room, with the same teacher, or for
-- the same section (lab groups of one section may run in parallel).
-- ---------------------------------------------------------------
DELIMITER //
CREATE TRIGGER trg_slot_conflict_ins BEFORE INSERT ON class_slot FOR EACH ROW
BEGIN
  IF NEW.is_active AND EXISTS(
    SELECT 1 FROM class_slot s
      JOIN offering o ON o.offering_id=s.offering_id
      JOIN period ps ON ps.period_id=s.period_id
      JOIN offering n ON n.offering_id=NEW.offering_id
      JOIN period pn ON pn.period_id=NEW.period_id
     WHERE s.is_active AND o.semester_id=n.semester_id AND s.day_of_week=NEW.day_of_week
       AND ps.period_no < pn.period_no+NEW.period_count AND pn.period_no < ps.period_no+s.period_count
       AND (s.room_id=NEW.room_id
            OR (o.section_id=n.section_id AND (s.group_id IS NULL OR NEW.group_id IS NULL OR s.group_id=NEW.group_id))))
  THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='The room or the section has another class at this time'; END IF;
END//
CREATE TRIGGER trg_slot_conflict_upd BEFORE UPDATE ON class_slot FOR EACH ROW
BEGIN
  IF NEW.is_active AND EXISTS(
    SELECT 1 FROM class_slot s
      JOIN offering o ON o.offering_id=s.offering_id
      JOIN period ps ON ps.period_id=s.period_id
      JOIN offering n ON n.offering_id=NEW.offering_id
      JOIN period pn ON pn.period_id=NEW.period_id
     WHERE s.slot_id<>NEW.slot_id AND s.is_active AND o.semester_id=n.semester_id AND s.day_of_week=NEW.day_of_week
       AND ps.period_no < pn.period_no+NEW.period_count AND pn.period_no < ps.period_no+s.period_count
       AND (s.room_id=NEW.room_id
            OR EXISTS(SELECT 1 FROM slot_teacher a JOIN slot_teacher b ON b.teacher_id=a.teacher_id
                       WHERE a.slot_id=s.slot_id AND b.slot_id=NEW.slot_id)
            OR (o.section_id=n.section_id AND (s.group_id IS NULL OR NEW.group_id IS NULL OR s.group_id=NEW.group_id))))
  THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='The room, the section or the teacher has another class at this time'; END IF;
END//
-- A teacher is added after the class, so the teacher is checked here.
CREATE TRIGGER trg_teacher_conflict_ins BEFORE INSERT ON slot_teacher FOR EACH ROW
BEGIN
  IF EXISTS(
    SELECT 1 FROM class_slot n
      JOIN offering ofn ON ofn.offering_id=n.offering_id
      JOIN period pn ON pn.period_id=n.period_id
      JOIN slot_teacher st ON st.teacher_id=NEW.teacher_id
      JOIN class_slot s ON s.slot_id=st.slot_id
      JOIN offering o ON o.offering_id=s.offering_id
      JOIN period ps ON ps.period_id=s.period_id
     WHERE n.slot_id=NEW.slot_id AND s.slot_id<>n.slot_id AND n.is_active AND s.is_active
       AND o.semester_id=ofn.semester_id AND s.day_of_week=n.day_of_week
       AND ps.period_no < pn.period_no+n.period_count AND pn.period_no < ps.period_no+s.period_count)
  THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='The teacher has another class at this time'; END IF;
END//
DELIMITER ;

-- One row per weekly class with everything a routine screen needs.
CREATE VIEW v_slot AS
SELECT cs.slot_id, cs.offering_id, cs.day_of_week, cs.period_count, cs.is_active, cs.group_id,
       lg.group_name, p.period_id, p.period_no AS start_period, p.start_time,
       (SELECT p2.end_time FROM period p2 WHERE p2.period_no=p.period_no+cs.period_count-1) AS end_time,
       r.room_id, r.room_no, b.building_name,
       c.course_id, c.course_code, c.title AS course_title, c.course_type,
       o.section_id, s.section_name, bt.batch_id, bt.batch_no, bt.level, bt.term, bt.dept_id, d.dept_code,
       o.semester_id,
       (SELECT GROUP_CONCAT(COALESCE(t.full_name,t.initials) ORDER BY t.initials SEPARATOR ', ')
          FROM slot_teacher st JOIN teacher t ON t.teacher_id=st.teacher_id WHERE st.slot_id=cs.slot_id) AS faculty_name
  FROM class_slot cs
  JOIN offering o ON o.offering_id=cs.offering_id
  JOIN course c ON c.course_id=o.course_id
  JOIN section s ON s.section_id=o.section_id
  JOIN batch bt ON bt.batch_id=s.batch_id
  JOIN department d ON d.dept_id=bt.dept_id
  JOIN room r ON r.room_id=cs.room_id
  JOIN building b ON b.building_id=r.building_id
  JOIN period p ON p.period_id=cs.period_id
  LEFT JOIN lab_group lg ON lg.group_id=cs.group_id;

