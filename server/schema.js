// The website creates these tables by itself the first time it starts.
const T = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';
export const schema = [
`CREATE TABLE IF NOT EXISTS settings (k VARCHAR(40) PRIMARY KEY, v TEXT NOT NULL) ${T}`,
`CREATE TABLE IF NOT EXISTS counters (name VARCHAR(30) PRIMARY KEY, value INT NOT NULL) ${T}`,
`CREATE TABLE IF NOT EXISTS courses (
  id INT AUTO_INCREMENT PRIMARY KEY, slug VARCHAR(140) NOT NULL UNIQUE, name VARCHAR(120) NOT NULL,
  section ENUM('office','dev','design','nanny') NOT NULL DEFAULT 'office', duration VARCHAR(40) NOT NULL DEFAULT '',
  fee INT UNSIGNED NULL, topics VARCHAR(500) NOT NULL DEFAULT '', syllabus TEXT NOT NULL, sort INT NOT NULL DEFAULT 100) ${T}`,
`CREATE TABLE IF NOT EXISTS students (
  id INT AUTO_INCREMENT PRIMARY KEY, reg_no VARCHAR(20) NOT NULL UNIQUE, name VARCHAR(120) NOT NULL, phone VARCHAR(20) NOT NULL,
  course_id INT NOT NULL, batch ENUM('Morning','Afternoon','Evening') NOT NULL, joined DATE NOT NULL, fee INT UNSIGNED NOT NULL,
  status ENUM('Active','Completed','Left') NOT NULL DEFAULT 'Active', FOREIGN KEY (course_id) REFERENCES courses(id)) ${T}`,
`CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY, role ENUM('admin','student') NOT NULL, login VARCHAR(160) NOT NULL UNIQUE, name VARCHAR(120) NOT NULL,
  pass_hash VARCHAR(100) NOT NULL, must_change TINYINT(1) NOT NULL DEFAULT 1, active TINYINT(1) NOT NULL DEFAULT 1,
  student_id INT NULL UNIQUE, FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE) ${T}`,
`CREATE TABLE IF NOT EXISTS sessions (
  token_hash CHAR(64) PRIMARY KEY, user_id INT NOT NULL, expires DATETIME NOT NULL, INDEX (expires),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE) ${T}`,
`CREATE TABLE IF NOT EXISTS payments (
  id INT AUTO_INCREMENT PRIMARY KEY, receipt_no VARCHAR(20) NOT NULL UNIQUE, student_id INT NOT NULL, amount INT UNSIGNED NOT NULL,
  paid_on DATE NOT NULL, mode ENUM('Cash','UPI','Card','Bank transfer') NOT NULL, cancelled TINYINT(1) NOT NULL DEFAULT 0,
  FOREIGN KEY (student_id) REFERENCES students(id)) ${T}`,
`CREATE TABLE IF NOT EXISTS attendance (
  student_id INT NOT NULL, day DATE NOT NULL, present TINYINT(1) NOT NULL, PRIMARY KEY (student_id, day), INDEX (day),
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE) ${T}`,
`CREATE TABLE IF NOT EXISTS results (
  id INT AUTO_INCREMENT PRIMARY KEY, student_id INT NOT NULL, test VARCHAR(120) NOT NULL, held_on DATE NOT NULL,
  marks DECIMAL(6,1) NOT NULL, max_marks DECIMAL(6,1) NOT NULL, FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE) ${T}`,
// The name and course are copied in, so a certificate never changes when a student or course is edited later.
`CREATE TABLE IF NOT EXISTS certificates (
  id INT AUTO_INCREMENT PRIMARY KEY, code CHAR(15) NOT NULL UNIQUE, student_id INT NOT NULL, student_name VARCHAR(120) NOT NULL,
  reg_no VARCHAR(20) NOT NULL, course_name VARCHAR(120) NOT NULL, grade VARCHAR(5) NOT NULL, issued_on DATE NOT NULL,
  cancelled TINYINT(1) NOT NULL DEFAULT 0, FOREIGN KEY (student_id) REFERENCES students(id)) ${T}`,
`CREATE TABLE IF NOT EXISTS enquiries (
  id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(120) NOT NULL, phone VARCHAR(20) NOT NULL, about VARCHAR(120) NOT NULL,
  message VARCHAR(1500) NOT NULL, received_on DATE NOT NULL, status ENUM('New','Contacted','Closed') NOT NULL DEFAULT 'New') ${T}`,
`CREATE TABLE IF NOT EXISTS notices (id INT AUTO_INCREMENT PRIMARY KEY, title VARCHAR(160) NOT NULL, body TEXT NOT NULL, posted_on DATE NOT NULL) ${T}`,
`CREATE TABLE IF NOT EXISTS materials (id INT AUTO_INCREMENT PRIMARY KEY, course_id INT NOT NULL, title VARCHAR(160) NOT NULL, body TEXT NOT NULL,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE) ${T}`,
`CREATE TABLE IF NOT EXISTS staff (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(160) NOT NULL, role VARCHAR(120) NOT NULL, about VARCHAR(500) NOT NULL, sort INT NOT NULL DEFAULT 100) ${T}`,
`CREATE TABLE IF NOT EXISTS photos (id INT AUTO_INCREMENT PRIMARY KEY, caption VARCHAR(160) NOT NULL, data MEDIUMBLOB NOT NULL) ${T}`,
`CREATE TABLE IF NOT EXISTS audit (id BIGINT AUTO_INCREMENT PRIMARY KEY, at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, user_id INT NULL,
  action VARCHAR(30) NOT NULL, target VARCHAR(60) NOT NULL, detail TEXT NOT NULL) ${T}`,
];
