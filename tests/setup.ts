// Jest test setup
import 'jest-environment-jsdom';

// Mock window object
Object.defineProperty(window, 'location', {
  value: {
    href: 'https://example.com/',
    pathname: '/',
    search: '',
    hash: '',
    hostname: 'example.com'
  },
  writable: true
});

Object.defineProperty(window, 'navigator', {
  value: {
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
  },
  writable: true
});

// Mock localStorage
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
};

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
  writable: true
});

// Mock fetch
global.fetch = jest.fn();

// Mock console methods to reduce noise in tests
const originalError = console.error;
const originalWarn = console.warn;

beforeEach(() => {
  console.error = jest.fn();
  console.warn = jest.fn();
  jest.clearAllMocks();
});

afterEach(() => {
  console.error = originalError;
  console.warn = originalWarn;
});