/* eslint-disable */

// Jest setup file for PRD Ingestion Service

// Increase timeout for integration tests
jest.setTimeout(30000);

// Mock console methods in test environment to reduce noise
if (process.env.NODE_ENV === 'test') {
  global.console = {
    ...console,
    // Keep console.log and console.error for debugging, but silence others
    warn: jest.fn(),
    info: jest.fn(),
    debug: jest.fn(),
  };
}

// Global test utilities
global.testUtils = {
  createMockRequest: (overrides: any = {}) => ({
    requestId: 'test-request-id',
    body: {},
    params: {},
    query: {},
    headers: {},
    ...overrides,
  }),

  createMockResponse: () => {
    const res: any = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    res.send = jest.fn().mockReturnValue(res);
    res.setHeader = jest.fn().mockReturnValue(res);
    return res;
  },
};

// Declare global types for TypeScript
declare global {
  namespace NodeJS {
    interface Global {
      testUtils: {
        createMockRequest: (overrides?: any) => any;
        createMockResponse: () => any;
      };
    }
  }
}