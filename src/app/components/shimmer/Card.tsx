/** Stands in for a grid of film cards while it loads. */
const ShimmerCards = ({ count = 8 }: { count?: number }) => (
  <div className="card-style-grid" role="status" aria-label="Loading films">
    {Array.from({ length: count }, (_, index) => (
      <div key={index}>
        <div className="pact-shimmer" style={{ aspectRatio: "16 / 9" }} />
        <div className="pact-shimmer mt-3" style={{ height: "1.25rem", width: "70%" }} />
        <div className="pact-shimmer mt-2" style={{ height: "1rem", width: "45%" }} />
      </div>
    ))}
  </div>
);

export default ShimmerCards;
