# Database Setup Instructions

Since you selected Option B (Real MySQL), you must install and run a local MySQL server before the backend application can function.

## 1. Install MySQL
- Download **MySQL Installer for Windows** from [mysql.com](https://dev.mysql.com/downloads/installer/).
- Alternatively, if you prefer an all-in-one package, download **XAMPP** from [apachefriends.org](https://www.apachefriends.org/index.html), which includes a MySQL server.

## 2. Start MySQL Server
- If using MySQL Installer: It typically runs as a background Windows Service (`MySQL80` or similar).
- If using XAMPP: Open the XAMPP Control Panel and click "Start" next to MySQL.

## 3. Create the Database & Tables
You can use a tool like **MySQL Workbench**, **phpMyAdmin** (included with XAMPP), or the command line.

Run the following SQL commands to initialize the required tables:

```sql
CREATE DATABASE IF NOT EXISTS house_rent_management;
USE house_rent_management;

-- Create Users table (from Phase 1)
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    phone VARCHAR(50) NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('user', 'owner') DEFAULT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Then run the schema script located in:
-- database/owner_schema.sql
```

## 4. Backend Configuration
Ensure that `backend/.env` matches your MySQL installation. By default:

```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=house_rent_management
JWT_SECRET=super_secret_jwt_key_phase1
```

If you set a root password during MySQL installation, be sure to update `DB_PASSWORD`.
