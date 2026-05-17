import { NextRequest, NextResponse } from "next/server";
// import Stripe from "stripe";

// const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

const COST_PER_MINUTE = parseFloat(process.env.NEXT_PUBLIC_COST_PER_MINUTE ?? "0.05");

export async function POST(req: NextRequest) {
  try {
    const { userId, totalMinutes, paymentMethodId } = await req.json();

    if (!userId || !totalMinutes) {
      return NextResponse.json({ error: "userId and totalMinutes required" }, { status: 400 });
    }

    const amountUSD = totalMinutes * COST_PER_MINUTE;
    const amountCents = Math.round(amountUSD * 100);

    if (amountCents < 50) {
      return NextResponse.json({ error: "Minimum charge is $0.50" }, { status: 400 });
    }

    // -----------------------------------------------------------------------
    // STRIPE PAYMENT FLOW
    // Uncomment and configure once you have Stripe set up.
    //
    // Option A: Charge with a saved PaymentMethod
    // const paymentIntent = await stripe.paymentIntents.create({
    //   amount: amountCents,
    //   currency: "usd",
    //   customer: stripeCustomerId,  // fetch from Firestore user doc
    //   payment_method: paymentMethodId,
    //   confirm: true,
    //   return_url: `${process.env.NEXT_PUBLIC_APP_URL}/billing`,
    // });
    //
    // Option B: Generic charge API (your own payment provider)
    // const response = await fetch(`${process.env.BILLING_API_URL}/charge`, {
    //   method: "POST",
    //   headers: { Authorization: `Bearer ${process.env.BILLING_API_KEY}` },
    //   body: JSON.stringify({ userId, amountCents, description: "VoiceCraft TTS usage" }),
    // });
    // const result = await response.json();
    // -----------------------------------------------------------------------

    // MOCK response
    return NextResponse.json({
      success: true,
      amountCharged: amountUSD,
      amountCents,
      totalMinutes,
      currency: "USD",
      message: "Stripe not yet configured — replace mock in /app/api/charge/route.ts",
      // In real impl: paymentIntentId: paymentIntent.id
    });
  } catch (err) {
    console.error("Charge error:", err);
    return NextResponse.json({ error: "Payment failed" }, { status: 500 });
  }
}

// Get pricing info
export async function GET() {
  return NextResponse.json({
    costPerMinute: COST_PER_MINUTE,
    currency: "USD",
    minimumChargeCents: 50,
  });
}
