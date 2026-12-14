// Database tests delete rows between tests. If DATABASE_URL ever pointed at the dev or
// production database (say, someone edits .env.test to "just use the dev data"), they would
// wipe real data. This check runs before every test file and stops the run instead.
const url = process.env.DATABASE_URL ?? "";
const databaseName = new URL(url).pathname.slice(1);

if (!databaseName.endsWith("_test")) {
  throw new Error(
    `Refusing to run tests against database "${databaseName}". ` +
      `DATABASE_URL must name a database ending in _test (see server/.env.test).`,
  );
}
