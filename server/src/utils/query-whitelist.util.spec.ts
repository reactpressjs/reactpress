import { filterByWhitelist } from './query-whitelist.util';

describe('filterByWhitelist', () => {
  it('returns empty object for unknown entity', () => {
    expect(filterByWhitelist('unknown', { title: 'x' })).toEqual({});
  });

  it('keeps only whitelisted article fields and strips pagination meta', () => {
    const result = filterByWhitelist('article', {
      title: 'Hello',
      page: 1,
      pageSize: 10,
      status: 1,
      pass: true,
      notAllowed: 'nope',
    });
    expect(result).toEqual({ title: 'Hello' });
  });

  it('filters comment fields', () => {
    const result = filterByWhitelist('comment', { name: 'Bob', evil: 'x' });
    expect(result).toEqual({ name: 'Bob' });
  });

  it('filters file, page, and knowledge entities', () => {
    expect(filterByWhitelist('file', { filename: 'a.png', extra: 1 })).toEqual({ filename: 'a.png' });
    expect(filterByWhitelist('page', { path: '/about' })).toEqual({ path: '/about' });
    expect(filterByWhitelist('knowledge', { summary: 's' })).toEqual({ summary: 's' });
  });

  it('never allows password as a user filter key', () => {
    expect(filterByWhitelist('user', { name: 'victim_admin', password: '$2a$10$abc' })).toEqual({
      name: 'victim_admin',
    });
  });

  it('filters user, search, view, and smtp entities', () => {
    expect(filterByWhitelist('user', { name: 'alice', evil: 'x' })).toEqual({ name: 'alice' });
    expect(filterByWhitelist('search', { keyword: 'hello', extra: 1 })).toEqual({ keyword: 'hello' });
    expect(filterByWhitelist('view', { ip: '127.0.0.1', extra: 1 })).toEqual({ ip: '127.0.0.1' });
    expect(filterByWhitelist('smtp', { subject: 'hi', extra: 1 })).toEqual({ subject: 'hi' });
  });
});
