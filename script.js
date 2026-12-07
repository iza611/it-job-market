// Draws the chart and table from the numbers in data.js.
(function () {
  "use strict";

  var data = window.SURVEY_DATA;

  var placeNames = { world: "the world", europe: "Europe", poland: "Poland" };
  var roleNames = { all: "all IT roles", data_ai: "data and AI roles" };

  var dollars = new Intl.NumberFormat("en-US", {
    style: "currency", currency: "USD", maximumFractionDigits: 0
  });

  // Read which radio button is ticked in a group
  function chosen(name) {
    return document.querySelector('input[name="' + name + '"]:checked').value;
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function render() {
    var region = chosen("region");
    var roles = chosen("roles");
    var group = data.groups[region + "_" + roles];
    var cells = group.cells;
    var description = roleNames[roles] + " in " + placeNames[region];

    // The longest bar is the highest median in the current view
    var max = 0;
    cells.forEach(function (c) { if (c.median && c.median > max) max = c.median; });

    // ----- Chart -----
    document.getElementById("chart-title").textContent =
      "Median yearly pay by years of experience: " + description;

    var chart = document.getElementById("chart");
    chart.textContent = "";
    cells.forEach(function (c) {
      var row = el("div", "chart-row" + (c.band === "All levels" ? " is-total" : ""));
      row.appendChild(el("span", "chart-label", c.band));
      var track = el("div", "chart-track");
      if (c.median) {
        var bar = el("div", "chart-bar");
        bar.style.width = Math.max(1, (c.median / max) * 70) + "%";
        track.appendChild(bar);
        track.appendChild(el("span", "chart-value", dollars.format(c.median)));
        row.title = c.band + ": median " + dollars.format(c.median) +
          ", middle half " + dollars.format(c.p25) + " to " + dollars.format(c.p75) +
          " (" + c.n + " people)";
      } else {
        track.appendChild(el("span", "chart-missing", "Too few answers (" + c.n + ")"));
      }
      row.appendChild(track);
      chart.appendChild(row);
    });

    // ----- Table (what screen readers use) -----
    document.getElementById("table-caption").textContent =
      "Yearly pay by years of experience, " + description;

    var tbody = document.querySelector("#data-table tbody");
    tbody.textContent = "";
    cells.forEach(function (c) {
      var tr = el("tr");
      var th = el("th", "", c.band);
      th.scope = "row";
      tr.appendChild(th);
      if (c.median) {
        tr.appendChild(el("td", "", dollars.format(c.median)));
        tr.appendChild(el("td", "", dollars.format(c.p25) + " to " + dollars.format(c.p75)));
      } else {
        tr.appendChild(el("td", "", "Too few answers"));
        tr.appendChild(el("td", "", "Not shown"));
      }
      tr.appendChild(el("td", "", c.n.toLocaleString("en-US")));
      tbody.appendChild(tr);
    });

    // ----- One-sentence summary, read out after each change -----
    var shown = cells.filter(function (c) { return c.median && c.band !== "All levels"; });
    var text = "Showing " + description + ", based on " + group.total.toLocaleString("en-US") + " answers.";
    if (shown.length >= 2) {
      var first = shown[0], last = shown[shown.length - 1];
      text += " Median pay goes from " + dollars.format(first.median) + " (" + first.band +
        ") to " + dollars.format(last.median) + " (" + last.band + ").";
    } else {
      text += " Too few people answered to compare experience levels.";
    }
    document.getElementById("summary").textContent = text;
  }

  document.querySelectorAll('.controls input[type="radio"]').forEach(function (input) {
    input.addEventListener("change", render);
  });

  render();
})();
