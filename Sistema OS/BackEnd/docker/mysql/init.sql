-- MySQL init script para Docker
CREATE DATABASE IF NOT EXISTS `os_ti_prefeitura` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
GRANT ALL PRIVILEGES ON `os_ti_prefeitura`.* TO 'os_user'@'%';
FLUSH PRIVILEGES;
