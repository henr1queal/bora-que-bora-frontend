"use server";

import * as tickets from "@/lib/api/tickets";
import type { ApiResult } from "@/lib/api/http";
import type { BookingOutput } from "@/lib/types";
import type { CheckoutInput } from "@/lib/api/tickets";

export type { CheckoutInput };

export async function bookTicketsAction(input: {
  eventId: string;
  ticketTypeId: string;
  quantity: number;
  userId: string;
}): Promise<ApiResult<BookingOutput>> {
  return tickets.bookTickets(input);
}

export async function checkoutAction(input: CheckoutInput): Promise<ApiResult<void>> {
  return tickets.checkout(input);
}
