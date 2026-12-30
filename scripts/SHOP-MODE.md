# Shop launch

From the repository root, run one command to update the static pages.

- Hide unpublished details with `node scripts/shop-mode.cjs prelaunch`
- Restore them with `node scripts/shop-mode.cjs live`

Run `node scripts/build.cjs` to refresh dist. Preview the pages and publish the changed HTML through the normal Git workflow. The mode persists across builds.

Before going live, verify the saved prices, hours, and staff details in shop-live.json, including the placeholder email address. If hours change, also update the footer in shop-mode.cjs and the live status logic in assets/js/shop-hours.js. Keep the launch comments intact. This is a display switch. The repository and its history still contain the original details.
