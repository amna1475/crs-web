import '@testing-library/jest-dom';

// jsdom does not expose fetch. Provide a placeholder so jest.spyOn(global, 'fetch') works,
// and so a test that forgets to mock the network fails loudly instead of hitting a real server.
if (typeof global.fetch === 'undefined') {
  global.fetch = (() => Promise.reject(new Error('fetch is not mocked in this test'))) as typeof fetch;
}
