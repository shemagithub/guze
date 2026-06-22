import { useRouteError, isRouteErrorResponse, Link } from "react-router-dom";

const RouteError = () => {
  const error = useRouteError() as any;
  const status = isRouteErrorResponse(error) ? error.status : 500;
  const message = isRouteErrorResponse(error)
    ? error.statusText || 'Unexpected error'
    : (error?.message || 'Something went wrong');

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-2">{status} {status === 404 ? 'Not Found' : 'Error'}</h1>
      <p className="text-gray-600 mb-4">{message}</p>
      <div className="flex gap-3">
        <Link to="/" className="px-4 py-2 border border-gray-600 hover:border-gray-400">Go to Dashboard</Link>
        <button onClick={() => location.reload()} className="px-4 py-2 border border-gray-600 hover:border-gray-400">Reload</button>
      </div>
    </div>
  );
};

export default RouteError;
