-- Runs once, when the dev PostgreSQL volume is first created (docker-compose.dev.yml).
-- Separate database for the backend integration tests so `npm test` never touches app data.
CREATE DATABASE sri_velavan_test OWNER svf;
