/* eslint-disable */
export default {
  displayName: 'orchestration-service',
  preset: '../../jest.preset.js',
  testEnvironment: 'node',
  transform: {
    '^.+\\.[tj]s$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.spec.json' }],
  },
  moduleFileExtensions: ['ts', 'js', 'html'],
  coverageDirectory: '../../coverage/apps/orchestration-service',
  setupFilesAfterEnv: ['<rootDir>/src/test-setup.ts'],
};
