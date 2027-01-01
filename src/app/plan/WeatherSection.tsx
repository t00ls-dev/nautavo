import { space, t } from '../../i18n';
import type { IconName } from '../../icons';
import type { WeatherCard } from '../../weather-cards';
import { Icon } from '../Icon';
import { map, revealMap, weather } from '../sessions';
import { useStore } from '../use-store';
import { TabSection } from './Itinerary';

/** Opens Trip options on the departure, with its picker where it opens. */
function chooseDeparture(): void {
  document.querySelector<HTMLDetailsElement>('#trip-options')!.open = true;
  const field = document.querySelector<HTMLInputElement>('#departure')!;
  field.scrollIntoView({ block: 'center' });
  field.focus({ preventScroll: true });
  try {
    field.showPicker();
  } catch {
    // The focus is enough without it.
  }
}

/** One value of a card, after its icon. */
const Value = ({
  of,
  icon,
  children,
}: {
  of: string;
  icon: IconName;
  children: string;
}) => (
  <span className={`weather-card-${of}`}>
    <Icon name={icon} />
    {children}
  </span>
);

/** A card, which shows its marker on the map. */
function Card({ card }: { card: WeatherCard }) {
  const pointed = useStore(weather, (view) => view.pointed === card.id);
  const { uv, risks, wind } = card;
  return (
    <button
      type="button"
      className="weather-card"
      id={card.id}
      data-severity={card.severity}
      aria-current={pointed ? 'true' : undefined}
      aria-label={card.label}
      aria-controls="map"
      onClick={() => {
        revealMap();
        map.findWeather(card.id);
      }}
    >
      {card.badge ? (
        <span className="weather-card-severity">{t(card.badge)}</span>
      ) : null}
      <span className="weather-card-header weather-card-line">
        <strong>{card.heading}</strong>
        <span className="weather-card-place">{t(card.place)}</span>
      </span>
      <span className="weather-card-line">
        <Value of="conditions" icon={card.icon}>
          {t(card.sky)}
        </Value>
        <Value of="temperature" icon="thermometer">
          {card.temperature}
        </Value>
        <Value of="rain" icon="droplet">
          {t(card.rain)}
        </Value>
      </span>
      <span className="weather-card-line">
        <span className="weather-card-wind">
          <Icon name="wind" />
          <span>
            {wind.words}
            {wind.speed ? (
              <>
                {' · '}
                <span className="weather-card-speed">{wind.speed}</span>
              </>
            ) : null}
          </span>
        </span>
        {uv ? (
          <span
            className="weather-card-uv"
            data-category={uv.category}
            data-alert={uv.alert ? '' : undefined}
          >
            <Icon name={uv.alert ? 'alert' : 'weather-sun'} />
            {t(uv.text)}
          </span>
        ) : null}
      </span>
      {risks.length ? (
        <Value of="risks" icon="alert">
          {risks.map((risk) => t(risk)).join(' · ')}
        </Value>
      ) : null}
    </button>
  );
}

/** The weather along the route, at the time it passes each place. */
export function WeatherSection() {
  const status = useStore(weather, (view) => view.status);
  const wantsDeparture = useStore(weather, (view) => view.wantsDeparture);
  const failed = useStore(weather, (view) => view.failed);
  const cards = useStore(weather, (view) => view.cards);
  return (
    <TabSection tab="weather-section" title="Weather" id="weather-section">
      <button
        id="weather-retry"
        type="button"
        hidden={!failed}
        onClick={() => weather.retry()}
      >
        {t('Try again')}
      </button>
      <p
        id="weather-status"
        className={`hint ${status.error ? 'error' : ''}`}
        role="status"
        aria-live="polite"
        // Its wait is said as it starts, not every second.
        aria-busy={status.counting}
      >
        {wantsDeparture ? (
          <>
            {t('Choose a departure to see the weather along the route.')}
            {space()}
            <button
              type="button"
              className="link-button"
              onClick={chooseDeparture}
            >
              {t('Choose departure')}
            </button>
          </>
        ) : (
          t(status.text)
        )}
      </p>
      <div id="weather-result" hidden={!cards.length}>
        <ol id="weather-details" aria-label={t('Weather along the route')}>
          {cards.map((card) => (
            <li key={card.id}>
              <Card card={card} />
            </li>
          ))}
        </ol>
      </div>
    </TabSection>
  );
}
