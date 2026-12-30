import ShimmerCards from "@/components/shimmer/Card";

export default function Loading() {
  return (
    <div className="container-fluid pt-5 mt-5">
      <ShimmerCards count={12} />
    </div>
  );
}
