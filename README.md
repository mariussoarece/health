# Bodylore

A daily health log for iPhone and Android. You fill in what you notice during the day; every day at 21:00 a message opens the day's report, or the log if nothing was filled in yet.

Built with Expo (React Native) and TypeScript, one codebase for both phones. All data stays on the phone.

## Run it on your phone

For a quick look, `npx expo start --go` opens it in Expo Go, without the watch and only while the computer is running. Reading Apple Health or Health Connect needs the app's own build:

```sh
npm install
npx expo run:ios --device      # Mac with Xcode; choose your signing team when asked
npx expo run:android --device  # Android Studio installed, USB debugging on
```

Without Xcode or Android Studio: `npx eas-cli@latest build --profile preview`.

`npm run web` shows the screens in a browser, without the watch and the message.

```sh
npm test            # report rules, ranges, dates
npm run typecheck
```

## Where things are

| Path | What it does |
| --- | --- |
| `src/lib/schema.ts` | Every question, option and typical range |
| `src/lib/records.ts` | Saving a section many times a day, and which record the report uses |
| `src/lib/signs.ts` | Which answer counts as a sign, which areas it links to, how each tradition reads it |
| `src/lib/patterns.ts` | The text for Ayurveda, Chinese medicine, Unani and Kampo |
| `src/lib/flags.ts` | Findings that need a doctor, whatever the traditions say |
| `src/lib/report.ts` | Puts the report together |
| `src/lib/dosha.ts` | The dosha suggested by height and weight, and its limits |
| `src/lib/trend.ts` | The 7-day graph and how each answer becomes a height from 0 (low) to 1 (high) |
| `src/lib/recorded.ts` | The list of everything recorded, with what is outside the usual |
| `src/lib/stool.ts` | Hours between stools and the limits for long and constipation |
| `src/lib/drinks.ts` | Drinks and the two daily totals |
| `src/lib/journal.ts` | The second report: grateful thoughts and major things, all days |
| `src/watch/` | Apple Health (iOS) and Health Connect (Android) |
| `src/reminder/` | The 21:00 message |
| `src/components/BodyMap.tsx` | The body outline and organs |

## How the report decides

- Messages are planned 60 days ahead and topped up each time the app is opened. After 60 days without opening it, they stop.
- An area of the body is highlighted at a total weight of 2: one strong sign, or two weaker ones. Signs that no tradition reads, such as blood pressure and glucose, do not highlight anything.
- The report is worded as a wellness journal: it names no disease and guesses no cause. Keep it that way in new texts, or the stores may treat the app as medical.
- Each tradition shows the pattern with the most signs, and a second one if at least two signs support it.
- Typed values win over watch values. Clearing a typed value brings the watch value back.
- Glucose is taken from the phone only when it is marked as fasting (Android) or before a meal in the morning (iPhone).

The sign tables in `signs.ts` are a simplified reading of each tradition and have not been reviewed by practitioners or doctors. Have them reviewed before giving the app to other people.

## Before publishing in the stores

- Google Play asks for a Health Connect declaration and a privacy policy; Apple asks for a privacy policy for apps that use HealthKit.
- The store name is "Bodylore: Body Journal"; under the icon it is "Bodylore".
- `com.mariussoarece.bodylore` in `app.json` is the app's permanent id. It cannot change after the first upload.
- `store/listing.md` has the texts and form answers for both stores. `store/privacy.html` is the privacy policy; publish it at https://myritmio.com/bodylore/, the address the app opens from Settings.
