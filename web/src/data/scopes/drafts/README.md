# Scope drafts (not on the public map)

Files here are **starting points for tracing**, in the `/editor` export format. Nothing in this
folder is imported by the app. The public map reads only `../scopes.json`, which stays empty
until scopes are traced from an official boundary and reviewed by pull request (owner decision,
28 Nov 2026).

## `hittin-approx.geojson`

Two assumed extents inside the Hittin district (حي حطين), both `status: "demo"`:

| Feature | What it stands for | How the shape was made |
|---|---|---|
| `hittin-wh-approx` | Wadi Hanifah urban code | 700 m in from the King Khalid Road edge, plus a 1.4 km radius at the King Khalid × Northern Ring corner. About 3.8 km². |
| `hittin-sb-approx` | Sports Boulevard urban code | 400 m on each side of Prince Mohammed bin Salman Road, which crosses the middle of the district. About 3.4 km². |

They overlap where that road meets King Khalid Road on the west edge (about 0.56 km²).

**Correction, 30 Nov 2026.** The first version of this file (PR #74) drew the Sports Boulevard band
along the district's *north* edge, on the assumption that the north edge was Prince Mohammed bin
Salman Road. That was wrong. On OpenStreetMap the road runs through the middle of the district
and crosses Prince Turki bin Abdulaziz I Road near 24.7621, 46.6007; the north edge is Imam Saud
bin Faisal Road. Prince Turki I Road also runs through the district, so it is not the east edge.
The band was redrawn on the road.

What is and is not known:

- **Sourced:** the Hittin outline the shapes are clipped to, from the open dataset
  [homaily/Saudi-Arabia-Regions-Cities-and-Districts](https://github.com/homaily/Saudi-Arabia-Regions-Cities-and-Districts).
- **Read off OpenStreetMap (one visual check, 30 Nov 2026):** King Khalid Road on the west edge,
  the Northern Ring Road on the south edge, and two points on Prince Mohammed bin Salman Road
  (its crossings with King Khalid Road and Prince Turki I Road). The road is drawn as a straight
  line between them. The name of the east edge road was not checked.
- **Assumed:** every depth above. No source for the depth of either code area was found.
- **Unverified:** that the Wadi Hanifah code covers any part of Hittin at all. The shape follows a
  team description, not a document.

Do not use these shapes to tell a user which code applies to a parcel. The parcel card's building
system code (البوابة المكانية لأمانة منطقة الرياض) decides that.

## Using a draft

1. Open `/editor`, choose **استيراد GeoJSON**, and pick the file. The shapes appear over the street basemap.
2. Correct them against the official map, set the real source title and URL, and change the
   status from `demo` only if the source supports it.
3. Export, replace `../scopes.json` with the export, and open a pull request.

`hittinDraft.test.ts` checks that the file imports cleanly, round-trips through the editor's
export, keeps its `demo` status, and that `../scopes.json` is still empty.
