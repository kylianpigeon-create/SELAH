module.exports = {
  preset: 'jest-expo',
  testMatch: ['<rootDir>/tests/**/*.test.ts'],
  modulePathIgnorePatterns: ['<rootDir>/motion-demo/', '<rootDir>/android/', '<rootDir>/ios/'],
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
};
