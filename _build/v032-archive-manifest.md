# AIYO v032 — Open-source reference archive inventory (2026-11-14)

Location: `D:\AIYO\_research\open-source` (ignored by Git; not bundled with the app).
Existing archives: **18**. All 18 passed Python `zipfile.testzip()` CRC/read test; no unsafe absolute or parent-traversal paths identified. These checks do **not** establish that the source is malware-free or licensed for code reuse.

Each line: `filename | bytes | SHA256`, measured locally on 2026-11-14.

```text
c2pa-js.zip | 2225503 | 25557EA0A768C6BAEDA5A78F2AC3D9A6BC554F4F184FF7F1F091898EC92CBC51
consuldemocracy.zip | 47040980 | 1B00CF2E716ACA03262BE059B4DC3C5C1DEB356806ADBAA55A9BD1FBF59CDAEB
deck-gl.zip | 79286720 | 791207BD58EBF91D2601929F21A706E0D81E2518C550BA28F6C9A783FBF891EE
deface.zip | 7413615 | 668A3B8AA9EAA2D28FE10E15C3197A5CD16D68F73ADD0C37CCEAA1F911BB9022
exifr.zip | 47810912 | D21AC644CD309D96155785E1F0F8E58B8BF357B408FD84C1454A65AAAA6E9BFF
fixmystreet.zip | 110947429 | 13A829CEF47C666C80A53FFD65084267D43F23E7816B3A3F490792C2D40BF708
globe-gl.zip | 20235600 | A7887EFD3A2E7D11C2A34407911E89E251223068A7176AAD7D40DB286E18EF5B
h3-js.zip | 295288 | 1E1E4AFD33B231FB2AFBCDE07E92CF2DA0C61F22AFF9267B1906A9537FB5F194
maplibre-gl-js.zip | 174277034 | D8F1A8D52A9C739A19252E2D0DBE5B01E30207F50C2C9130BCE5B86A89F75C6B
meedan-check.zip | 825752 | D6997BB45B84185230CE0ECE3646347B8EE8208D407B9D9FE6DA67E2758A2BEC
openfreemap.zip | 410473 | 1C44B30951A5A671006DB55F9EA95276C9526E1260D5A3C58C1DA3C0BC18EE0B
pmtiles.zip | 11286299 | 2ACC0EF99ED4877287A92E2DE45DE94960069910F08F8A083646ADBB40042E23
proofmode-android.zip | 19163705 | 44A45CD760BDAF7B7EB58AE6CDD580348AEF686AD4C84B0DCA9A5B8AB9EC471A
supercluster.zip | 53528 | 7F317209A2A6064CFF8C38517666D7392BE05DF560213C83F6DF661ECFF693F7
tella-android-foss.zip | 36664949 | 3C539575317F7F89150CF8F04F96D7E78BDC5537191FB34733FDCDCA15888789
tella-ios.zip | 35799277 | 27290C26A4513BF64A88E44448B65E0FB98C02B12AFC88FFE5A8333968BE369C
ushahidi-platform.zip | 163845296 | 90A2EBA37F5F648DA2651D7011F547A5AD797FB961D136B468A490FC0EB87D59
uwazi.zip | 21202153 | 245ABC9C4790912743B91B5BC450A3E4EAE094B1400AB4AE66719F5ECF72759C
```

**Missing 19th archive:** Decidim. GitHub repository at https://github.com/decidim/decidim . On attempted browser download, Opera Neon reported `FILE_VIRUS_INFECTED` and stopped at zero received bytes. Do not bypass the security control. Treat this repo as read-only/reference material pending an independent antivirus/security review. Decidim's published repo states an AGPLv3 requirement, so avoid integrating its code into an unreviewed proprietary codebase.

**Use policy:** Reference concepts and documentation only until exact repo commit, applicable license, dependency audit, provenance and security review are recorded. Do not unzip into the deployed `site/` or `pages/` folders.
