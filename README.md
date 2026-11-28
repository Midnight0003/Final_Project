# Final_Project

Welcome! This project is a role-based CRM for keeping customer relationships and sales work organized—from the first lead through a closed deal.

## What the project does

The CRM supports three roles:

- **Admin** — manages the team, inventory, sales activity, and shared CRM records.
- **Manager** — oversees assigned Sales Representatives and their team’s leads and deals.
- **Sales Representative** — manages customer contacts, follows up on leads, suggests products, and records sales activity.

The project is intended as a practical starting point for a small sales team: it brings contacts, leads, deals, product inventory, and team performance into one workspace.

## Tech stack

- **Backend:** PHP 8.1+ with PDO
- **Database:** MySQL or MariaDB
- **Frontend:** HTML, CSS, and vanilla JavaScript
- **Styling:** Tailwind CSS via CDN and project-specific CSS
- **Local environment:** XAMPP (Apache, PHP, and MariaDB)

There is no Node.js build step or npm dependency installation.

## Run locally (Windows and XAMPP)

### Requirements

- XAMPP with Apache and MySQL/MariaDB
- PHP 8.1 or newer, with `pdo_mysql` and `mbstring` enabled
- Git

### Setup

1. Clone the repository into XAMPP’s web root:

   ```powershell
   cd C:\xampp\htdocs
   git clone https://github.com/Midnight0003/Final_Project.git
   ```

2. Start **Apache** and **MySQL** from the XAMPP Control Panel.

3. Import `database.sql` into phpMyAdmin (`http://localhost/phpmyadmin`). It creates the `midnight_enterprises_crm` database and the current application schema.

4. Check the database settings in `api/config.php`. The defaults are for a local XAMPP database (`127.0.0.1`, user `root`, empty password); adjust them if your local MySQL setup differs.

5. Configure the JWT signing secret in the environment available to Apache. It must be at least 32 characters. For a local Windows user, you can generate and save one with PowerShell:

   ```powershell
   $secret = & 'C:\xampp\php\php.exe' -r "echo bin2hex(random_bytes(32));"
   [Environment]::SetEnvironmentVariable('CRM_JWT_SECRET', $secret, 'User')
   ```

   Restart the XAMPP Control Panel and Apache after setting the variable so Apache can read it. If XAMPP is installed elsewhere, adjust the PHP executable path.

6. Open `http://localhost/Final_Project/access-portal.php`. On a fresh database, choose **Create the first admin account** and follow the setup form. This setup is available only while the users table is empty.

For an existing database, back it up first and apply the applicable `migration_*.sql` scripts in order. A fresh install using `database.sql` does not need the migrations.

## Test the API with Postman

Import `postman/Final_Project.postman_collection.json` and `postman/Final_Project.local.postman_environment.json` into Postman. Select the **Final_Project Local** environment, set its `email` and `password` values to an existing account, and run the collection in order.

The Login request stores the returned bearer and CSRF tokens in the environment. Postman should keep the `PHPSESSID` cookie from login; the Logout request uses the CSRF token and clears the saved tokens. The CRM requests are read-only; the Admin team overview requires an Admin account. The environment file contains blank credential and token values—do not save real credentials or tokens into the repository.

## Security notes

- Keep `CRM_JWT_SECRET` and any non-local database credentials out of source control.
- The default database credentials are for local development only; use a secured database account outside local XAMPP.
- Use a strong password when creating the first Admin account.
