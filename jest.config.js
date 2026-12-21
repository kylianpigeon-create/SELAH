module.exports = {
  preset: 'jest-expo',
  testMatch: ['<rootDir>/tests/**/*.test.ts'],
  modulePathIgnorePatterns: ['<rootDir>/motion-demo/', '<rootDir>/android/'],
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
};
