import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  boxAt,
  caretAtEnd,
  enteredOver,
  followSelection,
  previousBox,
  selectForKey,
  selectRefused,
  type Chosen,
} from '../../account-fields';
import { CODE_LENGTH, codeOf, isClearCode, isCode } from '../../account-words';
import { t } from '../../i18n';
import { notify, say } from '../../snackbar';
import { Icon } from '../Icon';

/**
 * A code's field, the same in the sign-in and the deletion: one text field,
 * which the keyboard, a paste, the system's suggestion and a screen reader
 * see whole, under six boxes that draw its digits and where the next one goes.
 */
export function CodeField({
  label,
  value,
  turn,
  wrong,
  onType,
  ...field
}: {
  id: string;
  /** English source text. */
  label: string;
  value: string;
  /** Another object with each code sent. */
  turn: object;
  /** The code was refused. */
  wrong: boolean;
  /** `clear` when what was entered can be no other code (`isClearCode`). */
  onType: (code: string, clear: boolean) => void;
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
  const write = (code: string, at: number, clear: boolean) => {
    input.current!.value = code;
    input.current!.setSelectionRange(at, at);
    onType(code, clear);
    follow.current?.();
  };
  const current = useRef(turn);
  useLayoutEffect(() => {
    current.current = turn;
  }, [turn]);
  /** Takes away what the last tap on Paste code said went wrong. */
  const settled = useRef<() => void>(null);
  // Whatever way a code enters.
  useLayoutEffect(() => settled.current?.(), [value]);
  /**
   * Fills the field with the code just copied, only from a tap on its button:
   * the browser may ask first, or show its own Paste. What is no clear code
   * enters nothing, and nothing of it is kept or sent.
   */
  const pasteCopied = async (from: HTMLElement) => {
    if (field.readOnly) return;
    const before = input.current!.value;
    const problem = (message: string) => {
      settled.current = notify({ kind: 'info', message, from });
    };
    let text;
    try {
      text = await navigator.clipboard.readText();
    } catch {
      text = null;
    }
    // While the browser asked, the step may have gone, another code been sent,
    // this one be typed or its deletion be under way: the tap was not for that.
    const box = input.current;
    if (!box?.getClientRects().length || box.readOnly) return;
    if (current.current !== turn || box.value !== before) return;
    if (text === null)
      return problem('Could not paste. Paste the code in its boxes.');
    if (!isClearCode(text)) return problem('What you copied is not a code.');
    settled.current?.();
    // First, so what the code brings, such as a limit, is what is heard.
    say('Code pasted.');
    enteredOver(box, value);
    write(codeOf(text), CODE_LENGTH, true);
  };
  const over = chosen?.over ?? false;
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
            const text = (nativeEvent as InputEvent).data ?? '';
            const typed = codeOf(text);
            const { inputType } = nativeEvent as InputEvent;
            const over = enteredOver(target, value, inputType);
            const entered = over ?? target.value;
            const code = isCode(typed) ? typed : codeOf(entered);
            const clear = isClearCode(isCode(typed) ? text : entered);
            if (target.value === code) onType(code, clear);
            else if (over !== null) write(code, code.length, clear);
            else {
              const before = target.value.slice(0, target.selectionStart ?? 0);
              write(
                code,
                isCode(typed) ? CODE_LENGTH : codeOf(before).length,
                clear,
              );
            }
          }}
          onCompositionStart={(event) => selectRefused(event.currentTarget)}
          onPaste={(event) => {
            const text = event.clipboardData.getData('text');
            const code = codeOf(text);
            if (!isCode(code) || event.currentTarget.readOnly) return;
            event.preventDefault();
            enteredOver(event.currentTarget, value);
            write(code, CODE_LENGTH, isClearCode(text));
          }}
          onClick={(event) => {
            boxAt(event.currentTarget, event);
            // WebKit says nothing of a caret moved by code.
            follow.current?.();
          }}
          onKeyDown={(event) => {
            const { altKey, ctrlKey, metaKey, shiftKey } = event;
            selectForKey(event.currentTarget, event);
            if (event.key !== 'ArrowLeft') return;
            if (altKey || ctrlKey || metaKey || shiftKey) return;
            if (previousBox(event.currentTarget)) event.preventDefault();
          }}
        />
        {Array.from({ length: CODE_LENGTH }, (_, i) => {
          const inside = chosen && i >= chosen.start && i < chosen.end;
          const caret = !over && chosen?.start === chosen?.end && i === at;
          // The next digit goes in the first box, in place of all of them.
          const current = inside || caret || (over && i === 0);
          return (
            <span
              key={i}
              className={`code-box${current ? ' current' : ''}${inside ? ' selected' : ''}`}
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
      {/* Not where a browser, or a page with no secure address, has none. */}
      {'readText' in ((navigator as Partial<Navigator>).clipboard ?? {}) && (
        <button
          type="button"
          className="ghost code-paste"
          aria-disabled={field.readOnly || undefined}
          onClick={({ currentTarget }) => void pasteCopied(currentTarget)}
        >
          <Icon name="paste" />
          <span className="button-label">{t('Paste code')}</span>
        </button>
      )}
    </div>
  );
}
