export function LoadingSpinner({ size = 'md', className = '' }) {
  const sizes = { sm: 'w-4 h-4 border-2', md: 'w-8 h-8 border-2', lg: 'w-12 h-12 border-[3px]' };
  return (
    <div
      className={`${sizes[size]} border-gray-200 border-t-primary-600 rounded-full animate-spin ${className}`}
    />
  );
}

export default function LoadingPage() {
  return (
    <div className="flex flex-col items-center justify-center py-28 gap-4">
      <LoadingSpinner size="lg" />
      <p className="text-sm text-gray-500">Loading...</p>
    </div>
  );
}
