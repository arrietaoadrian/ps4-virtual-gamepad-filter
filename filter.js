(() => {
  "use strict";
  if (window.__ps4VirtualFilterInstalled) return;
  window.__ps4VirtualFilterInstalled = true;

  const VIRTUAL_RE = /product:\s*05c4\b/i; // DualShock 4 virtual de DS4Windows
  const PHYSICAL_RE = /product:\s*09cc\b/i; // Control fisico clon por Bluetooth

  const proto = Navigator.prototype;
  const originalGetGamepads = proto.getGamepads;
  if (typeof originalGetGamepads !== "function") return;

  function rawGamepads() {
    try {
      return Array.from(originalGetGamepads.call(navigator) || []);
    } catch (_) {
      return [];
    }
  }

  function isVirtual(pad) {
    return !!(pad && typeof pad.id === "string" && VIRTUAL_RE.test(pad.id));
  }

  function isPhysical(pad) {
    return !!(pad && typeof pad.id === "string" && PHYSICAL_RE.test(pad.id));
  }

  function hasVirtual(pads) {
    return pads.some(isVirtual);
  }

  function filteredGamepads() {
    const pads = rawGamepads();
    if (!hasVirtual(pads)) return pads;
    return pads.map((pad) => (isPhysical(pad) ? null : pad));
  }

  function defineHiddenGetter(obj, prop, value) {
    try {
      Object.defineProperty(obj, prop, {
        value,
        configurable: true,
        writable: true,
      });
    } catch (_) {
      try {
        obj[prop] = value;
      } catch (_) {}
    }
  }

  defineHiddenGetter(proto, "getGamepads", function getGamepads() {
    return filteredGamepads();
  });

  // Evita que la pagina reciba el evento gamepadconnected del control fisico
  // cuando el DualShock 4 virtual ya esta presente.
  const wrappedListeners = new WeakMap();

  function shouldSuppressConnected(event) {
    try {
      const pad = event && event.gamepad;
      if (!isPhysical(pad)) return false;
      return hasVirtual(rawGamepads());
    } catch (_) {
      return false;
    }
  }

  const originalAdd = EventTarget.prototype.addEventListener;
  const originalRemove = EventTarget.prototype.removeEventListener;
  if (typeof originalAdd === "function") {
    EventTarget.prototype.addEventListener = function addEventListener(type, listener, options) {
      if (type === "gamepadconnected" && listener != null) {
        let wrapped = wrappedListeners.get(listener);
        if (!wrapped) {
          wrapped = function (event) {
            if (shouldSuppressConnected(event)) return;
            if (typeof listener === "function") return listener.call(this, event);
            if (typeof listener.handleEvent === "function") return listener.handleEvent(event);
          };
          wrappedListeners.set(listener, wrapped);
        }
        return originalAdd.call(this, type, wrapped, options);
      }
      return originalAdd.call(this, type, listener, options);
    };
    if (typeof originalRemove === "function") {
      EventTarget.prototype.removeEventListener = function removeEventListener(type, listener, options) {
        if (type === "gamepadconnected" && listener != null) {
          const wrapped = wrappedListeners.get(listener);
          if (wrapped) return originalRemove.call(this, type, wrapped, options);
        }
        return originalRemove.call(this, type, listener, options);
      };
    }
  }
})();
