import './commands';

interface MapWithUpsert<K, V> extends Map<K, V> {
  getOrInsertComputed?: (key: K, callbackfn: (key: K) => V) => V;
}

beforeEach(() => {
  cy.on('window:before:load', (win) => {
    win.localStorage.setItem('i18nextLng', 'en');

    // Shaka Player 5.3+ uses ES2026 Map.prototype.getOrInsertComputed, which
    // Electron 130 (Cypress's bundled headless browser) does not implement yet.
    const mapProto = win.Map.prototype as MapWithUpsert<unknown, unknown>;
    if (typeof mapProto.getOrInsertComputed !== 'function') {
      mapProto.getOrInsertComputed = function (key, callbackfn) {
        if (this.has(key)) {
          return this.get(key);
        }
        const value = callbackfn(key);
        this.set(key, value);
        return value;
      };
    }

    const weakMapProto = win.WeakMap.prototype as unknown as MapWithUpsert<object, unknown>;
    if (typeof weakMapProto.getOrInsertComputed !== 'function') {
      weakMapProto.getOrInsertComputed = function (key, callbackfn) {
        if (this.has(key)) {
          return this.get(key);
        }
        const value = callbackfn(key);
        this.set(key, value);
        return value;
      };
    }
  });
});
