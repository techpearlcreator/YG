Y.G ASAFOETIDA - FRESH cPANEL DEPLOY
====================================
Folder layout
  public_html/            everything that goes on the website (already tested)
  database/install.sql    creates all tables + products, prices, promo codes, settings, 3 admin users
  CREDENTIALS-PRIVATE.txt temporary admin passwords (keep private, never upload)
  upload-1-site.tar.gz    site code + data seed  (small)
  upload-2-media.tar.gz   product photos, story images, hero videos (large)

STEP 1 - Database (cPanel > MySQL Databases)
  a) Create a database and a user with a NEW strong password; add the user to the database with ALL PRIVILEGES.
  b) phpMyAdmin > select that database > Import > database/install.sql > Go.  (Run it ONCE.)
     Expect 15 tables; product_variants should have 41 rows.

STEP 2 - Upload files (cPanel > File Manager > public_html; Settings > Show hidden files)
  a) Upload upload-1-site.tar.gz -> Extract in public_html -> delete the archive.
  b) Upload upload-2-media.tar.gz -> Extract in public_html -> delete the archive.
  (.tar.gz is used because the server virus scanner blocks .zip files that contain .js files.)

STEP 3 - Connect the database
  Edit public_html/data/db_config.php: set 'database', 'user', 'password' to the values from step 1.
  (cPanel adds your account prefix, e.g. cpuser_yg / cpuser_ygdb.)

STEP 4 - Check
  - https://yourdomain/api/health  -> {"ok":true,"status":"up"}
  - Sign in at /admin with the passwords in CREDENTIALS-PRIVATE.txt, then open /api/health in the same browser:
    "mysql":{"connected":true ...}.
  - Place one Cash-on-Delivery test order; it should appear under Admin > Orders; you should get an e-mail at sales@yghing.com.
  - Admin > Settings: make sure Maintenance Mode is OFF.
  - Change all three admin passwords (profile menu "S" > Password). Delete the test order (Orders > Clear Test Orders).

STEP 5 - Clean up
  Delete database/install.sql from anywhere on the server (it is not inside public_html, do not put it there).
  Do not upload CREDENTIALS-PRIVATE.txt.

Notes
  - PHP: the site works on cPanel PHP 7.4+ (tested on 8.3). Make sure the PDO MySQL and mbstring extensions are on (default).
  - Only Cash on Delivery is offered until a payment gateway is connected.
  - Back up regularly: the database (phpMyAdmin > Export) and public_html/data/yg_store.json.

GIT NOTES (branch "deployed")
  This branch is the production build. Two files are stored under sample names so a `git pull` can never overwrite live data:
    data/db_config.sample.php  -> copy to data/db_config.php and fill in the database details
    data/yg_store.seed.json    -> on the FIRST deploy only: copy to data/yg_store.json
  Both real files are git-ignored. database/install.sql contains temporary admin password hashes: change all three passwords after first login.
  Keep CREDENTIALS-PRIVATE.txt out of git (it is not in this repo).
