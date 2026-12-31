// Use the same hashed files in HTML and when the language or example changes.
const images = import.meta.glob<string>('./img/*.{avif,webp}', {
  eager: true,
  import: 'default',
  query: '?url',
});

export const homeImage = (name: string) => images[`./img/${name}`];
