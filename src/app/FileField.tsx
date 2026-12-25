import { useEffect, useRef, type ComponentProps } from 'react';
import { takeChosen } from './first-words';

/**
 * A field that a file is chosen in, which `read` takes. It lets the file go
 * once that is read, and the same one can be chosen again, corrected or after
 * Undo. Not before: Safari may lose a file its field let go.
 */
export function FileField({
  id,
  read,
  ...field
}: { id: string; read: (file: File) => Promise<void> } & Omit<
  ComponentProps<'input'>,
  'id' | 'ref' | 'type' | 'onChange'
>) {
  const input = useRef<HTMLInputElement>(null);
  const reading = useRef<File>(null);
  const chosen = () => input.current?.files?.[0];
  const take = (file = chosen()) => {
    if (!file || file === reading.current) return;
    reading.current = file;
    void read(file).finally(() => {
      if (reading.current === file) reading.current = null;
      if (input.current && chosen() === file) input.current.value = '';
    });
  };
  const latest = useRef(take);
  useEffect(() => {
    latest.current = take;
  });
  useEffect(() => latest.current(takeChosen(id) as File | undefined), [id]);
  return (
    <input {...field} id={id} ref={input} type="file" onChange={() => take()} />
  );
}
