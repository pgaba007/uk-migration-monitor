const NATIONALITY = window.NATIONALITY_DATA;

if (NATIONALITY) {
  const regionOrder = [
    "British",
    "Irish",
    "Other Europe",
    "Middle East",
    "Rest of Asia",
    "Africa",
    "Americas",
    "Oceania",
    "Other or unknown"
  ];
  const metricLabels = {
    visas: "Non-visitor visa grants",
    asylum: "Asylum claimants",
    homeReturns: "Returns to home country",
    taxPayersK: "Income Tax taxpayers",
    taxNICm: "Income Tax + NICs"
  };
  const regionSelect = document.getElementById("nationalityRegion");
  const metricSelect = document.getElementById("regionMetric");
  const sortSelect = document.getElementById("nationalitySort");
  const searchInput = document.getElementById("nationalitySearch");
  const tableBody = document.querySelector("#nationalityTable tbody");
  const resultCount = document.getElementById("nationalityCount");
  const showAllButton = document.getElementById("showAllNationalities");
  let showAll = false;

  regionOrder.forEach(region => {
    const option = document.createElement("option");
    option.value = region;
    option.textContent = region;
    regionSelect.append(option);
  });

  const numeric = value => value === null || value === undefined ? null : Number(value);
  const displayValue = (value, metric) => {
    if (value === null || value === undefined) return '<span class="not-published">Not published</span>';
    if (metric === "taxNICm") return `£${fmt(value)}m`;
    if (metric === "taxPayersK") return `${fmt(value)}k`;
    return fmt(value);
  };

  function regionTotals(metric) {
    const totals = Object.fromEntries(regionOrder.map(region => [region, 0]));
    NATIONALITY.countries.forEach(row => {
      const value = numeric(row[metric]);
      if (value !== null) totals[row.region] = (totals[row.region] || 0) + value;
    });
    if (metric === "taxNICm") {
      Object.entries(NATIONALITY.taxUnallocatedByRegion || {}).forEach(([region, value]) => {
        totals[region] = (totals[region] || 0) + value;
      });
    }
    return totals;
  }

  function renderRegions() {
    const metric = metricSelect.value;
    const totals = regionTotals(metric);
    const maximum = Math.max(...Object.values(totals), 1);
    const chart = document.getElementById("regionChart");
    chart.innerHTML = "";
    regionOrder.forEach(region => {
      const row = document.createElement("div");
      row.className = "region-row";
      row.innerHTML = `<span>${region}</span><div class="region-track"><div class="region-fill" style="--w:${(totals[region] / maximum) * 100}%"></div></div><b>${displayValue(totals[region], metric)}</b>`;
      chart.append(row);
    });
    document.getElementById("regionChartTitle").textContent = `${metricLabels[metric]} by analytical region`;
  }

  function filteredRows() {
    const region = regionSelect.value;
    const query = searchInput.value.trim().toLocaleLowerCase("en-GB");
    const metric = sortSelect.value;
    return NATIONALITY.countries
      .filter(row => (!region || row.region === region) && (!query || row.country.toLocaleLowerCase("en-GB").includes(query)))
      .sort((a, b) => {
        const difference = (numeric(b[metric]) ?? -1) - (numeric(a[metric]) ?? -1);
        return difference || a.country.localeCompare(b.country, "en-GB");
      });
  }

  function renderTable() {
    const rows = filteredRows();
    const visible = showAll ? rows : rows.slice(0, 40);
    tableBody.innerHTML = "";
    visible.forEach(row => {
      const tr = document.createElement("tr");
      const visaValue = row.country === "United Kingdom" ? '<span class="not-published">Not applicable</span>' : displayValue(row.visas, "visas");
      tr.innerHTML = `<td>${row.country}</td><td><small>${row.region}</small></td><td>${visaValue}</td><td>${displayValue(row.asylum, "asylum")}</td><td>${displayValue(row.homeReturns, "homeReturns")}</td><td>${displayValue(row.taxPayersK, "taxPayersK")}</td><td>${displayValue(row.taxNICm, "taxNICm")}</td>`;
      tableBody.append(tr);
    });
    resultCount.textContent = `Showing ${visible.length} of ${rows.length} nationalities`;
    showAllButton.hidden = rows.length <= 40;
    showAllButton.textContent = showAll ? "Show first 40" : "Show all";
  }

  metricSelect.addEventListener("change", renderRegions);
  regionSelect.addEventListener("change", () => { showAll = false; renderTable(); });
  sortSelect.addEventListener("change", renderTable);
  searchInput.addEventListener("input", () => { showAll = false; renderTable(); });
  showAllButton.addEventListener("click", () => { showAll = !showAll; renderTable(); });
  document.getElementById("downloadNationality").addEventListener("click", () => {
    const rows = filteredRows();
    saveCSV("uk-migration-by-nationality.csv", [
      ["Nationality", "Analytical region", "Non-visitor visa grants YE March 2026", "Asylum claimants YE March 2026", "Returns to home country YE March 2026", "Income Tax taxpayers 2019-20 thousands", "Income Tax and NICs 2019-20 GBP million"],
      ...rows.map(row => [row.country, row.region, row.visas ?? "", row.asylum ?? "", row.homeReturns ?? "", row.taxPayersK ?? "", row.taxNICm ?? ""])
    ]);
  });

  renderRegions();
  renderTable();
}
