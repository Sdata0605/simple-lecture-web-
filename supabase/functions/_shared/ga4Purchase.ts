// Server-side GA4 "purchase" event (GA4 Measurement Protocol).
//
// Called from the payment functions only at the moment an order flips pending -> success,
// so each order is sent once, whichever path (webhook, verify, callback) gets there first.
// Sending from the server means it no longer depends on the buyer's browser reaching the
// receipt page or on ad blockers.
//
// Needs the secret GA4_API_SECRET (GA4 Admin > Data streams > web stream >
// Measurement Protocol API secrets). If it is missing, the purchase is logged and skipped;
// the payment itself is never affected.

const MEASUREMENT_ID = 'G-58WPH9BBXM';

interface PurchaseItem {
  item_id: string;
  item_name: string;
  price: number;
  quantity: number;
}

export const sendGa4Purchase = async (args: {
  transactionId: string;
  value: number;
  currency: string;
  items: PurchaseItem[];
}): Promise<void> => {
  const apiSecret = Deno.env.get('GA4_API_SECRET');
  if (!apiSecret) {
    console.error('GA4_API_SECRET not set; GA4 purchase not sent for', args.transactionId);
    return;
  }

  try {
    const res = await fetch(
      `https://www.google-analytics.com/mp/collect?measurement_id=${MEASUREMENT_ID}&api_secret=${encodeURIComponent(apiSecret)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          // Server-side purchases have no browser session, so use a fresh client id.
          client_id: crypto.randomUUID(),
          events: [
            {
              name: 'purchase',
              params: {
                transaction_id: args.transactionId,
                value: args.value,
                currency: args.currency,
                items: args.items,
              },
            },
          ],
        }),
      },
    );
    // The Measurement Protocol answers 204 even for bad payloads, so a non-2xx is a real failure.
    if (!res.ok) console.error('GA4 purchase send failed', res.status, args.transactionId);
  } catch (err) {
    console.error('GA4 purchase send error', args.transactionId, err);
  }
};

// Reads the course items for a payment and sends the purchase. Never throws.
// `supabase` is the service-role client the calling function already has.
export const recordGa4Purchase = async (
  supabase: any,
  args: { paymentId: string; orderId: string; amount: number; currency?: string },
): Promise<void> => {
  try {
    const { data: rows, error } = await supabase
      .from('order_items')
      .select('price_inr, courses(id, name, slug)')
      .eq('payment_id', args.paymentId);
    if (error) {
      console.error('GA4 purchase: could not load order items', args.orderId, error);
      return;
    }

    const items: PurchaseItem[] = (rows ?? []).map((row: any) => ({
      item_id: row.courses?.slug || row.courses?.id || 'unknown',
      item_name: row.courses?.name || 'Course',
      price: Number(row.price_inr) || 0,
      quantity: 1,
    }));

    await sendGa4Purchase({
      transactionId: args.orderId,
      value: args.amount,
      currency: args.currency ?? 'INR',
      items,
    });
  } catch (err) {
    console.error('GA4 purchase: unexpected error', args.orderId, err);
  }
};
