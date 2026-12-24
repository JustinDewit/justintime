import './avatar.css';

export type AvatarVariant = 'welcome' | 'speed' | 'easy' | 'long' | 'rest' | 'celebrate';
export type AvatarSize = 'sm' | 'md' | 'lg' | 'hero';

const DEFAULT_ALT: Record<AvatarVariant, string> = {
  welcome: 'Maui runner waving aloha with a shaka',
  speed: 'Maui runner sprinting hard at maximum effort',
  easy: 'Maui runner cruising happily on an easy jog',
  long: 'Maui runner pushing through a long endurance run',
  rest: 'Maui runner relaxing in a beach hammock',
  celebrate: 'Maui runner celebrating with a shaka and finisher medal',
};

/**
 * Animated anime runner portrait based on the user's Maui avatar.
 * Motion + overlays are pure CSS/SVG (zero JS per frame) and freeze in `.lite`.
 */
export function RunnerAvatar({
  variant,
  size = 'md',
  speech,
  className = '',
  alt,
}: {
  variant: AvatarVariant;
  size?: AvatarSize;
  speech?: string;
  className?: string;
  alt?: string;
}) {
  const src = `${import.meta.env.BASE_URL}avatars/${variant}.webp`;
  return (
    <div className={`rav rav-${variant} rav-${size} ${className}`}>
      <span className="rav-aura" aria-hidden="true" />
      <div className="rav-frame">
        <img src={src} alt={alt ?? DEFAULT_ALT[variant]} className="rav-img" decoding="async" draggable={false} />
        <span className="rav-sheen" aria-hidden="true" />
      </div>

      {/* Mood-specific animated FX particles (all aria-hidden, pure CSS) */}
      {variant === 'speed' && (
        <span className="rav-fx rav-fx-speed" aria-hidden="true">
          <i className="fx-line l1" />
          <i className="fx-line l2" />
          <i className="fx-line l3" />
          <span className="fx-drop d1">💧</span>
          <span className="fx-drop d2">⚡</span>
        </span>
      )}
      {variant === 'easy' && (
        <span className="rav-fx rav-fx-easy" aria-hidden="true">
          <span className="fx-note n1">♪</span>
          <span className="fx-note n2">♫</span>
        </span>
      )}
      {variant === 'long' && (
        <span className="rav-fx rav-fx-long" aria-hidden="true">
          <span className="fx-sweat s1">💧</span>
          <span className="fx-sweat s2">💨</span>
        </span>
      )}
      {variant === 'rest' && (
        <span className="rav-fx rav-fx-rest" aria-hidden="true">
          <span className="fx-zzz z1">z</span>
          <span className="fx-zzz z2">Z</span>
        </span>
      )}
      {(variant === 'celebrate' || variant === 'welcome') && (
        <span className="rav-fx rav-fx-party" aria-hidden="true">
          <span className="fx-petal p1">🌺</span>
          <span className="fx-petal p2">{variant === 'celebrate' ? '✨' : '🌸'}</span>
          {variant === 'celebrate' && <span className="fx-petal p3">🎉</span>}
        </span>
      )}

      {speech && (
        <span className="rav-speech" role="note">
          {speech}
        </span>
      )}
    </div>
  );
}
