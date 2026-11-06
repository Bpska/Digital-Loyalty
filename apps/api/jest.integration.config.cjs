if (!process.env.DINING_TEST_DATABASE_URL) {
  throw new Error('Set DINING_TEST_DATABASE_URL to a dedicated dining_integration database before running integration tests.');
}
module.exports = {
  ...require('./jest.config.cjs'),
  testRegex: '.*\\.integration\\.spec\\.ts$',
};
