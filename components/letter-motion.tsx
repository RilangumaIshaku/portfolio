/** Render real, accessible text alongside the individually animated letters. */
export function LetterMotion({ text }: { text: string }) {
  return (
    <span className="letter-motion">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.split(/(\s+)/).map((word, index) =>
          /^\s+$/.test(word) ? (
            <span key={index}>{word}</span>
          ) : (
            <span key={index} className="letter-motion__word">
              {Array.from(word).map((letter, letterIndex) => (
                <span key={letterIndex} className="letter-motion__letter">{letter}</span>
              ))}
            </span>
          )
        )}
      </span>
    </span>
  );
}
