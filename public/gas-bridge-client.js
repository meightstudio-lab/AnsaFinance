(function() {
  'use strict';

  var channel = 'ansa-finance-bridge';
  var trustedGasOrigin = function(origin) {
    try {
      var hostname = new URL(origin).hostname;
      return hostname === 'script.google.com' ||
        hostname === 'script.googleusercontent.com' ||
        hostname.endsWith('.script.googleusercontent.com');
    } catch (error) {
      return false;
    }
  };
  var bridgeFrame = null;
  var bridgeOrigin = '';
  var requestCounter = 0;
  var pendingRequests = Object.create(null);
  var queuedRequests = [];
  var helloTimer = null;

  function reportFailure(error) {
    if (window.console && console.error) console.error('ANSA Apps Script bridge:', error);
  }

  function postToBridge(message) {
    if (!bridgeFrame || !bridgeFrame.contentWindow) {
      queuedRequests.push(message);
      return;
    }
    if (bridgeOrigin) {
      bridgeFrame.contentWindow.postMessage(message, bridgeOrigin);
    } else {
      queuedRequests.push(message);
    }
  }

  function flushQueue() {
    var pending = queuedRequests.splice(0);
    pending.forEach(function(message) {
      bridgeFrame.contentWindow.postMessage(message, bridgeOrigin);
    });
  }

  function sendHello() {
    if (!bridgeFrame || !bridgeFrame.contentWindow || bridgeOrigin) return;
    bridgeFrame.contentWindow.postMessage({ channel: channel, type: 'hello' }, '*');
  }

  function onMessage(event) {
    if (!bridgeFrame || event.source !== bridgeFrame.contentWindow || !trustedGasOrigin(event.origin)) return;
    var response = event.data;
    if (!response || response.channel !== channel) return;
    if (response.type === 'ready') {
      bridgeOrigin = event.origin;
      if (helloTimer) {
        clearInterval(helloTimer);
        helloTimer = null;
      }
      flushQueue();
      return;
    }
    if (typeof response.requestId !== 'string') return;

    var request = pendingRequests[response.requestId];
    if (!request) return;
    clearTimeout(request.timeout);
    delete pendingRequests[response.requestId];
    if (response.success) {
      if (request.success) request.success(response.value);
    } else if (request.failure) {
      request.failure(new Error(response.error && response.error.message || 'Permintaan Apps Script gagal.'));
    } else {
      reportFailure(response.error && response.error.message || 'Permintaan Apps Script gagal.');
    }
  }

  function initializeBridge() {
    bridgeFrame = document.getElementById('gas-api-bridge');
    if (!bridgeFrame) {
      document.addEventListener('DOMContentLoaded', initializeBridge, { once: true });
      return;
    }
    window.addEventListener('message', onMessage);
    bridgeFrame.addEventListener('load', sendHello);
    sendHello();
    helloTimer = setInterval(sendHello, 700);
  }

  function invoke(method, args, success, failure) {
    requestCounter++;
    var requestId = Date.now().toString(36) + '-' + requestCounter.toString(36);
    var timeout = setTimeout(function() {
      var request = pendingRequests[requestId];
      if (!request) return;
      delete pendingRequests[requestId];
      var error = new Error('Koneksi ke Apps Script timeout. Periksa login Google dan coba lagi.');
      if (request.failure) request.failure(error);
      else reportFailure(error);
    }, 60000);

    pendingRequests[requestId] = { success: success, failure: failure, timeout: timeout };
    postToBridge({
      channel: channel,
      requestId: requestId,
      method: method,
      args: args
    });
  }

  function createRunner(successHandler, failureHandler) {
    var handlers = {
      withSuccessHandler: function(handler) {
        return createRunner(handler, failureHandler);
      },
      withFailureHandler: function(handler) {
        return createRunner(successHandler, handler);
      }
    };
    return new Proxy(handlers, {
      get: function(target, property) {
        if (property in target) return target[property];
        if (typeof property !== 'string' || property === 'then') return undefined;
        return function() {
          invoke(property, Array.prototype.slice.call(arguments), successHandler, failureHandler);
        };
      }
    });
  }

  window.google = window.google || {};
  window.google.script = window.google.script || {};
  window.google.script.run = createRunner(null, null);
  initializeBridge();
})();
