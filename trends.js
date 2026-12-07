// Draws the two workforce line charts and their tables from eurostat-data.js.
(function () {
  "use strict";

  var data = window.EUROSTAT_DATA;
  var years = data.years;
  var countries = data.countries;

  var ALWAYS = ["EU27_2020", "PL"];                 // always shown
  var DEFAULT_PICKS = ["DE", "CZ", "SE", "RO"];     // ticked when the page opens
  var MAX_PICKS = 6;
  var SHORT = { EU27_2020: "EU" };                  // short names for chart labels

  // Colour slots 1-8 (defined in style.css). EU and Poland keep 1 and 2.
  // Other countries get the lowest free slot when ticked and keep it until unticked,
  // so a line never changes colour when you add or remove another country.
  var slotOf = { EU27_2020: 1, PL: 2 };
  var picked = [];

  function shortName(code) { return SHORT[code] || countries[code].name; }
  function fmt(v, digits) { return v === null ? "–" : v.toFixed(digits); }

  function freeSlot() {
    for (var s = 3; s <= 8; s++) {
      var used = picked.some(function (c) { return slotOf[c] === s; });
      if (!used) return s;
    }
    return null;
  }

  function shown() { return ALWAYS.concat(picked); }

  // ---------- Checkbox list ----------
  var checks = document.getElementById("country-checks");
  var status = document.getElementById("pick-status");

  Object.keys(countries)
    .filter(function (c) { return ALWAYS.indexOf(c) === -1; })
    .sort(function (a, b) { return countries[a].name.localeCompare(countries[b].name); })
    .forEach(function (code) {
      var label = document.createElement("label");
      var box = document.createElement("input");
      box.type = "checkbox";
      box.value = code;
      label.appendChild(box);
      label.appendChild(document.createTextNode(" " + countries[code].name));
      checks.appendChild(label);

      box.addEventListener("change", function () {
        if (box.checked) {
          if (picked.length >= MAX_PICKS) {
            box.checked = false;
            status.textContent = "You can compare up to " + MAX_PICKS +
              " countries. Untick one first, then tick " + countries[code].name + ".";
            return;
          }
          slotOf[code] = freeSlot();
          picked.push(code);
          status.textContent = "Added " + countries[code].name + ". " + countText();
        } else {
          picked = picked.filter(function (c) { return c !== code; });
          delete slotOf[code];
          status.textContent = "Removed " + countries[code].name + ". " + countText();
        }
        renderAll();
      });
    });

  function countText() {
    return "Showing the EU, Poland and " + picked.length + " more " +
      (picked.length === 1 ? "country" : "countries") + ".";
  }

  DEFAULT_PICKS.forEach(function (code) {
    var box = checks.querySelector('input[value="' + code + '"]');
    box.checked = true;
    slotOf[code] = freeSlot();
    picked.push(code);
  });

  // ---------- Legend ----------
  function renderLegend() {
    var list = document.getElementById("trend-legend");
    list.textContent = "";
    shown().forEach(function (code) {
      var li = document.createElement("li");
      var sw = document.createElement("span");
      sw.className = "swatch";
      sw.style.background = "var(--s" + slotOf[code] + ")";
      sw.setAttribute("aria-hidden", "true");
      li.appendChild(sw);
      li.appendChild(document.createTextNode(countries[code].name));
      list.appendChild(li);
    });
    document.getElementById("pick-count").textContent = "(" + picked.length + " of " + MAX_PICKS + " picked)";
  }

  // ---------- Line chart (plain SVG, no library) ----------
  var SVG = "http://www.w3.org/2000/svg";
  function svgEl(tag, attrs) {
    var node = document.createElementNS(SVG, tag);
    for (var k in attrs) node.setAttribute(k, attrs[k]);
    return node;
  }

  function niceRange(values, fromZero) {
    var min = Math.min.apply(null, values), max = Math.max.apply(null, values);
    var span = max - min || 1;
    var step = [1, 2, 5, 10, 20].find(function (s) { return span / s <= 6; }) || 20;
    var lo = fromZero ? 0 : Math.floor((min - span * 0.05) / step) * step;
    var hi = Math.ceil((max + span * 0.05) / step) * step;
    return { lo: Math.max(0, lo), hi: hi, step: step };
  }

  function drawChart(containerId, field, unitLabel) {
    var box = document.getElementById(containerId);
    box.textContent = "";
    var width = Math.max(300, box.clientWidth);
    var narrow = width < 520;
    var height = narrow ? 240 : 300;
    var m = { top: 12, right: narrow ? 96 : 130, bottom: 28, left: 36 };
    var w = width - m.left - m.right, h = height - m.top - m.bottom;

    var codes = shown();
    var all = [];
    codes.forEach(function (c) { countries[c][field].forEach(function (v) { if (v !== null) all.push(v); }); });
    var r = niceRange(all, field === "share");
    var x = function (i) { return m.left + (i / (years.length - 1)) * w; };
    var y = function (v) { return m.top + h - ((v - r.lo) / (r.hi - r.lo)) * h; };

    var svg = svgEl("svg", { width: width, height: height, viewBox: "0 0 " + width + " " + height });

    // Gridlines and y-axis labels
    for (var t = r.lo; t <= r.hi + 1e-9; t += r.step) {
      svg.appendChild(svgEl("line", { x1: m.left, x2: m.left + w, y1: y(t), y2: y(t), class: t === r.lo ? "axis" : "grid" }));
      var lab = svgEl("text", { x: m.left - 6, y: y(t) + 4, class: "tick", "text-anchor": "end" });
      lab.textContent = t + "%";
      svg.appendChild(lab);
    }
    // Year labels
    years.forEach(function (yr, i) {
      var every = narrow ? 7 : 2;
      if (i % every !== 0 && i !== years.length - 1) return;
      var lab = svgEl("text", { x: x(i), y: m.top + h + 18, class: "tick", "text-anchor": "middle" });
      lab.textContent = yr;
      svg.appendChild(lab);
    });

    // Lines (a gap where a year has no data)
    var ends = [];
    codes.forEach(function (code) {
      var vals = countries[code][field];
      var d = "", pen = false, last = null;
      vals.forEach(function (v, i) {
        if (v === null) { pen = false; return; }
        d += (pen ? "L" : "M") + x(i).toFixed(1) + "," + y(v).toFixed(1);
        pen = true; last = i;
      });
      var color = "var(--s" + slotOf[code] + ")";
      svg.appendChild(svgEl("path", { d: d, class: "series", style: "stroke:" + color }));
      if (last !== null) {
        svg.appendChild(svgEl("circle", { cx: x(last), cy: y(vals[last]), r: 4, class: "end-dot", style: "fill:" + color }));
        ends.push({ code: code, x: x(last), y: y(vals[last]), color: color });
      }
    });

    // Name labels at the line ends, nudged apart so they don't overlap
    ends.sort(function (a, b) { return a.y - b.y; });
    var gap = 14;
    for (var i = 1; i < ends.length; i++) {
      if (ends[i].y - ends[i - 1].y < gap) ends[i].y = ends[i - 1].y + gap;
    }
    var overflow = ends.length ? ends[ends.length - 1].y - (m.top + h) : 0;
    if (overflow > 0) ends.forEach(function (e) { e.y -= overflow; });
    ends.forEach(function (e) {
      svg.appendChild(svgEl("rect", { x: m.left + w + 10, y: e.y - 4, width: 8, height: 8, rx: 2, style: "fill:" + e.color }));
      var lab = svgEl("text", { x: m.left + w + 22, y: e.y + 4, class: "end-label" });
      lab.textContent = shortName(e.code);
      svg.appendChild(lab);
    });

    // Hover: a vertical line and a box listing every value for that year
    var cross = svgEl("line", { y1: m.top, y2: m.top + h, class: "cross", visibility: "hidden" });
    svg.appendChild(cross);
    var tip = document.createElement("div");
    tip.className = "chart-tip";
    tip.hidden = true;

    function showAt(clientX) {
      var rect = svg.getBoundingClientRect();
      var i = Math.round(((clientX - rect.left - m.left) / w) * (years.length - 1));
      i = Math.max(0, Math.min(years.length - 1, i));
      cross.setAttribute("x1", x(i)); cross.setAttribute("x2", x(i));
      cross.setAttribute("visibility", "visible");
      tip.textContent = "";
      var head = document.createElement("strong");
      head.textContent = years[i];
      tip.appendChild(head);
      codes.slice().sort(function (a, b) {
        return (countries[b][field][i] || -1) - (countries[a][field][i] || -1);
      }).forEach(function (code) {
        var row = document.createElement("div");
        var sw = document.createElement("span");
        sw.className = "swatch";
        sw.style.background = "var(--s" + slotOf[code] + ")";
        row.appendChild(sw);
        row.appendChild(document.createTextNode(shortName(code) + ": " + fmt(countries[code][field][i], 1) + (countries[code][field][i] === null ? "" : "%")));
        tip.appendChild(row);
      });
      tip.hidden = false;
      var left = x(i) + 12;
      if (left + 170 > width) left = x(i) - 182;
      tip.style.left = Math.max(0, left) + "px";
      tip.style.top = m.top + "px";
    }
    function hide() { cross.setAttribute("visibility", "hidden"); tip.hidden = true; }
    svg.addEventListener("pointermove", function (e) { showAt(e.clientX); });
    svg.addEventListener("pointerdown", function (e) { showAt(e.clientX); });
    svg.addEventListener("pointerleave", hide);

    box.appendChild(svg);
    box.appendChild(tip);
  }

  // ---------- Tables (what screen readers and keyboard users read) ----------
  function yearTable(tableId, field) {
    var table = document.getElementById(tableId);
    var caption = table.querySelector("caption");
    table.textContent = "";
    table.appendChild(caption);
    var thead = document.createElement("thead");
    var hr = document.createElement("tr");
    var corner = document.createElement("th");
    corner.scope = "col";
    corner.textContent = "Country";
    hr.appendChild(corner);
    years.forEach(function (yr) {
      var th = document.createElement("th");
      th.scope = "col";
      th.textContent = yr;
      hr.appendChild(th);
    });
    thead.appendChild(hr);
    table.appendChild(thead);
    var tbody = document.createElement("tbody");
    shown().forEach(function (code) {
      var tr = document.createElement("tr");
      var th = document.createElement("th");
      th.scope = "row";
      th.textContent = countries[code].name;
      tr.appendChild(th);
      countries[code][field].forEach(function (v) {
        var td = document.createElement("td");
        td.textContent = fmt(v, 1);
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
  }

  function peopleTable() {
    var table = document.getElementById("table-people");
    var caption = table.querySelector("caption");
    table.textContent = "";
    table.appendChild(caption);
    var thead = document.createElement("thead");
    thead.innerHTML = '<tr><th scope="col">Country</th><th scope="col">2011</th><th scope="col">2025</th><th scope="col">Change</th></tr>';
    table.appendChild(thead);
    var tbody = document.createElement("tbody");
    var n = years.length - 1;
    shown().forEach(function (code) {
      var c = countries[code];
      var first = c.thousands[0], last = c.thousands[n];
      var tr = document.createElement("tr");
      var th = document.createElement("th");
      th.scope = "row";
      th.textContent = c.name;
      tr.appendChild(th);
      [first, last].forEach(function (v) {
        var td = document.createElement("td");
        td.textContent = v === null ? "–" : Math.round(v * 1000).toLocaleString("en-US");
        tr.appendChild(td);
      });
      var ch = document.createElement("td");
      ch.textContent = (first && last) ? (last >= first ? "+" : "−") + Math.abs(Math.round((last / first - 1) * 100)) + "%" : "–";
      tr.appendChild(ch);
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
  }

  // ---------- Key facts for the EU and Poland ----------
  function facts() {
    var n = years.length - 1;
    var pl = countries.PL, eu = countries.EU27_2020;
    var people = function (v) { return Math.round(v * 1000).toLocaleString("en-US"); };
    document.getElementById("trend-facts").textContent =
      "In Poland, the number of ICT specialists grew from " + people(pl.thousands[0]) + " in " + years[0] +
      " to " + people(pl.thousands[n]) + " in " + years[n] + ", from " + fmt(pl.share[0], 1) + "% to " +
      fmt(pl.share[n], 1) + "% of all working people. In the EU, the share went from " + fmt(eu.share[0], 1) +
      "% to " + fmt(eu.share[n], 1) + "%. In Poland, the share of ICT specialists aged under 35 fell from " +
      fmt(pl.under35[0], 1) + "% to " + fmt(pl.under35[n], 1) + "%.";
  }

  function renderAll() {
    renderLegend();
    drawChart("chart-share", "share");
    drawChart("chart-age", "under35");
    yearTable("table-share", "share");
    yearTable("table-age", "under35");
    peopleTable();
  }

  // Redraw the charts when the window size changes (for example, turning a phone)
  var resizeTimer;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      drawChart("chart-share", "share");
      drawChart("chart-age", "under35");
    }, 150);
  });

  facts();
  renderAll();
})();
