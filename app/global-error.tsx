'use client';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html>
      <body>
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Что-то пошло не так!</h2>
            <p className="text-gray-600 mb-6">{error?.message || 'Произошла ошибка'}</p>
            <button
              onClick={() => reset()}
              className="bg-primary-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-primary-700"
            >
              Попробовать снова
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
