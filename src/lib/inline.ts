// a value as json to write into an inline <script>: a "<" is escaped, so a
// string holding "</script>" can't end the script early
export const inlineJson = (value: unknown) =>
  JSON.stringify(value).replaceAll("<", "\\u003c");
