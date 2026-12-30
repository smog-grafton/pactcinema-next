/** A state in words, with a colour that repeats what the words say. */
export default function State({ of: [text, tone] }: { of: readonly [string, string] }) {
  return <span className={`pact-state ${tone}`}>{text}</span>;
}
