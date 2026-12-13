// Run: npx tsx --import ./scripts/native-stubs.mjs src/lib/app-version.check.ts
import { isOlder } from "@/lib/app-version";

const cases: [string, string, boolean][] = [
  ["1.0.0", "1.1.0", true],
  ["1.1.0", "1.1.0", false],
  ["1.2.0", "1.1.0", false],
  ["1.9.0", "1.10.0", true],
  ["1.10.0", "1.9.0", false],
  ["2.0.0", "1.99.99", false],
  ["1.1", "1.1.0", false],
  ["1.1.0", "1.1.1", true],
  ["1.1.0", "1.2", true],
  ["1.1.0", "next", false],
  ["1.1.0", "1.2.0-beta", false],
];

for (const [version, minimum, older] of cases) {
  if (isOlder(version, minimum) !== older) {
    throw new Error(`${version} against a minimum of ${minimum} should ${older ? "" : "not "}be older`);
  }
  console.log(`ok   ${version} against ${minimum}: ${older ? "update" : "fine"}`);
}
