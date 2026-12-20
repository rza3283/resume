/*
 * Live visitor counter.
 *
 * Set API_URL to your endpoint (e.g. an API Gateway + Lambda + DynamoDB URL).
 * Expected behavior: a POST (or GET, see METHOD) request increments the count
 * and returns JSON such as {"count": 123}. Field names accepted: count,
 * visitors, visitor_count, views.
 *
 * If API_URL is empty or the request fails, the counter stays hidden and the
 * rest of the page is unaffected.
 */
(function () {
  "use strict";

  var API_URL = "";      // e.g. "https://abc123.execute-api.us-east-1.amazonaws.com/prod/visitors"
  var METHOD = "POST";   // "POST" to increment and return; "GET" to only read
  var TIMEOUT_MS = 5000;

  var footer = document.getElementById("visitor-footer");
  var output = document.getElementById("visitor-count");
  if (!footer || !output || !API_URL) return;

  function pickCount(data) {
    var keys = ["count", "visitors", "visitor_count", "views"];
    for (var i = 0; i < keys.length; i++) {
      var value = Number(data && data[keys[i]]);
      if (isFinite(value)) return value;
    }
    // Some Lambda proxy setups wrap the payload as a JSON string in "body".
    if (data && typeof data.body === "string") {
      try { return pickCount(JSON.parse(data.body)); } catch (e) { /* ignore */ }
    }
    return null;
  }

  var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  var timer = controller ? setTimeout(function () { controller.abort(); }, TIMEOUT_MS) : null;

  fetch(API_URL, {
    method: METHOD,
    headers: { "Accept": "application/json" },
    signal: controller ? controller.signal : undefined
  })
    .then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    })
    .then(function (data) {
      var count = pickCount(data);
      if (count === null) throw new Error("Unexpected response shape");
      output.textContent = count.toLocaleString();
      footer.hidden = false;
    })
    .catch(function (err) {
      console.warn("Visitor counter unavailable:", err);
    })
    .finally(function () {
      if (timer) clearTimeout(timer);
    });
})();
