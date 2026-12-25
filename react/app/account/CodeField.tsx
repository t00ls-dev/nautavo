import { useEffect, useLayoutEffect, useRef } from 'react';
import { drawCaret } from '../../../src/account-fields';
import { codeOf } from '../../../src/account-words';
import { FieldCard } from './FieldCard';

/** A code's field, the same in the sign-in and the deletion, with the caret
 * `drawCaret` draws after its last digit. */
export function CodeField({
  value,
  wrong,
  onType,
  ...field
}: {
  id: string;
  /** English source text. */
  label: string;
  value: string;
  /** The code was refused. */
  wrong: boolean;
  onType: (code: string) => void;
} & React.ComponentProps<'input'>) {
  const input = useRef<HTMLInputElement>(null);
  const draw = useRef<() => void>(null);
  useEffect(() => {
    draw.current = drawCaret(input.current!);
  }, []);
  useLayoutEffect(() => draw.current?.(), [value]);
  return (
    <FieldCard id={field.id} label={field.label}>
      <span className="code-field">
        <input
          {...field}
          ref={input}
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          className="code-input"
          enterKeyHint="go"
          aria-invalid={wrong || undefined}
          value={value}
          onChange={({ target }) => {
            const code = codeOf(target.value);
            // Pasted with its spaces: tidied here, as the same code changes
            // no value for React to draw.
            if (target.value !== code) {
              target.value = code;
              draw.current?.();
            }
            onType(code);
          }}
        />
        <span className="code-caret" aria-hidden="true" />
      </span>
    </FieldCard>
  );
}
