# Data refresh and validation

Run `python refresh_all_data.py`, or double-click `run_update_now.cmd`.

The checker refreshes the monthly visa table, confirms each configured official source is reachable, checks required website files, and writes `data-health.json` plus `LAST_UPDATE_REPORT.md`. A pass means the checks succeeded; it does not mean every publisher released new data.

To create a Windows weekly task, run:

```powershell
.\install_weekly_update.ps1
```

The default is Sunday at 09:00. For a public site, a scheduled hosting or CI job is more reliable than a home computer. Review changes before publication when an official spreadsheet changes its structure or definitions.

For feedback and £1 support, add a form endpoint or email address and a payment-provider link in `site-config.js`. Never place secret keys in this static website. Publish a privacy notice before collecting names or email addresses.
