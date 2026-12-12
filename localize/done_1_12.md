# Localizations ta / te / bn / mr — episodes 1–12 (run of 12 Dec 2026)

Via Zapier YouTube raw request (connection 02ae6a33…), videos.update part=localizations.
Existing en and hi kept as they were (checked by GET after the run).

| Video id | Ep | Languages added | Result |
|---|---|---|---|
| Hp1rK7QwpVU | 1 | hi, ta, te, bn, mr | FAILED: YouTube 400 `defaultLanguageNotSet` ("adding localized video details without specifying the default language"), even though snippet.defaultLanguage reads "en". Retry with snippet.defaultLanguage in the body was rejected (`unexpectedPart: snippet`). Needs part=snippet,localizations with the full snippet, or set the video language in YouTube Studio, then re-run. Video unchanged (en only). |
| C0-Mo3IkaII | 2 | ta, te, bn, mr | OK |
| ydj1c9c1V5M | 3 | ta, te, bn, mr | OK |
| 6GDSBO8BHb4 | 4 | ta, te, bn, mr | OK |
| Rt26YhGbtnM | 5 | ta, te, bn, mr | OK |
| nXFzlFQ2et8 | 6 | ta, te, bn, mr | OK |
| X2Him-DHSqg | 7 | ta, te, bn, mr | OK |
| slTidysik74 | 8 | ta, te, bn, mr | OK |
| 1gzONIE8ayc | 9 | ta, te, bn, mr | OK |
| _GAXg90GtMg | 10 | ta, te, bn, mr | OK |
| 4geW43bq8sw | 11 | ta, te, bn, mr | OK |
| 2FWOpwhWRow | 12 | ta, te, bn, mr | OK |

Notes
- Titles shortened to stay under 100 characters (names kept): Ep 3 ta, Ep 4 ta, Ep 6 ta, Ep 6 bn.
- Ep 2: first write stored the Hindi nukta letters (ज़, फ़) in decomposed form; re-sent with the original characters and confirmed.
