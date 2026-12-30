const Loader = ({ label = "Loading" }: { label?: string }) => (
  <span role="status" className="d-inline-flex align-items-center gap-2">
    <span className="pact-spinner" aria-hidden="true" />
    {label}
  </span>
);

export default Loader;
