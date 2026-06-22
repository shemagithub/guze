import guzeLogo from '~assets/img/Favicon.png';

const BlueSmokeLoader = ({ size = 96, text = 'Loading...', className = '', textClassName = 'text-[#5D457F]' }) => {
  const dim = Math.max(40, Number(size));
  const purpleSize = dim * 0.62;
  const logoWidth = purpleSize * 0.7;
  const dotSize = Math.max(6, dim * 0.085);

  return (
    <div className={`flex flex-col items-center justify-center ${className}`}>
      <div
        className="relative flex items-center justify-center"
        style={{ width: dim, height: dim }}
        role="status"
        aria-live="polite"
        aria-label={text || 'Loading'}
      >
        <div className="absolute inset-0 guze-orbit-spin">
          <svg className="h-full w-full" viewBox="0 0 100 100" aria-hidden="true">
            <circle
              cx="50"
              cy="50"
              r="44"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              className="text-white drop-shadow-sm"
              strokeDasharray="215 85"
            />
          </svg>
          <span
            className="absolute left-1/2 -translate-x-1/2 rounded-full bg-white shadow-sm"
            style={{
              width: dotSize,
              height: dotSize,
              top: '6%',
            }}
          />
        </div>

        <div
          className="relative z-10 flex items-center justify-center rounded-full bg-[#5D457F] shadow-[0_8px_24px_rgba(93,69,127,0.45)]"
          style={{ width: purpleSize, height: purpleSize }}
        >
          <div
            className="flex items-center justify-center rounded-full bg-white p-1.5 sm:p-2"
            style={{ width: purpleSize * 0.88, height: purpleSize * 0.88 }}
          >
            <img
              src={guzeLogo}
              alt=""
              className="object-contain"
              style={{ width: logoWidth, maxHeight: purpleSize * 0.42 }}
              draggable={false}
            />
          </div>
        </div>
      </div>

      {text ? (
        <p className={`mt-4 text-center text-sm font-medium sm:text-base ${textClassName}`}>{text}</p>
      ) : null}
    </div>
  );
};

export default BlueSmokeLoader;
