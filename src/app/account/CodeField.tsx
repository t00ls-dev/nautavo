import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  boxAt,
  caretAtEnd,
  followSelection,
  previousBox,
  type Chosen,
} from '../../account-fields';
import { CODE_LENGTH, codeOf, isCode } from '../../account-words';
import { t } from '../../i18n';

/**
 * A code's field, the same in the sign-in and the deletion: one text field,
 * which the keyboard, a paste, the system's suggestion and a screen reader
 * see whole, under six boxes that draw its digits and where the next one goes.
 */
export function CodeField({
  label,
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
  const follow = useRef<() => void>(null);
  const [chosen, setChosen] = useState<Chosen | null>(null);
  useEffect(() => {
    const [now, stop] = followSelection(input.current!, setChosen);
    follow.current = now;
    return stop;
  }, []);
  useLayoutEffect(() => follow.current?.(), [value]);
  /** Writes `code` with the caret at `at`: here, as the same code changes no
   * value for React to draw. */
  const write = (code: string, at: number) => {
    input.current!.value = code;
    input.current!.setSelectionRange(at, at);
    onType(code);
    follow.current?.();
  };
  const at = chosen && Math.min(chosen.start, CODE_LENGTH - 1);
  return (
    <div className="code-field">
      <label
        htmlFor={field.id}
        onClick={(event) => {
          // Browsers leave the caret at the start, or select it all.
          event.preventDefault();
          input.current!.focus();
          caretAtEnd(input.current!);
          follow.current?.();
        }}
      >
        {t(label)}
      </label>
      <span className="code-boxes">
        <input
          {...field}
          ref={input}
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          enterKeyHint="go"
          aria-invalid={wrong || undefined}
          value={value}
          onChange={({ target, nativeEvent }) => {
            // A keyboard's suggestion is typed as one text, wherever the
            // caret is: a whole code takes the place of what was there.
            const typed = codeOf((nativeEvent as InputEvent).data ?? '');
            const code = isCode(typed) ? typed : codeOf(target.value);
            if (target.value === code) onType(code);
            else {
              const before = target.value.slice(0, target.selectionStart ?? 0);
              write(code, isCode(typed) ? CODE_LENGTH : codeOf(before).length);
            }
          }}
          onPaste={(event) => {
            const code = codeOf(event.clipboardData.getData('text'));
            if (!isCode(code) || event.currentTarget.readOnly) return;
            event.preventDefault();
            write(code, CODE_LENGTH);
          }}
          onClick={(event) => {
            boxAt(event.currentTarget, event);
            // WebKit says nothing of a caret moved by code.
            follow.current?.();
          }}
          onKeyDown={(event) => {
            const { altKey, ctrlKey, metaKey, shiftKey } = event;
            if (event.key !== 'ArrowLeft') return;
            if (altKey || ctrlKey || metaKey || shiftKey) return;
            if (previousBox(event.currentTarget)) event.preventDefault();
          }}
        />
        {Array.from({ length: CODE_LENGTH }, (_, i) => {
          const inside = chosen && i >= chosen.start && i < chosen.end;
          const caret = chosen?.start === chosen?.end && i === at;
          return (
            <span
              key={i}
              className={`code-box${inside || caret ? ' current' : ''}${inside ? ' selected' : ''}`}
              aria-hidden="true"
            >
              {/* Before its digit, but for the last box of a whole code. */}
              {caret && at === chosen?.start && <span className="code-caret" />}
              {value[i]}
              {caret && at !== chosen?.start && <span className="code-caret" />}
            </span>
          );
        })}
      </span>
    </div>
  );
}
