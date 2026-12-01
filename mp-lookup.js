(() => {
  const form = document.getElementById("mp-lookup");
  const input = document.getElementById("mp-postcode");
  const status = document.getElementById("mp-status");
  const email = document.getElementById("mp-email");
  const profile = document.getElementById("mp-profile");
  const button = form.querySelector("button");
  const constituency = document.getElementById("mp-constituency");
  const fallback = document.getElementById("mp-fallback");
  const parliamentSearch = "https://members.parliament.uk/findyourmp";
  const api = "https://members-api.parliament.uk/api/Members";
  const { checked, members } = window.MP_DIRECTORY;

  document.getElementById("mp-directory-date").textContent = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(checked));
  for (const [seat] of members) constituency.add(new Option(seat, seat));

  function showMember(seat, name, id, officeEmail) {
    status.textContent = `${name}, MP for ${seat}.`;
    profile.href = `https://members.parliament.uk/member/${id}/contact`;
    profile.hidden = false;
    email.hidden = !officeEmail;
    if (officeEmail) {
      email.href = `mailto:${officeEmail}`;
      email.textContent = officeEmail;
    }
  }

  constituency.addEventListener("change", () => {
    const selected = members.find(([seat]) => seat === constituency.value);
    if (selected) {
      showMember(...selected);
    } else {
      status.textContent = "";
      email.hidden = true;
      profile.hidden = true;
    }
  });

  async function getJson(url) {
    const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error("Parliament lookup failed");
    return response.json();
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const postcode = input.value.toUpperCase().replace(/\s/g, "");
    constituency.value = "";
    fallback.href = parliamentSearch;
    email.hidden = true;
    profile.hidden = true;
    if (!/^(?:[A-Z]{1,2}[0-9][A-Z0-9]?|GIR)[0-9][A-Z]{2}$/.test(postcode)) {
      status.textContent = "Enter a full UK postcode, such as SW1A 0AA.";
      return;
    }

    button.disabled = true;
    constituency.disabled = true;
    status.textContent = "Looking up your MP…";
    try {
      const location = postcode.slice(0, -3) + " " + postcode.slice(-3);
      fallback.href = `${parliamentSearch}?${new URLSearchParams({ SearchText: location })}`;
      const query = new URLSearchParams({ Location: location, House: "1", IsCurrentMember: "true" });
      const { items, totalResults } = await getJson(`${api}/Search?${query}`);
      if (totalResults !== 1) {
        status.textContent = "No single MP was found for this postcode. Check it or select your constituency.";
        return;
      }

      const member = items[0].value;
      const seat = member.latestHouseMembership.membershipFrom;
      const savedMember = members.find((row) => row[2] === member.id);
      showMember(seat, member.nameDisplayAs, member.id, savedMember?.[3]);
      const { value: contacts } = await getJson(`${api}/${member.id}/Contact`);
      const officeEmail = contacts.find((entry) => entry.type === "Constituency office" && entry.email)?.email
        ?? contacts.find((entry) => entry.type === "Parliamentary office" && entry.email)?.email;
      showMember(seat, member.nameDisplayAs, member.id, officeEmail);
    } catch {
      status.textContent = profile.hidden
        ? "The postcode lookup is unavailable. Select your constituency to see the saved contact details."
        : status.textContent + " Check their Parliament profile for the latest contact details.";
    } finally {
      button.disabled = false;
      constituency.disabled = false;
    }
  });
})();
