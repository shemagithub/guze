import BlueSmokeLoader from './BlueSmokeLoader';

const LoadingScreen = ({
  text = 'Loading...',
  fullScreen = false,
  size,
  className = '',
  bgClassName = '',
}) => (
  <div
    className={`flex items-center justify-center ${fullScreen ? 'min-h-screen' : 'py-16 sm:py-20'} ${bgClassName} ${className}`}
  >
    <BlueSmokeLoader size={size ?? (fullScreen ? 120 : 100)} text={text} />
  </div>
);

export default LoadingScreen;
