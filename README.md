# UK Migration Monitor

Responsive, static analytical website using ONS, Home Office, UKVI and HMRC statistics.

## Open the website

Open `index.html` directly, or run a local server:

```powershell
python -m http.server 8080
```

Then visit `http://localhost:8080`.

### Run and test in Codex Cloud

The current dashboard preview uses the GitHub checkout on the Codex cloud machine. Python serves the site from that machine, and its localhost address is available inside the cloud environment. A public deployment would use a separate hosting service such as GitHub Pages.

Start the server in the cloud terminal.

```sh
cd /workspace/uk-migration-monitor
python3 -m http.server 3000 --bind 0.0.0.0
```

Open `http://127.0.0.1:3000/` in a browser running in the cloud environment. No build or dependency installation is required.

- Confirm the UK Migration Monitor dashboard loads and its JavaScript and CSS requests succeed.
- Select the Health and Care route in the visa-cost calculator and set the number of people to two. The displayed total should be £648.
- Search for India in the nationality explorer. The table should show one matching row.

## Included

- ONS long-term immigration, emigration and net migration
- Home Office monthly visa applications through June 2026
- 2026 immigration-system, asylum, returns, settlement and citizenship snapshot
- Mid-2024 UK-born versus non-UK-born context and separately labelled four-nation census ethnicity evidence
- Legal-route fees effective 8 April 2026 and IHS rates
- Interactive route-cost calculator and common pathway diagrams
- Clear comparison of regular visas, irregular entry routes and asylum claims
- HMRC nationality tax evidence and a separately labelled 2026–27 PAYE scenario
- HM Treasury public-spending breakdown by function
- ONS household tax-and-benefit averages by ethnicity, with clear comparability limits
- DWP Universal Credit claimant shares by recorded immigration status
- Country explorer covering 205 nationalities and official aggregates, with YE March 2026 non-visitor visa grants, asylum claimants and home-country returns
- British, Irish and mutually exclusive analytical region comparisons, plus 2019–20 HMRC tax and taxpayer fields where published
- Configurable feedback form
- Manual and weekly data-health checker with a written report
- CSV downloads, responsive navigation, keyboard-accessible charts and source register

## Refresh monthly visa data

Run:

```powershell
python update_data.py
```

The script finds the newest GOV.UK monthly release, downloads its official ODS table, parses it using the Python standard library and safely replaces the monthly dataset in `data.js`. Review the release notes after updating because government schemas and definitions can change.

For the wider weekly source check, run `python refresh_all_data.py`. See `UPDATE_GUIDE.md` for the Windows weekly-task option and feedback configuration.

## Refresh the MP directory

Run `python3 update_mp_data.py` to refresh the bundled constituency directory after an election, by-election or contact change. The script reads UK Parliament’s Members API, checks that the directory is complete and replaces `mp-data.js` only after a successful download. The constituency picker works with the bundled directory. The optional postcode search needs a live connection.

The **Publish and refresh dashboard** GitHub Actions workflow checks the Home Office and Parliament daily and commits changes to the default branch. It can also be run manually from the Actions tab. The directory date identifies the bundled snapshot. A check with unchanged records creates no commit.

The workflow deploys the site to GitHub Pages on pushes to `main` and when a scheduled run finds updated data. Set the Pages source to **GitHub Actions**. The scheduled refresh needs permission to commit data updates to the default branch.

## Important distinctions

- A visa is permission, not proof of arrival or long-term residence.
- Passenger arrivals count journeys and include visitors and British nationals.
- ONS long-term migration uses a 12-month residence definition.
- An asylum claim is not a visa application and can follow regular or irregular arrival.
- HMRC's dedicated non-UK-national tax series currently ends at 2019–20; later values are not interpolated.
- The Home Office and HMRC datasets cannot be linked person-by-person, so the site does not claim that recent arrivals are the same people shown in the tax data.
- Calculators are scenarios, not official estimates or immigration advice.
