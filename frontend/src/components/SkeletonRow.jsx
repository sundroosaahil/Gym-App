function SkeletonRow() {
  return (
    <tr className="border-b border-white/[0.06] animate-pulse">
      {Array.from({ length: 9 }).map((_, i) => (
        <td key={i} className="px-4 py-4">
          <div className="h-3.5 bg-[#262626] rounded w-full max-w-[100px]" />
        </td>
      ))}
    </tr>
  );
}

export default SkeletonRow;
