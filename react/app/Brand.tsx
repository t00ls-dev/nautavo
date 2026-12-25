import iconUrl from '../../src/brand/icon.svg?url';
import nameUrl from '../../src/brand/wordmark.svg?url';

function Drawn() {
  return (
    <>
      <img
        className="brand-icon"
        src={iconUrl}
        width="28"
        height="28"
        alt=""
        aria-hidden="true"
      />
      <img
        className="brand-name"
        src={nameUrl}
        width="109"
        height="20"
        alt=""
        aria-hidden="true"
      />
    </>
  );
}
/** The brand at the head of the area shown: in Plan alone, a new route. */
export function Brand({ link }: { link: boolean }) {
  return link ? (
    <a aria-label="Nautavo" className="brand" href="#">
      <Drawn />
    </a>
  ) : (
    <span className="brand" aria-hidden="true">
      <Drawn />
    </span>
  );
}
