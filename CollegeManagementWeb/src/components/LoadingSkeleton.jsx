export function StatCardSkeleton() {
    return (
        <div className="bg-white p-6 rounded-xl shadow-sm border-l-4 border-gray-200 animate-pulse">
            <div className="h-3 bg-gray-200 rounded w-24 mb-4"></div>
            <div className="h-10 bg-gray-200 rounded w-16"></div>
        </div>
    );
}

export function TableRowSkeleton({ cols = 4 }) {
    return (
        <tr className="animate-pulse">
            {Array.from({ length: cols }).map((_, i) => (
                <td key={i} className="px-6 py-4">
                    <div className="h-4 bg-gray-200 rounded w-full"></div>
                </td>
            ))}
        </tr>
    );
}

export function CardSkeleton() {
    return (
        <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100 animate-pulse">
            <div className="h-2 bg-gray-200 rounded w-full mb-4"></div>
            <div className="h-6 bg-gray-200 rounded w-3/4 mb-2"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2 mb-6"></div>
            <div className="space-y-2">
                <div className="h-4 bg-gray-200 rounded w-full"></div>
                <div className="h-4 bg-gray-200 rounded w-5/6"></div>
            </div>
            <div className="h-10 bg-gray-200 rounded w-full mt-6"></div>
        </div>
    );
}
