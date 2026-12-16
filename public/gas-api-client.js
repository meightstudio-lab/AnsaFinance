(function() {
  'use strict';

  var endpoint = window.ANSA_API_URL;

  function failureError(message) {
    return new Error(message || 'Permintaan Apps Script gagal.');
  }

  function buildRequest(action, args) {
    var payload = {};
    var token = '';
    switch (action) {
      case 'verifyPin':
        payload.pin = args[0];
        payload.includeAppState = args[1] === true;
        break;
      case 'revokeSession':
      case 'getAllTransactions':
        token = args[0];
        break;
      case 'getAppState':
        token = args[0];
        payload.dashboardOnly = args[1] === true;
        break;
      case 'getTransactionsPage':
        token = args[0];
        payload.offset = args[1];
        payload.limit = args[2];
        break;
      case 'saveThemePreference':
        payload.theme = args[0];
        token = args[1];
        break;
      case 'saveTransaction':
      case 'updateTransaction':
        payload.transaction = args[0];
        token = args[1];
        break;
      case 'saveRekening':
      case 'saveKantong':
      case 'saveKategori':
      case 'saveTabungan':
      case 'saveReminder':
        payload.item = args[0];
        token = args[1];
        break;
      case 'deleteTransaction':
      case 'deleteReminder':
      case 'deleteTabungan':
        payload.id = args[0];
        token = args[1];
        break;
      case 'deleteMasterItem':
        payload.kind = args[0];
        payload.id = args[1];
        token = args[2];
        break;
      case 'changePin':
        payload.oldPin = args[0];
        payload.newPin = args[1];
        token = args[2];
        break;
      default:
        throw failureError('Aksi Apps Script tidak didukung: ' + action);
    }

    return { action: action, payload: payload, token: token || '' };
  }

  function invoke(action, args, successHandler, failureHandler) {
    var request;
    try {
      if (!endpoint) throw failureError('URL Apps Script belum dikonfigurasi.');
      request = buildRequest(action, args);
    } catch (error) {
      if (failureHandler) failureHandler(error);
      else console.error('ANSA Finance API:', error);
      return;
    }

    var controller = window.AbortController ? new AbortController() : null;
    var timeout = controller ? setTimeout(function() { controller.abort(); }, 60000) : null;
    var options = {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      redirect: 'follow',
      body: JSON.stringify(request)
    };
    if (controller) options.signal = controller.signal;

    fetch(endpoint, options)
      .then(function(response) {
        return response.text().then(function(text) {
          var body;
          try {
            body = JSON.parse(text);
          } catch (error) {
            throw failureError('Respons Apps Script bukan JSON yang valid.');
          }
          if (!response.ok) throw failureError('Apps Script merespons HTTP ' + response.status + '.');
          if (!body || body.ok !== true) {
            throw failureError(body && body.error && body.error.message);
          }
          return body.result;
        });
      })
      .then(function(result) {
        if (timeout) clearTimeout(timeout);
        if (successHandler) successHandler(result);
      }, function(error) {
        if (timeout) clearTimeout(timeout);
        var message = error && error.name === 'AbortError'
          ? 'Permintaan Apps Script melewati batas waktu.'
          : (error && error.message ? error.message : String(error));
        var requestError = failureError(message);
        if (failureHandler) failureHandler(requestError);
        else console.error('ANSA Finance API:', requestError);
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
})();
