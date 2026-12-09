import Resolver from '@forge/resolver';

const resolver = new Resolver();

// Hello-world resolver (T02 template). Replaced by getEpicSignals in T06.
resolver.define('getText', () => {
  return 'ShipCheck ready';
});

export const handler = resolver.getBindings();
