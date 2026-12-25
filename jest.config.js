export default {
  testEnvironment: 'jest-environment-jsdom',
  setupFilesAfterEnv: ['<rootDir>/setupTests.js'],
  transform: {
    '^.+\\.jsx?$': ['babel-jest', { presets: ['@babel/preset-env', '@babel/preset-react'], plugins: ['./scripts/babel-import-meta-env.cjs'] }],
  },
  moduleNameMapper: {
    // ESM only; no test looks at rendered markdown.
    '^react-markdown$': 'identity-obj-proxy',
    '\\.(css|scss|less|png|svg|jpg)$': 'identity-obj-proxy',
  },
};
