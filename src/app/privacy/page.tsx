export default function PrivacyPage() {
  return (
    <div className="prose prose-stone mx-auto max-w-2xl px-4 py-10">
      <h1>Privacy Policy</h1>
      <p className="text-sm text-stone-500">
        [DRAFT — replace with lawyer-reviewed policy before public launch]
      </p>
      <p>
        We collect only what is needed to run the marketplace: your mobile
        number (for login via OTP), name, and delivery addresses.
      </p>
      <ul>
        <li>
          Seller home addresses and phone numbers are visible only to the
          gharkala admin team — never shown publicly.
        </li>
        <li>
          Customer contact details are never shared with sellers beyond what is
          needed to fulfil an order.
        </li>
        <li>
          Payments are processed by Razorpay; we never store card details.
        </li>
        <li>Order and payment records are retained for accounting and GST compliance.</li>
      </ul>
    </div>
  );
}
