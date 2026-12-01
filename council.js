(() => {
  const search = document.getElementById("council-search");
  const select = document.getElementById("council-select");
  const result = document.getElementById("council-result");
  const sourceRow = document.getElementById("council-source-row");
  const sourceLink = document.getElementById("council-source");
  const { councils, sources } = window.COUNCIL_CENSUS;
  const number = new Intl.NumberFormat("en-GB");
  const percent = new Intl.NumberFormat("en-GB", {
    style: "percent",
    maximumFractionDigits: 1,
  });
  const normalize = (text) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

  function showResult() {
    const council = councils[select.value];
    sourceRow.hidden = !council;
    if (!council) {
      result.textContent = "";
      return;
    }

    const [name, nation, bornAbroad, residents] = council;
    const { year, label, url, note } = sources[nation];
    result.textContent = `In the ${year} Census, ${number.format(bornAbroad)} residents of ${name} (${percent.format(bornAbroad / residents)}) were born outside the UK.${note ? " " + note : ""}`;
    sourceLink.textContent = label;
    sourceLink.href = url;
  }

  function filterCouncils() {
    const previous = select.value;
    const query = normalize(search.value.trim());
    select.replaceChildren(new Option("Select a council", ""));
    for (const [code, [name, nation]] of Object.entries(councils)) {
      if (normalize(`${name} ${nation}`).includes(query)) {
        select.add(new Option(`${name}, ${nation}`, code));
      }
    }
    select.disabled = select.options.length === 1;
    select.value = [...select.options].some((option) => option.value === previous) ? previous : "";
    showResult();
    if (select.disabled) result.textContent = "No councils match your search.";
  }

  search.addEventListener("input", filterCouncils);
  select.addEventListener("change", showResult);
  filterCouncils();
})();
