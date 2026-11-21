# Regulatory PDF copies

These copies preserve the downloaded bytes. Source URLs are listed below and in the [full regulatory source register](../official-regulatory-sources.md).

| PDF | Download publisher | Repository copy | Source | Bytes |
| --- | --- | --- | --- | ---: |
| momah-residential-building-requirements.pdf | Ministry of Municipalities and Housing | [part 1](momah-residential-building-requirements.pdf.part1) · [part 2](momah-residential-building-requirements.pdf.part2) · [part 3](momah-residential-building-requirements.pdf.part3) | [Download source](https://momah.gov.sa/sites/default/files/2025-11/ashtratat%20ansha%20almbany%20alsknyt9%20ywlyh%202024.pdf) | 27,970,165 |
| balady-residential-building-requirements.pdf | Balady | [balady-residential-building-requirements.pdf](balady-residential-building-requirements.pdf) | [Download source](https://balady.gov.sa/sites/default/files/2024-12/ashtratat%20a%27nsha%20almbany%20alsknyt%20almnshwrt%20%60ly%20mwq%60%20alwzart%20.pdf) | 2,562,991 |
| wadi-hanifah-t2-2.pdf | Royal Commission for Riyadh City | [wadi-hanifah-t2-2.pdf](wadi-hanifah-t2-2.pdf) | [Download source](https://hanifaurbancode.rcrc.gov.sa/wp-content/uploads/2024/10/T2.2.pdf) | 12,305,170 |
| riyadh-land-subdivision-manual.pdf | Royal Commission for Riyadh City | [part 1](riyadh-land-subdivision-manual.pdf.part1) · [part 2](riyadh-land-subdivision-manual.pdf.part2) · [part 3](riyadh-land-subdivision-manual.pdf.part3) | [Download source](https://www.rcrc.gov.sa/static/app/uploads/2026/11/Land_Subdivision_Manual.pdf) | 26,855,747 |
| riyadh-central-commercial-spine-vol-1.pdf | Royal Commission for Riyadh City | [part 1](riyadh-central-commercial-spine-vol-1.pdf.part1) · [part 2](riyadh-central-commercial-spine-vol-1.pdf.part2) · [part 3](riyadh-central-commercial-spine-vol-1.pdf.part3) · [part 4](riyadh-central-commercial-spine-vol-1.pdf.part4) | [Download source](https://www.rcrc.gov.sa/static/app/uploads/2026/06/Artery_Manual_Volume1_20260619.pdf) | 40,930,371 |
| wadi-hanifah-t4-2.pdf | Royal Commission for Riyadh City | [part 1](wadi-hanifah-t4-2.pdf.part1) · [part 2](wadi-hanifah-t4-2.pdf.part2) · [part 3](wadi-hanifah-t4-2.pdf.part3) · [part 4](wadi-hanifah-t4-2.pdf.part4) | [Download source](https://www.rcrc.gov.sa/static/app/uploads/2025/04/T4.2-1.pdf) | 39,892,457 |
| antiquities-museums-urban-heritage-law-unesco.pdf | UNESCO archive copy of the Saudi law | [antiquities-museums-urban-heritage-law-unesco.pdf](antiquities-museums-urban-heritage-law-unesco.pdf) | [Download source](https://media.unesco.org/sites/default/files/webform/mhm001/nzam-alathar-walmtahf-waltrath-al-mrany_watermark-6.pdf) | 389,186 |
| water-media-protection-regulation.pdf | National Center for Environmental Compliance | [water-media-protection-regulation.pdf](water-media-protection-regulation.pdf) | [Download source](https://ncec.gov.sa/ar/CenterLibrary/ProceduresAndGuides/Documents/%D8%A7%D9%84%D9%84%D9%88%D8%A7%D8%A6%D8%AD%20%D8%A7%D9%84%D8%AA%D9%86%D9%81%D9%8A%D8%B0%D9%8A%D8%A9/%D8%A7%D9%84%D9%84%D8%A7%D8%A6%D8%AD%D8%A9%20%D8%A7%D9%84%D8%AA%D9%86%D9%81%D9%8A%D8%B0%D9%8A%D8%A9%20%D9%84%D8%AD%D9%85%D8%A7%D9%8A%D8%A9%20%D8%A7%D9%84%D8%A3%D9%88%D8%B3%D8%A7%D8%B7%20%D8%A7%D9%84%D9%85%D8%A7%D8%A6%D9%8A%D8%A9%C2%A0%D9%85%D9%86%C2%A0%D8%A7%D9%84%D8%AA%D9%84%D9%88%D8%AB/%D8%A7%D9%84%D9%84%D8%A7%D8%A6%D8%AD%D8%A9%20%D8%A7%D9%84%D8%AA%D9%86%D9%81%D9%8A%D8%B0%D9%8A%D8%A9%20%D9%84%D8%AD%D9%85%D8%A7%D9%8A%D8%A9%20%D8%A7%D9%84%D8%A3%D9%88%D8%B3%D8%A7%D8%B7%20%D8%A7%D9%84%D9%85%D8%A7%D8%A6%D9%8A%D8%A9%20%D9%85%D9%86%20%D8%A7%D9%84%D8%AA%D9%84%D9%88%D8%AB.pdf) | 2,878,641 |
| protected-areas-regulation.pdf | Umm Al-Qura official gazette | [protected-areas-regulation.pdf](protected-areas-regulation.pdf) | [Download source](https://www.uqn.gov.sa/cdn/?url=wp-content/uploads/2021/10/%D8%A7%D9%84%D9%84%D8%A7%D8%A6%D8%AD%D8%A9-%D8%A7%D9%84%D8%AA%D9%86%D9%81%D9%8A%D8%B0%D9%8A%D8%A9-%D9%84%D9%84%D9%85%D9%86%D8%A7%D8%B7%D9%82-%D8%A7%D9%84%D9%85%D8%AD%D9%85%D9%8A%D8%A9.pdf) | 188,544 |

Four PDFs are stored in numbered parts because of the upload size limit. From the repository root, run these commands in order to reconstruct the original files and check all nine hashes.

```sh
cd docs/references/official-pdfs
cat momah-residential-building-requirements.pdf.part[1-9] > momah-residential-building-requirements.pdf
cat riyadh-land-subdivision-manual.pdf.part[1-9] > riyadh-land-subdivision-manual.pdf
cat riyadh-central-commercial-spine-vol-1.pdf.part[1-9] > riyadh-central-commercial-spine-vol-1.pdf
cat wadi-hanifah-t4-2.pdf.part[1-9] > wadi-hanifah-t4-2.pdf
shasum -a 256 -c SHA256SUMS
```

The UNESCO archive file contains the promulgated heritage law. The current text and amendments should be checked on the [Bureau of Experts page](https://laws.boe.gov.sa/BoeLaws/Laws/LawDetails/a7d4493b-7c03-4c2d-b3c6-a9a700f275cd/1). The Heritage Commission's separate PDF package returned an error during collection.
