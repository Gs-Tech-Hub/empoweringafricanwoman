type PayPalTokenResponse = {
  access_token?: string;
};

type PayPalOrderResponse = {
  id?: string;
  links?: Array<{ rel: string; href: string }>;
  status?: string;
  purchase_units?: Array<{
    amount?: { value?: string; currency_code?: string };
    payments?: {
      captures?: Array<{
        id?: string;
        status?: string;
        amount?: { value?: string; currency_code?: string };
      }>;
    };
  }>;
};

type PayPalWebhookHeaders = {
  authAlgorithm: string | null;
  certUrl: string | null;
  transmissionId: string | null;
  transmissionSignature: string | null;
  transmissionTime: string | null;
};

function getPayPalApiBaseUrl() {
  return process.env.PAYPAL_ENVIRONMENT === "live"
    ? "https://api-m.paypal.com"
    : "https://api-m.sandbox.paypal.com";
}

async function getPayPalAccessToken() {
  const clientId = process.env.PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error("PayPal credentials are not configured");
  }

  const response = await fetch(`${getPayPalApiBaseUrl()}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });
  const payload = (await response.json()) as PayPalTokenResponse;
  if (!response.ok || !payload.access_token) {
    throw new Error("Unable to authenticate with PayPal");
  }
  return payload.access_token;
}

export async function createPayPalOrder(input: {
  donationId: string;
  amount: number;
  currency: string;
  email: string;
  returnUrl: string;
  cancelUrl: string;
}) {
  const accessToken = await getPayPalAccessToken();
  const response = await fetch(`${getPayPalApiBaseUrl()}/v2/checkout/orders`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      "PayPal-Request-Id": input.donationId,
    },
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [
        {
          reference_id: input.donationId,
          custom_id: input.donationId,
          amount: {
            currency_code: input.currency,
            value: input.amount.toFixed(2),
          },
        },
      ],
      payer: { email_address: input.email },
      application_context: {
        brand_name: "Empowering the African Woman",
        user_action: "PAY_NOW",
        return_url: input.returnUrl,
        cancel_url: input.cancelUrl,
      },
    }),
  });
  const payload = (await response.json()) as PayPalOrderResponse;
  const approvalUrl = payload.links?.find((link) => link.rel === "approve")?.href;
  if (!response.ok || !payload.id || !approvalUrl) {
    throw new Error("Unable to create PayPal checkout");
  }
  return { orderId: payload.id, approvalUrl };
}

export async function capturePayPalOrder(orderId: string) {
  const accessToken = await getPayPalAccessToken();
  const response = await fetch(
    `${getPayPalApiBaseUrl()}/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
        "PayPal-Request-Id": `capture-${orderId}`,
      },
    },
  );
  const payload = (await response.json()) as PayPalOrderResponse;
  if (!response.ok || !payload.id) {
    throw new Error("Unable to capture PayPal payment");
  }
  return payload;
}

export async function verifyPayPalWebhook(
  headers: PayPalWebhookHeaders,
  webhookEvent: unknown,
): Promise<boolean> {
  const webhookId = process.env.PAYPAL_WEBHOOK_ID;
  if (!webhookId) {
    return false;
  }
  const accessToken = await getPayPalAccessToken();
  const response = await fetch(
    `${getPayPalApiBaseUrl()}/v1/notifications/verify-webhook-signature`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        auth_algo: headers.authAlgorithm,
        cert_url: headers.certUrl,
        transmission_id: headers.transmissionId,
        transmission_sig: headers.transmissionSignature,
        transmission_time: headers.transmissionTime,
        webhook_id: webhookId,
        webhook_event: webhookEvent,
      }),
    },
  );
  const payload = (await response.json()) as { verification_status?: string };
  if (!response.ok) {
    throw new Error("Unable to verify PayPal webhook");
  }
  return payload.verification_status === "SUCCESS";
}
