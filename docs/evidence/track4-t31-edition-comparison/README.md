# Track 4 · Verified T3.1 edition comparison

The Wadi Hanifa T3.1 Large Villas guide keeps the upper-annex cap at 50% and changes the area used to calculate it.

| Official edition | Printed page | Verified clause | Page image |
| --- | --- | --- | --- |
| [Municipality-hosted edition 2.0 (2021)](https://mobapps.alriyadh.gov.sa/Documents/BuildingCodes/T3.1%20v2.2.pdf) | 9 | نسبة البناء في الملحق العلوي لا تتجاوز 50% من مساحة السطح. | [2021](page-9-2021.png) |
| [RCRC edition 3.0 (2024)](https://www.rcrc.gov.sa/static/app/uploads/2025/04/T3.1-2.pdf#page=9) | 9 | نسبة البناء في الملحق العلوي لا تتجاوز 50% من مساحة الدور الأرضي. | [2024](page-9-2024.png) |

The 2021 PDF filename says v2.2 and its cover identifies edition 2.0 (2021). On printed page 9, find «اشتراطات التطوير وضوابط البناء» and the callout immediately above the upper-annex illustration. The supplied screenshots were visually checked and the clauses manually entered as structured records. Track 4 then compared the records deterministically.

## Reproduce

Use Node 24.22.3 and a separate checkout of [Track 4 at 5585cd1](https://github.com/KhaledWaleedAlkamel/urban-compass/commit/5585cd1c7b8475765733108fc0a84d5c0846a592), with its web dependencies installed. Set TRACK4_CHECKOUT to the absolute path of that checkout. Run from the evidence checkout root.

```bash
evidence="$PWD/docs/evidence/track4-t31-edition-comparison"
cp "$evidence/compare-t31.mjs" "$TRACK4_CHECKOUT/web/"
(cd "$TRACK4_CHECKOUT/web" && node --conditions=react-server compare-t31.mjs) > /tmp/t31-comparison-rerun.json
cmp "$evidence/comparison-output.json" /tmp/t31-comparison-rerun.json
```

The original runner reproduced [the supplied output](comparison-output.json) byte for byte. There was one `modified` clause, `upper-annex-area`. The impact on Irqah parcel `318872` was `possible`. The comparison returned `evidenceStatus: unverified` because each edition inventory was incomplete, even though both source clauses were verified.

A verified modification between editions establishes how the clause changed. A verified site-level conflict requires evidence that incompatible requirements both apply to the same proposed work. The governing edition and clause applicability remain unresolved. [Irqah parcel evidence](https://github.com/KhaledWaleedAlkamel/urban-compass/pull/28)
