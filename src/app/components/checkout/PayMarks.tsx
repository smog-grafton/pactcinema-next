/** Names of the logos in public/images/pay. Replace a file there to change a logo everywhere. */
const NAMES: Record<string, string> = {
  mtn: "MTN",
  airtel: "Airtel",
  mpesa: "M-Pesa",
  vodacom: "Vodacom",
  yas: "Yas",
  telecel: "Telecel",
  visa: "Visa",
  mastercard: "Mastercard",
  amex: "American Express",
  stripe: "Stripe",
  flutterwave: "Flutterwave",
  pawapay: "pawaPay",
  iotec: "ioTec Pay",
  "bank-transfer": "Bank transfer",
  sandbox: "Practice payments",
};

type Props = {
  names: string[];
  /** Set when the name is written beside the logo already, so it is not read out twice. */
  quiet?: boolean;
  large?: boolean;
};

/** Small logos of the networks, cards and companies a person can pay with. */
export default function PayMarks({ names, quiet = false, large = false }: Props) {
  const known = names.filter((name) => NAMES[name]);
  if (known.length === 0) return null;
  return (
    <span className={`pay-marks ${large ? "is-large" : ""}`}>
      {known.map((name) => (
        // eslint-disable-next-line @next/next/no-img-element -- a small SVG gains nothing from the image service
        <img key={name} src={`/images/pay/${name}.svg`} alt={quiet ? "" : NAMES[name]} width={40} height={25} />
      ))}
    </span>
  );
}
