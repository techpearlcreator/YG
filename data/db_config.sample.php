<?php
if (!defined('YG_APP')) define('YG_APP', true);

// 1) cPanel > MySQL Databases: create the database, create the user, add the user to the database (ALL PRIVILEGES).
// 2) Put the three values below. cPanel prefixes both names with your account name (e.g. cpuser_dbname).
return [
    'host' => 'localhost',
    'port' => 3306,
    'database' => 'yghingcom_dbuser',
    'user' => 'yghingcom',
    'password' => 'PUT-YOUR-DATABASE-PASSWORD-HERE',
    'charset' => 'utf8mb4',
];
